CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'difficulty_level') THEN
        CREATE TYPE difficulty_level AS ENUM ('beginner', 'advanced');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'slot_status') THEN
        CREATE TYPE slot_status AS ENUM ('active', 'cancelled');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'booking_status') THEN
        CREATE TYPE booking_status AS ENUM (
            'awaiting_payment',
            'paid',
            'cancelled_by_client',
            'cancelled_by_studio',
            'expired'
        );
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
        CREATE TYPE payment_status AS ENUM ('awaiting', 'screenshot_uploaded', 'confirmed');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'equipment_choice') THEN
        CREATE TYPE equipment_choice AS ENUM ('own', 'rental');
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'equipment_type') THEN
        CREATE TYPE equipment_type AS ENUM ('apron', 'kit', 'knife');
    END IF;
END
$$;

CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS programs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    menu TEXT NOT NULL,
    difficulty difficulty_level NOT NULL,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    capacity_limit SMALLINT NOT NULL DEFAULT 12 CHECK (capacity_limit BETWEEN 1 AND 12),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chefs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    photo_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    equipment_kind equipment_type NOT NULL UNIQUE,
    total_qty INTEGER NOT NULL CHECK (total_qty >= 0),
    available_qty INTEGER NOT NULL CHECK (available_qty >= 0 AND available_qty <= total_qty),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS slots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID NOT NULL REFERENCES programs (id) ON DELETE RESTRICT,
    chef_id UUID NOT NULL REFERENCES chefs (id) ON DELETE RESTRICT,
    starts_at TIMESTAMPTZ NOT NULL,
    duration_minutes INTEGER NOT NULL DEFAULT 180 CHECK (duration_minutes > 0),
    capacity SMALLINT NOT NULL CHECK (capacity BETWEEN 1 AND 12),
    free_places SMALLINT NOT NULL CHECK (free_places BETWEEN 0 AND capacity),
    status slot_status NOT NULL DEFAULT 'active',
    price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    address TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (starts_at >= NOW()),
    CHECK (starts_at <= NOW() + INTERVAL '7 days')
);

CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID NOT NULL REFERENCES clients (id) ON DELETE RESTRICT,
    slot_id UUID NOT NULL REFERENCES slots (id) ON DELETE RESTRICT,
    status booking_status NOT NULL DEFAULT 'awaiting_payment',
    payment_status payment_status NOT NULL DEFAULT 'awaiting',
    equipment_choice equipment_choice NOT NULL,
    allergies TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '24 hours',
    cancellation_reason TEXT,
    compensation_note TEXT,
    CONSTRAINT bookings_client_slot_unique UNIQUE (client_id, slot_id),
    CONSTRAINT bookings_expires_after_created CHECK (expires_at >= created_at)
);

CREATE TABLE IF NOT EXISTS equipment_reservations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    equipment_id UUID NOT NULL REFERENCES equipment (id) ON DELETE RESTRICT,
    qty INTEGER NOT NULL CHECK (qty > 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (booking_id, equipment_id)
);

CREATE OR REPLACE FUNCTION touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION enforce_slot_capacity_rules()
RETURNS TRIGGER AS $$
DECLARE
    program_difficulty difficulty_level;
BEGIN
    SELECT difficulty INTO program_difficulty
    FROM programs
    WHERE id = NEW.program_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Program % does not exist', NEW.program_id;
    END IF;

    IF program_difficulty = 'advanced' AND NEW.capacity > 8 THEN
        RAISE EXCEPTION 'Advanced program slots must not exceed 8 seats';
    END IF;

    IF NEW.free_places > NEW.capacity THEN
        RAISE EXCEPTION 'free_places cannot exceed capacity';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION enforce_booking_capacity()
RETURNS TRIGGER AS $$
DECLARE
    slot_capacity SMALLINT;
    slot_status slot_status;
    slot_starts_at TIMESTAMPTZ;
    active_bookings_count INTEGER;
BEGIN
    SELECT capacity, status, starts_at INTO slot_capacity, slot_status, slot_starts_at
    FROM slots
    WHERE id = NEW.slot_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Slot % does not exist', NEW.slot_id;
    END IF;

    IF slot_status <> 'active' THEN
        RAISE EXCEPTION 'Slot % is not active', NEW.slot_id;
    END IF;

    IF slot_starts_at <= NOW() THEN
        RAISE EXCEPTION 'Slot % has already started or is expired', NEW.slot_id;
    END IF;

    SELECT COUNT(*) INTO active_bookings_count
    FROM bookings
    WHERE slot_id = NEW.slot_id
      AND status IN ('awaiting_payment', 'paid');

    IF NEW.status IN ('awaiting_payment', 'paid') AND active_bookings_count >= slot_capacity THEN
        RAISE EXCEPTION 'No seats available for slot %', NEW.slot_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION sync_slot_free_places()
RETURNS TRIGGER AS $$
DECLARE
    target_slot_id UUID;
BEGIN
    IF TG_OP = 'DELETE' THEN
        target_slot_id := OLD.slot_id;
    ELSE
        target_slot_id := NEW.slot_id;
    END IF;

    UPDATE slots
    SET free_places = GREATEST(0, capacity - (
        SELECT COUNT(*)
        FROM bookings
        WHERE slot_id = target_slot_id
          AND status IN ('awaiting_payment', 'paid')
    )),
        updated_at = NOW()
    WHERE id = target_slot_id;

    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_slots_touch_updated_at ON slots;
CREATE TRIGGER trg_slots_touch_updated_at
BEFORE UPDATE ON slots
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_touch_updated_at ON bookings;
CREATE TRIGGER trg_bookings_touch_updated_at
BEFORE UPDATE ON bookings
FOR EACH ROW
EXECUTE FUNCTION touch_updated_at();

DROP TRIGGER IF EXISTS trg_slots_capacity_rules ON slots;
CREATE TRIGGER trg_slots_capacity_rules
BEFORE INSERT OR UPDATE OF program_id, capacity, free_places ON slots
FOR EACH ROW
EXECUTE FUNCTION enforce_slot_capacity_rules();

DROP TRIGGER IF EXISTS trg_bookings_capacity_rules ON bookings;
CREATE TRIGGER trg_bookings_capacity_rules
BEFORE INSERT OR UPDATE OF status, slot_id ON bookings
FOR EACH ROW
EXECUTE FUNCTION enforce_booking_capacity();

DROP TRIGGER IF EXISTS trg_bookings_sync_free_places ON bookings;
CREATE TRIGGER trg_bookings_sync_free_places
AFTER INSERT OR UPDATE OF status, slot_id ON bookings
FOR EACH ROW
EXECUTE FUNCTION sync_slot_free_places();

DROP TRIGGER IF EXISTS trg_bookings_sync_free_places_delete ON bookings;
CREATE TRIGGER trg_bookings_sync_free_places_delete
AFTER DELETE ON bookings
FOR EACH ROW
EXECUTE FUNCTION sync_slot_free_places();

CREATE INDEX IF NOT EXISTS idx_slots_starts_at ON slots (starts_at);
CREATE INDEX IF NOT EXISTS idx_slots_status ON slots (status);
CREATE INDEX IF NOT EXISTS idx_bookings_client_id ON bookings (client_id);
CREATE INDEX IF NOT EXISTS idx_bookings_slot_id ON bookings (slot_id);
CREATE INDEX IF NOT EXISTS idx_equipment_reservations_booking_id ON equipment_reservations (booking_id);
