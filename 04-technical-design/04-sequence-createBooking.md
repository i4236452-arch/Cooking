# Sequence‑диаграмма: createBooking

```mermaid
sequenceDiagram
    participant App as Клиентское приложение
    participant API as API
    participant DB as Бэкенд/БД

    App->>API: POST /bookings {slotId, clientId, equipmentChoice, allergies}
    API->>DB: BEGIN TRANSACTION
    API->>DB: SELECT slot WHERE id=slotId FOR UPDATE
    API->>DB: CHECK equipment.available for requested equipmentChoice
    alt slot.available && equipment.available
        DB-->>API: ok (reserve placeholders)
        API->>DB: INSERT booking (status=awaiting_payment), decrement equipment.available and freePlaces
        DB-->>API: booking created
        API->>DB: COMMIT
        API-->>App: 201 Created {bookingId, status: awaiting_payment}
    else slot is full (race or no seats)
        DB-->>API: cannot reserve
        API->>DB: ROLLBACK
        API-->>App: 409 Conflict {reason: "no_seats"}
    else slot cancelled or unavailable
        DB-->>API: slot.status = cancelled OR slot.start < now
        API->>DB: ROLLBACK
        API-->>App: 410 Gone {reason: "slot_unavailable"}
    end
```

Пояснения:
- Транзакция и блокировка слота исключают race conditions.
- 201 — бронь создана: клиент видит статус `awaiting_payment`.
- 409 — конфликт: места закончились (включая состояния, когда свободные места во время попытки заняты другими транзакциями).
- 410 — слот отменён или уже начался.
