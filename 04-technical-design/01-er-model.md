# ER‑модель

```mermaid
erDiagram
    CLIENT ||--o{ BOOKING : makes
    SLOT ||--o{ BOOKING : has
    PROGRAM ||--o{ SLOT : schedules
    CHEF ||--o{ SLOT : leads
    EQUIPMENT ||--o{ EQUIP_RESERVATION : used_in
    BOOKING ||--o{ EQUIP_RESERVATION : reserves

    CLIENT {
      string id PK "uuid"
      string phone "sms auth"
      string name
      datetime createdAt
    }
    BOOKING {
      string id PK
      string clientId FK
      string slotId FK
      string status "awaiting_payment/paid/cancelled/by_studio/expired"
      string paymentStatus "awaiting/screenshot_uploaded/confirmed"
      string equipmentChoice "own/rental"
      string allergies
      datetime createdAt
      datetime updatedAt
    }
    SLOT {
      string id PK
      string programId FK
      datetime start
      int capacity
      int freePlaces
      string status "active/cancelled"
      decimal price
      string address
    }
    PROGRAM {
      string id PK
      string title
      string menu
      string difficulty
      int durationMinutes
    }
    CHEF {
      string id PK
      string name
      string photoUrl
    }
    EQUIPMENT {
      string id PK
      string type "apron/kit/knife"
      int total
      int available
    }
    EQUIP_RESERVATION {
      string id PK
      string bookingId FK
      string equipmentId FK
      int qty
    }
```

Поля и связи соответствуют требованиям: `BOOKING` связывает `CLIENT` и `SLOT`; `EQUIP_RESERVATION` отражает резерв прокатной экипировки.
