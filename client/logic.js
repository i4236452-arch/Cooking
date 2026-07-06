(function (root) {
  function validatePhone(phone) {
    const digits = (phone || '').replace(/\D/g, '');
    return digits.length >= 10 && digits.length <= 15;
  }

  function validateCode(code) {
    const digits = (code || '').replace(/\D/g, '');
    return digits.length === 4;
  }

  function createMockSlots() {
    const base = new Date();
    base.setHours(12, 0, 0, 0);

    return [
      {
        id: '11111111-1111-4111-8111-111111111111',
        program: { title: 'Паста и соусы', description: 'Быстрый мастер-класс для новичков', difficulty: 'beginner' },
        chef: { name: 'Алина', avatarUrl: '' },
        startsAt: new Date(base.getTime() + 86400000).toISOString(),
        durationMinutes: 180,
        price: 2500,
        status: 'active',
        availableSeats: 6,
        address: 'Лофт на 3-й улице'
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        program: { title: 'Суши и роллы', description: 'Базовый класс с правильной нарезкой', difficulty: 'intermediate' },
        chef: { name: 'Максим', avatarUrl: '' },
        startsAt: new Date(base.getTime() + 86400000 * 3).toISOString(),
        durationMinutes: 180,
        price: 3200,
        status: 'active',
        availableSeats: 0,
        address: 'Лофт на 3-й улице'
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        program: { title: 'Тайская кухня', description: 'Продвинутый вечерний класс', difficulty: 'advanced' },
        chef: { name: 'Света', avatarUrl: '' },
        startsAt: new Date(base.getTime() + 86400000 * 5).toISOString(),
        durationMinutes: 180,
        price: 3900,
        status: 'cancelled',
        availableSeats: 8,
        address: 'Лофт на 3-й улице'
      },
      {
        id: '44444444-4444-4444-8444-444444444444',
        program: { title: 'Пироги и десерты', description: 'Домашний вечер с натуральной начинкой', difficulty: 'beginner' },
        chef: { name: 'Дмитрий', avatarUrl: '' },
        startsAt: new Date(base.getTime() + 86400000 * 7).toISOString(),
        durationMinutes: 180,
        price: 2700,
        status: 'active',
        availableSeats: 3,
        address: 'Лофт на 3-й улице'
      }
    ];
  }

  function isValidUuid(value) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value || '');
  }

  function isSlotBookable(slot) {
    if (!slot) return false;
    const startsAt = new Date(slot.startsAt);
    const now = new Date();
    const protectedWindowMs = 15 * 60 * 1000;
    return slot.status === 'active' && Number(slot.availableSeats) > 0 && startsAt.getTime() > now.getTime() + protectedWindowMs;
  }

  function getSlotAvailabilityState(slot) {
    if (!slot) return 'unavailable';
    if (slot.status === 'cancelled') return 'cancelled';
    if (slot.status === 'full' || Number(slot.availableSeats) === 0) return 'full';
    if (!isSlotBookable(slot)) {
      return new Date(slot.startsAt).getTime() <= Date.now() ? 'expired' : 'unavailable';
    }
    return 'bookable';
  }

  function slotAvailabilityMessage(slot) {
    const state = getSlotAvailabilityState(slot);
    switch (state) {
      case 'full':
        return 'Места закончились. Выберите другой слот.';
      case 'cancelled':
        return 'Слот отменён студией.';
      case 'expired':
        return 'Слот уже начался или больше недоступен.';
      case 'unavailable':
        return 'Слот временно недоступен. Обновите список.';
      default:
        return '';
    }
  }

  function formatSlotDateTime(iso) {
    const date = new Date(iso);
    return new Intl.DateTimeFormat('ru-RU', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }

  function getSlotStatusLabel(slot) {
    if (slot.status === 'cancelled') return 'Отменён студией';
      if (slot.status === 'full' || Number(slot.availableSeats) === 0) return 'Нет мест';
    return 'Доступно';
  }

  function getSlotState(slot) {
    if (slot.status === 'cancelled') return 'cancelled';
      if (slot.status === 'full' || Number(slot.availableSeats) === 0) return 'full';
    return 'available';
  }
    function formatPrice(amount) {
      if (amount == null) return '';
      try {
        const n = Number(amount);
        return new Intl.NumberFormat('ru-RU').format(n) + ' ₽';
      } catch (e) {
        return String(amount);
      }
    }

  function getBookingStatusLabel(status) {
    if (status === 'paid') return 'Оплачено';
    if (status === 'awaiting_payment') return 'Ожидает оплаты';
    if (status === 'cancelled') return 'Отменено';
    return 'В обработке';
  }

  function getBookingStatusClass(status) {
    if (status === 'paid') return 'paid';
    if (status === 'awaiting_payment') return 'awaiting-payment';
    if (status === 'cancelled') return 'cancelled';
    return 'default';
  }

  function validateBookingForm(formState, slotId) {
    const trimmedAllergies = String(formState.allergies || '').trim();
    const normalizedAllergies = trimmedAllergies.slice(0, 500);

    if (!['rental', 'own'].includes(formState.equipmentChoice)) {
      return { isValid: false, message: 'Выберите вариант экипировки.', field: 'equipmentChoice' };
    }

    if (trimmedAllergies.length > 500) {
      return { isValid: false, message: 'Текст слишком длинный. Укажите до 500 символов.', field: 'allergies' };
    }

    if (!isValidUuid(slotId)) {
      return { isValid: false, message: 'Некорректный идентификатор слота.', field: 'slotId' };
    }

    return { isValid: true, message: '', allergies: normalizedAllergies };
  }

  function buildBookingRequest(slotId, equipmentChoice, allergies) {
    return {
      slotId,
      equipmentChoice,
      allergies: String(allergies || '').trim()
    };
  }

  const API_BASE_URL = window.API_BASE_URL || 'http://127.0.0.1:8000';

  async function apiRequest(path, options = {}) {
    const url = `${API_BASE_URL}${path}`;
    const defaultHeaders = {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    };
    const response = await fetch(url, {
      headers: { ...defaultHeaders, ...(options.headers || {}) },
      credentials: 'include',
      ...options
    });

    const text = await response.text();
    let payload = null;
    try {
      payload = text ? JSON.parse(text) : null;
    } catch (e) {
      throw new Error(`Invalid JSON response from ${url}`);
    }

    if (!response.ok) {
      const error = new Error(payload && payload.detail ? payload.detail : `HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }

    return payload;
  }

  function normalizeSlot(slot) {
    return {
      id: slot.id || slot.slot_id,
      program: slot.program || {
        title: slot.title || slot.program_title || 'Без названия',
        description: slot.description || slot.menu || slot.program_menu || '',
        difficulty: slot.difficulty || slot.program_difficulty || 'beginner',
        durationMinutes: slot.durationMinutes ?? slot.duration_minutes ?? slot.program_duration_minutes
      },
      chef: slot.chef || { name: slot.chef_name || 'Шеф', avatarUrl: slot.chef_photo_url || '' },
      startsAt: slot.startsAt || slot.starts_at,
      durationMinutes: slot.durationMinutes ?? slot.duration_minutes,
      price: slot.price || slot.slot_price || slot.price,
      status: slot.status || slot.slot_status,
      availableSeats: slot.availableSeats ?? slot.freePlaces ?? slot.free_places,
      address: slot.address,
      capacity: slot.capacity,
      freePlaces: slot.freePlaces ?? slot.free_places,
      createdAt: slot.createdAt || slot.created_at,
      updatedAt: slot.updatedAt || slot.updated_at
    };
  }

  function normalizeBooking(booking) {
    return {
      id: booking.id,
      status: booking.status,
      paymentStatus: booking.paymentStatus || booking.payment_status,
      expiresAt: booking.expiresAt || booking.expires_at,
      createdAt: booking.createdAt || booking.created_at,
      slot: normalizeSlot(booking.slot || booking),
      request: {
        equipmentChoice: booking.equipmentChoice || booking.equipment_choice || booking.request?.equipmentChoice || booking.request?.equipment_choice,
        allergies: booking.allergies || booking.request?.allergies || booking.allergies || ''
      }
    };
  }

  const network = {
    auth: async (phone) => apiRequest('/auth', {
      method: 'POST',
      body: JSON.stringify({ phone, name: phone })
    }),
    fetchSlots: async () => {
      try {
        const slots = await apiRequest('/slots');
        return Array.isArray(slots) ? slots.map(normalizeSlot) : [];
      } catch (e) {
        // Fallback to mock data when API is unreachable
        return createMockSlots();
      }
    },
    createBooking: async (clientId, slotId, equipmentChoice, allergies) => {
      const booking = await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({ client_id: clientId, slot_id: slotId, equipment_choice: equipmentChoice, allergies })
      });
      return normalizeBooking({ ...booking, slot: { id: slotId }, equipmentChoice, allergies });
    },
    fetchBookings: async (clientId) => {
      const bookings = await apiRequest(`/bookings?client_id=${encodeURIComponent(clientId)}`);
      return Array.isArray(bookings) ? bookings.map(normalizeBooking) : [];
    },
    cancelBooking: async (bookingId) => {
      const booking = await apiRequest(`/bookings/${encodeURIComponent(bookingId)}/cancel`, {
        method: 'POST'
      });
      return normalizeBooking(booking);
    }
  };

  function mapBookingError(error) {
    const status = error && error.status;
    if (status === 409) {
      return { type: 'availability', message: 'Места закончились. Обновите список и выберите другой слот.', retryAction: 'refreshSlot' };
    }
    if (status === 410) {
      return { type: 'availability', message: 'Слот стал недоступен. Вернитесь к списку слотов.', retryAction: 'backToList' };
    }
    if (status === 400) {
      return { type: 'validation', message: 'Проверьте данные формы и попробуйте снова.', retryAction: 'retry' };
    }
    if (error && error.message) {
      return { type: 'network', message: error.message, retryAction: 'retry' };
    }
    return { type: 'unknown', message: 'Не удалось отправить запрос. Проверьте подключение и повторите.', retryAction: 'retry' };
  }

  const api = {
    validatePhone,
    validateCode,
    createMockSlots,
    formatSlotDateTime,
    getSlotStatusLabel,
    getSlotState,
    getBookingStatusLabel,
    getBookingStatusClass,
    isSlotBookable,
    getSlotAvailabilityState,
    slotAvailabilityMessage,
    validateBookingForm,
    buildBookingRequest,
    mapBookingError,
    isValidUuid,
    network,
    formatPrice
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  root.CookingClient = api;
})(typeof window !== 'undefined' ? window : globalThis);
