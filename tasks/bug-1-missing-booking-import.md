# Баг 1 — Отсутствует импорт `Booking` в `backend/app/main.py`

Симптом:
- При старте приложения или при обращении к эндпоину `/bookings/{booking_id}/cancel` приложение падает с NameError: name 'Booking' is not defined.

Требования:
- Эндпоинты, указывающие `response_model=Booking`, должны иметь доступ к модели `Booking` из `backend/app/models.py`.

Реализация:
- Внесён импорт `Booking` рядом с уже импортируемой моделью `Client` в `backend/app/main.py`.
- Добавлен простой эндпоинт `/health` (см. фича ниже).

Файлы/изменения:
- Изменён [backend/app/main.py](backend/app/main.py): добавлен `from .models import Client, Booking`.

Проверка:
- Сервер импортируется без NameError, эндпоинт `/bookings/{id}/cancel` теперь корректно ссылается на `Booking` в `response_model`.
