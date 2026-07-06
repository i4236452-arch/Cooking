import os
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SQL_DIR = Path(__file__).resolve().parent.parent / 'db' / 'postgresql'

DB_NAME = os.getenv('POSTGRES_DB', 'cooking')
DB_USER = os.getenv('POSTGRES_USER', 'cooking')
DB_PASS = os.getenv('POSTGRES_PASSWORD', 'cooking')
DB_HOST = os.getenv('POSTGRES_HOST', 'localhost')
DB_PORT = os.getenv('POSTGRES_PORT', '5432')


def run_with_local_psql(sql_file: Path):
    psql = shutil.which('psql')
    if not psql:
        return False
    cmd = [psql, '-h', DB_HOST, '-p', DB_PORT, '-U', DB_USER, '-d', DB_NAME, '-f', str(sql_file)]
    env = os.environ.copy()
    env['PGPASSWORD'] = DB_PASS
    print('Running local psql:', ' '.join(cmd))
    subprocess.check_call(cmd, env=env)
    return True


def run_with_docker(sql_file: Path):
    # Use docker-compose exec to run psql inside postgres container
    # Try both `docker-compose` and `docker compose`
    cmd_base = None
    if shutil.which('docker-compose'):
        cmd_base = ['docker-compose', 'exec', '-T', 'postgres']
    elif shutil.which('docker'):
        # use docker compose
        cmd_base = ['docker', 'compose', 'exec', '-T', 'postgres']
    else:
        raise RuntimeError('No docker or docker-compose binary found')

    psql_cmd = ['psql', '-U', DB_USER, '-d', DB_NAME, '-f', f'/docker-entrypoint-initdb.d/{sql_file.name}']
    cmd = cmd_base + psql_cmd
    print('Running via docker:', ' '.join(cmd))
    subprocess.check_call(cmd)


def main():
    sql_files = sorted(SQL_DIR.glob('*.sql'))
    if not sql_files:
        print('No sql files found in', SQL_DIR)
        return

    for sql in sql_files:
        print('Applying', sql.name)
        try:
            if not run_with_local_psql(sql):
                run_with_docker(sql)
        except subprocess.CalledProcessError as e:
            print('Error applying', sql, e)
            raise


if __name__ == '__main__':
    main()
