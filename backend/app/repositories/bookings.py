from ..db import database
from uuid import UUID


class BookingRepository:
    TABLE = 'bookings'

    @staticmethod
    async def create(client_id: UUID, slot_id: UUID, equipment_choice: str, allergies: str = None) -> dict:
        query = f"INSERT INTO {BookingRepository.TABLE} (client_id, slot_id, equipment_choice, allergies) VALUES (:client_id, :slot_id, :equipment_choice, :allergies) RETURNING *"
        values = {
            "client_id": str(client_id),
            "slot_id": str(slot_id),
            "equipment_choice": equipment_choice,
            "allergies": allergies,
        }
        record = await database.fetch_one(query=query, values=values)
        return await BookingRepository.get(record['id']) if record else None

    @staticmethod
    async def get(booking_id: UUID) -> dict:
        query = """
            SELECT b.*, s.address, s.price, s.starts_at, s.duration_minutes, s.status AS slot_status,
                   s.capacity, s.free_places, s.updated_at AS slot_updated_at, s.created_at AS slot_created_at,
                   p.title AS program_title, p.menu AS program_menu, p.difficulty AS program_difficulty,
                   c.name AS chef_name, c.photo_url AS chef_photo_url
            FROM bookings b
            JOIN slots s ON s.id = b.slot_id
            JOIN programs p ON p.id = s.program_id
            JOIN chefs c ON c.id = s.chef_id
            WHERE b.id = :id
        """
        return await database.fetch_one(query=query, values={"id": str(booking_id)})

    @staticmethod
    async def list_by_client(client_id: UUID) -> list:
        query = """
            SELECT b.*, s.address, s.price, s.starts_at, s.duration_minutes, s.status AS slot_status,
                   s.capacity, s.free_places, s.updated_at AS slot_updated_at, s.created_at AS slot_created_at,
                   p.title AS program_title, p.menu AS program_menu, p.difficulty AS program_difficulty,
                   c.name AS chef_name, c.photo_url AS chef_photo_url
            FROM bookings b
            JOIN slots s ON s.id = b.slot_id
            JOIN programs p ON p.id = s.program_id
            JOIN chefs c ON c.id = s.chef_id
            WHERE b.client_id = :client_id
            ORDER BY b.created_at DESC
        """
        return await database.fetch_all(query=query, values={"client_id": str(client_id)})

    @staticmethod
    async def cancel(booking_id: UUID, reason: str = None) -> dict:
        query = f"UPDATE {BookingRepository.TABLE} SET status = 'cancelled_by_client', cancellation_reason = :reason WHERE id = :id RETURNING *"
        record = await database.fetch_one(query=query, values={"id": str(booking_id), "reason": reason})
        return await BookingRepository.get(booking_id) if record else None
