(function () {
  const services = window.CookingClient;
  const app = document.getElementById('app');
  const authStorageKey = 'cooking-client-auth';
  const phoneStorageKey = 'cooking-client-phone';
  const clientIdStorageKey = 'cooking-client-id';

  const state = {
    isAuthenticated: false,
    phone: '',
    clientId: null,
    showCodeField: false,
    errorMessage: '',
    infoMessage: '',
    slots: [],
    bookings: [],
    view: 'auth',
    selectedSlot: null,
    bookingForm: { equipmentChoice: '', allergies: '' },
    bookingError: '',
    isSubmitting: false,
    isLoadingSlots: false,
    currentBooking: null
  };

  function loadAuthState() {
    const storedToken = localStorage.getItem(authStorageKey);
    const storedPhone = localStorage.getItem(phoneStorageKey);
    const storedClientId = localStorage.getItem(clientIdStorageKey);

    if (storedToken === 'demo-token' && storedPhone && storedClientId) {
      state.isAuthenticated = true;
      state.phone = storedPhone;
      state.clientId = storedClientId;
      state.view = 'slots';
      loadBookings();
      loadSlots();
    }
  }

  function saveAuthState(phone, clientId) {
    localStorage.setItem(authStorageKey, 'demo-token');
    localStorage.setItem(phoneStorageKey, phone);
    localStorage.setItem(clientIdStorageKey, clientId);
  }

  function clearAuthState() {
    localStorage.removeItem(authStorageKey);
    localStorage.removeItem(phoneStorageKey);
    localStorage.removeItem(clientIdStorageKey);
  }

  function loadBookings() {
    if (!state.clientId) {
      state.bookings = [];
      return;
    }
    services.network.fetchBookings(state.clientId)
      .then((bookings) => {
        state.bookings = bookings;
        render();
      })
      .catch((error) => {
        state.errorMessage = services.mapBookingError(error).message;
        state.bookings = [];
        render();
      });
  }

  function persistBooking(booking) {
    state.bookings = [...state.bookings, booking];
  }

  function saveBookings() {
    // no-op when using backend persistence
  }

  function updateBookingStatus(bookingId, status) {
    state.bookings = state.bookings.map((booking) => booking.id === bookingId ? { ...booking, status } : booking);
    saveBookings();
    return state.bookings.find((booking) => booking.id === bookingId);
  }

  function loadSlots() {
    state.isLoadingSlots = true;
    state.errorMessage = '';
    render();

    services.network.fetchSlots()
      .then((slots) => {
        state.slots = slots;
        state.isLoadingSlots = false;
        render();
      })
      .catch((error) => {
        state.errorMessage = error.message || 'Не удалось загрузить слоты';
        state.isLoadingSlots = false;
        render();
      });
  }

  function render() {
    if (!state.isAuthenticated) {
      renderAuthScreen();
      return;
    }

    if (state.view === 'booking') {
      renderBookingScreen();
      return;
    }

    if (state.view === 'success') {
      renderSuccessScreen();
      return;
    }

    if (state.view === 'bookings') {
      renderBookingsScreen();
      return;
    }

    renderSlotsScreen();
  }

  function renderAuthScreen() {
    app.innerHTML = `
      <section class="card auth-card">
        <span class="brand">Cooking</span>
        <h1>Вход в приложение</h1>
        <p>Введите номер телефона и получите демо-код для доступа к слоту.</p>
        <form id="authForm">
          <label for="phoneInput">Телефон</label>
          <input id="phoneInput" name="phone" inputmode="tel" autocomplete="tel" placeholder="+7 999 123 45 67" value="${state.phone}" />

          ${state.showCodeField ? `
            <label for="codeInput">Код</label>
            <input id="codeInput" name="code" inputmode="numeric" autocomplete="one-time-code" placeholder="1111" maxlength="4" />
          ` : ''}

          <div class="actions">
            <button class="primary" type="submit">${state.showCodeField ? 'Войти' : 'Получить код'}</button>
          </div>
        </form>
        ${state.infoMessage ? `<div class="info">${state.infoMessage}</div>` : ''}
        ${state.errorMessage ? `<div class="error">${state.errorMessage}</div>` : ''}
      </section>
    `;

    document.getElementById('authForm').addEventListener('submit', handleAuthSubmit);
  }

  function renderSlotsScreen() {
    app.innerHTML = `
      <section class="slot-shell">
        <header class="top-bar">
          <div>
            <h2>Слоты на неделю</h2>
            <p class="hint">Показываем ближайшие доступные классы для записи.</p>
          </div>
          <div class="top-actions">
            <button class="secondary" id="bookingsButton" type="button">Мои брони</button>
            <button class="secondary" id="refreshSlotsButton" type="button">Обновить</button>
            <button class="secondary" id="logoutButton" type="button">Выйти</button>
          </div>
        </header>

        ${state.infoMessage ? `<div class="info">${state.infoMessage}</div>` : ''}
        ${state.errorMessage ? `<div class="error">${state.errorMessage}</div>` : ''}

        <div class="slot-list">
          ${state.isLoadingSlots ? renderSkeletonCards() : state.slots.length > 0 ? state.slots.map((slot) => {
            const stateName = services.getSlotState(slot);
            const label = services.getSlotStatusLabel(slot);
            const availabilityState = services.getSlotAvailabilityState(slot);
            const availabilityMessage = services.slotAvailabilityMessage(slot);
            const canBook = availabilityState === 'bookable';
            return `
              <article class="slot-card ${stateName}">
                <div class="slot-head">
                  <div>
                    <div class="slot-date">${services.formatSlotDateTime(slot.startsAt)}</div>
                    <h3 class="slot-title">${slot.program.title}</h3>
                  </div>
                  <span class="pill ${stateName}">${label}</span>
                </div>
                <p>${slot.program.description}</p>
                <div class="meta-grid">
                  <div class="meta-item">
                    <strong>Шеф</strong>
                    <span>${slot.chef.name}</span>
                  </div>
                  <div class="meta-item">
                    <strong>Уровень</strong>
                    <span>${slot.program.difficulty}</span>
                  </div>
                  <div class="meta-item">
                    <strong>Места</strong>
                    <span>${slot.availableSeats} свободно</span>
                  </div>
                  <div class="meta-item">
                    <strong>Адрес</strong>
                    <span>${slot.address}</span>
                  </div>
                </div>
                <div class="availability-row">
                  <span class="availability-text">${availabilityMessage || 'Места доступны для записи.'}</span>
                </div>
                <div class="action-row">
                  <span class="price">${slot.price} ₽</span>
                  <button class="primary" type="button" data-slot-id="${slot.id}" ${canBook ? '' : 'disabled'}>Записаться</button>
                </div>
              </article>
            `;
          }).join('') : `<div class="empty-state">Пока нет доступных классов.</div>`}
        </div>
      </section>
    `;

    document.getElementById('bookingsButton').addEventListener('click', () => {
      state.view = 'bookings';
      state.errorMessage = '';
      render();
    });
    document.getElementById('refreshSlotsButton').addEventListener('click', () => {
      loadSlots();
    });
    document.getElementById('logoutButton').addEventListener('click', logout);

    document.querySelectorAll('[data-slot-id]').forEach((button) => {
      button.addEventListener('click', () => {
        openBookingScreen(button.getAttribute('data-slot-id'));
      });
    });
  }

  function renderBookingScreen() {
    const slot = state.selectedSlot;

    if (!slot) {
      state.view = 'slots';
      render();
      return;
    }

    const availabilityState = services.getSlotAvailabilityState(slot);
    const availabilityMessage = services.slotAvailabilityMessage(slot);
    const canSubmit = availabilityState === 'bookable' && !state.isSubmitting;

    app.innerHTML = `
      <section class="slot-shell booking-shell">
        <header class="top-bar">
          <div>
            <h2>Записаться на класс</h2>
            <p class="hint">Проверьте данные и отправьте заявку на бронь.</p>
          </div>
          <button class="secondary" id="backToSlotsButton" type="button">Назад</button>
        </header>

        <article class="booking-card">
          <div class="booking-summary">
            <h3>${slot.program.title}</h3>
            <p>${services.formatSlotDateTime(slot.startsAt)}</p>
            <div class="meta-grid">
              <div class="meta-item">
                <strong>Шеф</strong>
                <span>${slot.chef.name}</span>
              </div>
              <div class="meta-item">
                <strong>Цена</strong>
                <span>${slot.price} ₽</span>
              </div>
              <div class="meta-item">
                <strong>Места</strong>
                <span>${slot.availableSeats} свободно</span>
              </div>
              <div class="meta-item">
                <strong>Длительность</strong>
                <span>${slot.durationMinutes} мин</span>
              </div>
            </div>
          </div>

          <form id="bookingForm" class="booking-form">
            <label class="field-label">Выберите экипировку</label>
            <div class="radio-group">
              <label class="radio-option">
                <input type="radio" name="equipmentChoice" value="rental" ${state.bookingForm.equipmentChoice === 'rental' ? 'checked' : ''} />
                <span>Арендовать оборудование</span>
              </label>
              <label class="radio-option">
                <input type="radio" name="equipmentChoice" value="own" ${state.bookingForm.equipmentChoice === 'own' ? 'checked' : ''} />
                <span>Со своей экипировкой</span>
              </label>
            </div>

            <label class="field-label" for="allergiesInput">Аллергии и ограничения</label>
            <textarea id="allergiesInput" name="allergies" maxlength="500" placeholder="Например: орехи, морепродукты или оставьте пустым">${state.bookingForm.allergies}</textarea>
            <p class="helper-text">Поле обязательно, но можно оставить пустым. Максимум 500 символов.</p>

            <div class="availability-box">
              <strong>${availabilityMessage || 'Места доступны для записи.'}</strong>
              <p>${canSubmit ? 'Проверьте данные и подтвердите бронь.' : 'Слот сейчас недоступен для записи.'}</p>
            </div>

            ${state.bookingError ? `<div class="error">${state.bookingError}</div>` : ''}

            <div class="action-row booking-actions">
              <button class="secondary" id="cancelBookingButton" type="button">Отмена</button>
              <button class="primary" type="submit" ${canSubmit ? '' : 'disabled'}>${state.isSubmitting ? 'Отправка...' : 'Записаться'}</button>
            </div>
          </form>
        </article>
      </section>
    `;

    document.getElementById('backToSlotsButton').addEventListener('click', () => {
      state.view = 'slots';
      state.bookingError = '';
      state.bookingForm = { equipmentChoice: '', allergies: '' };
      render();
    });
    document.getElementById('cancelBookingButton').addEventListener('click', () => {
      state.view = 'slots';
      state.bookingError = '';
      state.bookingForm = { equipmentChoice: '', allergies: '' };
      render();
    });
    document.getElementById('bookingForm').addEventListener('submit', handleBookingSubmit);
  }

  function renderBookingsScreen() {
    app.innerHTML = `
      <section class="slot-shell">
        <header class="top-bar">
          <div>
            <h2>Мои брони</h2>
            <p class="hint">Все ваши записи, статус оплаты и детали класса.</p>
          </div>
          <div class="top-actions">
            <button class="secondary" id="backToSlotsFromBookingsButton" type="button">К слотам</button>
            <button class="secondary" id="logoutFromBookingsButton" type="button">Выйти</button>
          </div>
        </header>

        ${state.errorMessage ? `<div class="error">${state.errorMessage}</div>` : ''}

        <div class="booking-history-list">
          ${state.bookings.length > 0 ? state.bookings.slice().reverse().map((booking) => {
            const statusLabel = services.getBookingStatusLabel(booking.status);
            const statusClass = services.getBookingStatusClass(booking.status);
            return `
              <article class="booking-history-card">
                <div class="slot-head">
                  <div>
                    <div class="slot-date">${services.formatSlotDateTime(booking.slot.startsAt)}</div>
                    <h3 class="slot-title">${booking.slot.program.title}</h3>
                  </div>
                  <span class="pill ${statusClass}">${statusLabel}</span>
                </div>
                <div class="meta-grid">
                  <div class="meta-item">
                    <strong>Адрес</strong>
                    <span>${booking.slot.address}</span>
                  </div>
                  <div class="meta-item">
                    <strong>Шеф</strong>
                    <span>${booking.slot.chef.name}</span>
                  </div>
                  <div class="meta-item">
                    <strong>Оплата</strong>
                    <span>${booking.status === 'paid' ? 'Оплачено' : `До ${services.formatSlotDateTime(booking.expiresAt)}`}</span>
                  </div>
                  <div class="meta-item">
                    <strong>Экипировка</strong>
                    <span>${booking.request.equipmentChoice === 'rental' ? 'Арендовать оборудование' : 'Со своей экипировкой'}</span>
                  </div>
                </div>
                <div class="summary-item compact">
                  <strong>Аллергии</strong>
                  <span>${booking.request.allergies || 'Не указано'}</span>
                </div>
                <div class="action-row">
                  <span class="price">${booking.slot.price} ₽</span>
                  <button class="primary" type="button" data-booking-id="${booking.id}" ${booking.status === 'paid' ? 'disabled' : ''}>${booking.status === 'paid' ? 'Оплачено' : 'Оплатить'}</button>
                </div>
              </article>
            `;
          }).join('') : `<div class="empty-state">Пока нет броней.</div>`}
        </div>
      </section>
    `;

    document.getElementById('backToSlotsFromBookingsButton').addEventListener('click', () => {
      state.view = 'slots';
      state.errorMessage = '';
      render();
    });
    document.getElementById('logoutFromBookingsButton').addEventListener('click', logout);

    document.querySelectorAll('[data-booking-id]').forEach((button) => {
      button.addEventListener('click', () => {
        const bookingId = button.getAttribute('data-booking-id');
        services.network.cancelBooking(bookingId)
          .then((booking) => {
            state.bookings = state.bookings.map((item) => item.id === booking.id ? booking : item);
            state.infoMessage = 'Бронь отменена.';
            render();
          })
          .catch((error) => {
            state.errorMessage = services.mapBookingError(error).message;
            render();
          });
      });
    });
  }

  function renderSuccessScreen() {
    const booking = state.currentBooking;

    if (!booking) {
      state.view = 'slots';
      render();
      return;
    }

    app.innerHTML = `
      <section class="slot-shell success-shell">
        <div class="success-card">
          <span class="brand">Бронирование создано</span>
          <h2>${booking.slot.program.title}</h2>
          <p class="hint">${services.formatSlotDateTime(booking.slot.startsAt)}</p>
          <div class="summary-list">
            <div class="summary-item">
              <strong>Статус</strong>
              <span>${booking.status === 'awaiting_payment' ? 'Ожидаем подтверждения оплаты' : booking.status}</span>
            </div>
            <div class="summary-item">
              <strong>Оплатить до</strong>
              <span>${services.formatSlotDateTime(booking.expiresAt)}</span>
            </div>
            <div class="summary-item">
              <strong>Выбранная экипировка</strong>
              <span>${booking.request.equipmentChoice === 'rental' ? 'Арендовать оборудование' : 'Со своей экипировкой'}</span>
            </div>
          </div>
          <div class="action-row booking-actions">
            <button class="secondary" id="backToListButton" type="button">К списку слотов</button>
            <button class="secondary" id="showBookingsButton" type="button">Мои брони</button>
            <button class="primary" id="logoutFromSuccessButton" type="button">Выйти</button>
          </div>
        </div>
      </section>
    `;

    document.getElementById('backToListButton').addEventListener('click', () => {
      state.view = 'slots';
      state.bookingError = '';
      state.bookingForm = { equipmentChoice: '', allergies: '' };
      state.currentBooking = null;
      render();
    });
    document.getElementById('showBookingsButton').addEventListener('click', () => {
      state.view = 'bookings';
      state.bookingError = '';
      state.bookingForm = { equipmentChoice: '', allergies: '' };
      render();
    });
    document.getElementById('logoutFromSuccessButton').addEventListener('click', logout);
  }

  function renderSkeletonCards() {
    return Array.from({ length: 3 }, () => `
      <div class="slot-card skeleton-card">
        <div class="skeleton-line wide"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line"></div>
      </div>
    `).join('');
  }

  function handleAuthSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const phone = String(formData.get('phone') || '').trim();
    const code = String(formData.get('code') || '').trim();

    state.errorMessage = '';
    state.infoMessage = '';

    if (!state.showCodeField) {
      if (!services.validatePhone(phone)) {
        state.errorMessage = 'Введите корректный номер телефона.';
        render();
        return;
      }

      state.phone = phone;
      state.showCodeField = true;
      state.infoMessage = 'Код для демо: 1111';
      render();
      return;
    }

    if (!services.validateCode(code)) {
      state.errorMessage = 'Введите 4-значный код.';
      render();
      return;
    }

    if (code !== '1111') {
      state.errorMessage = 'Неверный код. Попробуйте 1111.';
      render();
      return;
    }

    services.network.auth(phone)
      .then((client) => {
        state.phone = phone;
        state.clientId = client.id;
        saveAuthState(phone, client.id);
        state.isAuthenticated = true;
        state.view = 'slots';
        loadBookings();
        loadSlots();
      })
      .catch((error) => {
        state.errorMessage = error.message || 'Ошибка при аутентификации';
        render();
      });
  }

  function openBookingScreen(slotId) {
    const slot = state.slots.find((entry) => entry.id === slotId);
    if (!slot) {
      state.errorMessage = 'Слот не найден. Обновите список.';
      render();
      return;
    }

    state.selectedSlot = slot;
    state.bookingForm = { equipmentChoice: '', allergies: '' };
    state.bookingError = '';
    state.view = 'booking';
    render();
  }

  function handleBookingSubmit(event) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const equipmentChoice = String(formData.get('equipmentChoice') || '').trim();
    const allergies = String(formData.get('allergies') || '').trim();

    state.bookingForm = { equipmentChoice, allergies };
    state.bookingError = '';

    const slot = state.selectedSlot;
    if (!slot) {
      state.bookingError = 'Слот не найден. Вернитесь к списку.';
      render();
      return;
    }

    const validation = services.validateBookingForm({ equipmentChoice, allergies }, slot.id);
    if (!validation.isValid) {
      state.bookingError = validation.message;
      render();
      return;
    }

    const availabilityState = services.getSlotAvailabilityState(slot);
    if (availabilityState !== 'bookable') {
      state.bookingError = services.slotAvailabilityMessage(slot) || 'Слот сейчас недоступен.';
      render();
      return;
    }

    state.isSubmitting = true;
    render();

    services.network.createBooking(state.clientId, slot.id, equipmentChoice, validation.allergies)
      .then((booking) => {
        state.isSubmitting = false;
        state.currentBooking = booking;
        state.view = 'success';
        state.bookingForm = { equipmentChoice: '', allergies: '' };
        loadBookings();
        render();
      })
      .catch((error) => {
        state.bookingError = services.mapBookingError(error).message;
        state.isSubmitting = false;
        render();
      });
  }

  function logout() {
    clearAuthState();
    state.isAuthenticated = false;
    state.phone = '';
    state.showCodeField = false;
    state.errorMessage = '';
    state.infoMessage = '';
    state.slots = [];
    state.view = 'auth';
    state.selectedSlot = null;
    state.bookingForm = { equipmentChoice: '', allergies: '' };
    state.bookingError = '';
    state.isSubmitting = false;
    state.isLoadingSlots = false;
    state.currentBooking = null;
    state.bookings = [];
    render();
  }

  function init() {
    loadAuthState();
    if (!state.isAuthenticated) {
      render();
    }
  }

  init();
})();
