# Фича 3 — Эндпоинт `/health` в бекенде

Цель:
- Простой health-check для проверки доступности сервиса и интеграций (полезно для orchestration и локальной разработки).

Требования:
- GET `/health` должен возвращать 200 и JSON `{ "status": "ok" }`.

Реализация:
- Добавлен маршрут `@app.get('/health')` в `backend/app/main.py`, возвращающий `{"status": "ok"}`.

Файлы/изменения:
- Изменён [backend/app/main.py](backend/app/main.py): добавлен endpoint `/health`.

Проверка:
- Запустите бэкенд и откройте `http://127.0.0.1:8000/health` — получите `{"status":"ok"}`.
