# Cooking onboarding

Этот репозиторий содержит ТЗ, требования, проектный дизайн и OpenAPI для приложения бронирования кулинарных классов.

## Что здесь есть
- ТЗ и требования: [brief-cooking.md](brief-cooking.md), [1-elicitation](1-elicitation), [2-requirements](2-requirements)
- Технический дизайн: [04-technical-design](04-technical-design)
- API contract: [api/openapi.yaml](api/openapi.yaml)
- PostgreSQL схема и миграция: [db/postgresql/001_init_schema.sql](db/postgresql/001_init_schema.sql)

## Быстрый старт
1. Установите Docker Desktop.
2. В корне репозитория запустите:
   ```bash
   docker compose up -d postgres
   ```
3. Подключитесь к базе:
   ```bash
   psql "postgresql://cooking:cooking@localhost:5432/cooking"
   ```

## Переменные окружения
Скопируйте [.env.example](.env.example) и при необходимости адаптируйте значения.

## Ограничения, учтённые в схеме
- слоты планируются на 7 дней вперёд;
- capacity слота ограничена диапазоном 1..12;
- для продвинутых программ слот не может иметь больше 8 мест;
- свободных мест не может быть больше capacity;
- бронь не может быть создана на переполненный слот;
- статусы брони и оплаты ограничены допустимыми значениями.
