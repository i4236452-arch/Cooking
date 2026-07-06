## Результаты полного прогона тестов

- Команда: `& d:\\Cooking\\.venv-1\\Scripts\\python.exe -m pytest -q`
- Дата: 2026-07-06
- Итог: 1 failed, 8 passed

```
F........                                                                [100%]
================================== FAILURES ===================================
___________________ test_migration_applies_and_tables_exist ___________________

tmp_path = WindowsPath('C:/Users/Honor/AppData/Local/Temp/pytest-of-Honor/pytest-1/test_migration_applies_and_tab0')

    def test_migration_applies_and_tables_exist(tmp_path):
        # Start postgres via docker-compose if available
        if shutil.which('docker-compose') or shutil.which('docker'):
            subprocess.check_call(['docker-compose', 'up', '-d', 'postgres'])

>       assert wait_for_postgres(60), 'Postgres did not become available in time'
E       AssertionError: Postgres did not become available in time
E       assert False
E        +  where False = wait_for_postgres(60)

backend\\tests\\test_migration.py:31: AssertionError
=========================== short test summary info ===========================
FAILED backend/tests/test_migration.py::test_migration_applies_and_tables_exist - AssertionError: Postgres did not become available in time
1 failed, 8 passed in 64.44s (0:01:04)
```

---

Примечания:
- Тест `backend/tests/test_migration.py` пытается поднять контейнер Postgres через `docker-compose` и подключиться к нему; в локальной среде контейнер не стал доступен за отведённое время, поэтому тест упал.
- Возможные варианты решения:
  - Убедиться, что Docker/Docker Compose установлены и доступны, затем повторно запустить тесты.
  - Запустить вручную `docker-compose up -d postgres` перед тестами.
  - Пометить тест как интеграционный (skip) при запуске локально.

Если хотите, могу автоматически попытаться поднять `postgres` через `docker-compose` и повторно запустить тесты, или пометить тест как интеграционный. Что предпочитаете?
