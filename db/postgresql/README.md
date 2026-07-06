# PostgreSQL onboarding для Cooking

## Что подготовлено
- Миграция инициализации базы в [001_init_schema.sql](001_init_schema.sql)
- Docker Compose для локального запуска PostgreSQL в [docker-compose.yml](../../docker-compose.yml)

## Быстрый старт
1. Установите Docker Desktop.
2. В корне репозитория выполните:
   ```bash
   docker compose up -d postgres
   ```
3. Подключитесь к базе:
   ```bash
   psql "postgresql://cooking:cooking@localhost:5432/cooking"
   ```

## Что покрывает миграция
- Таблицы: clients, programs, chefs, equipment, slots, bookings, equipment_reservations
- Ограничения из ТЗ:
  - слот привязывается к одной программе и одному шефу
  - capacity находится в диапазоне 1..12
  - для продвинутых программ слот не может иметь более 8 мест
  - free_places не может быть больше capacity
  - бронь привязывается к одному клиенту и одному слоту
  - статус брони и оплаты ограничены допустимыми значениями
  - слот должен лежать в горизонте планирования 7 дней
  - бронь не может быть создана на переполненный слот
  - бронь автоматически истекает через 24 часа без подтверждения оплаты

## Проверка после запуска
```bash
psql "postgresql://cooking:cooking@localhost:5432/cooking" -c "\dt"
```

## Примечание
- В MVP нет онлайн-оплаты и листа ожидания, поэтому в схеме они не реализованы как отдельные сущности.
