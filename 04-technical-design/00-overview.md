# Шаг 4 — Технический дизайн: обзор

Коротко: папка содержит разнесённый по файлам технический дизайн — ER‑модель, пометка read‑only/mutable сущностей, ключевые инварианты, sequence‑диаграмма для `createBooking` и рекомендации по API‑контракту.

Источник: `../1-elicitation/domain.md`, `../2-requirements/02-functional-requirements.md`

Файлы:
- `01-er-model.md` — ER‑модель (mermaid)
- `02-readonly-vs-mutable.md` — какие сущности читаются, какие меняются
- `03-invariants.md` — ключевые правила и инварианты
- `04-sequence-createBooking.md` — sequence‑диаграмма createBooking (201/409/410)
- `05-api-contract.md` — рекомендации по API и DTO
- `06-conclusion.md` — заключение и дальнейшие шаги
