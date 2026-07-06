# Рекомендации по API‑контракту и примеры DTO

Рекомендуемые эндпоинты и поведение:

- `GET /slots?from=...&to=...` — возвращает список `SLOT` с вложенными `PROGRAM` и `CHEF`.
- `POST /bookings` — создаёт бронь. Тело: `{slotId, equipmentChoice, allergies}`. Ответы: 201, 409, 410.
- `POST /bookings/{id}/screenshot` — загрузка скрина оплаты (multipart).
- `POST /bookings/{id}/cancel` — отмена брони клиентом.
- Push/FCM события для: отмены студией, напоминаний, изменений слота.

DTO — примеры:

POST /bookings request

```json
{ "slotId": "uuid", "equipmentChoice": "rental|own", "allergies": "string" }
```

201 Created

```json
{ "bookingId": "uuid", "status": "awaiting_payment", "expiresAt": "2026-07-06T12:00:00Z" }
```

409 Conflict

```json
{ "code": "no_seats", "message": "Slot is full" }
```

410 Gone

```json
{ "code": "slot_unavailable", "message": "Slot cancelled or already started" }
```

Дополнительно: в 201 полезно вернуть минимальную индикацию `expiresAt` (для авто‑отмены) и `paymentStatus`.
