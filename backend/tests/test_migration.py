import os
import time
import subprocess
import psycopg2
import shutil

DB_NAME = os.getenv('POSTGRES_DB', 'cooking')
DB_USER = os.getenv('POSTGRES_USER', 'cooking')
DB_PASS = os.getenv('POSTGRES_PASSWORD', 'cooking')
DB_HOST = os.getenv('POSTGRES_HOST', 'localhost')
DB_PORT = int(os.getenv('POSTGRES_PORT', '5432'))


def wait_for_postgres(timeout=30):
    start = time.time()
    while time.time() - start < timeout:
        try:
            conn = psycopg2.connect(dbname='postgres', user=DB_USER, password=DB_PASS, host=DB_HOST, port=DB_PORT)
            conn.close()
            return True
        except Exception:
            time.sleep(0.5)
    return False


def test_migration_applies_and_tables_exist(tmp_path):
    # Start postgres via docker-compose if available
    if shutil.which('docker-compose') or shutil.which('docker'):
        subprocess.check_call(['docker-compose', 'up', '-d', 'postgres'])

    assert wait_for_postgres(60), 'Postgres did not become available in time'

    # Run migrate
    subprocess.check_call(['python', 'backend/migrate.py'])

    # Connect and check tables
    conn = psycopg2.connect(dbname=DB_NAME, user=DB_USER, password=DB_PASS, host=DB_HOST, port=DB_PORT)
    cur = conn.cursor()
    cur.execute("SELECT to_regclass('public.slots'), to_regclass('public.bookings'), to_regclass('public.clients')")
    res = cur.fetchone()
    cur.close()
    conn.close()
    assert all(res), f'Missing tables: {res}'
