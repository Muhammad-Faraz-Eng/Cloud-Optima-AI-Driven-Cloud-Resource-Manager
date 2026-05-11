import psycopg2
import os
from datetime import datetime

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("DB_NAME", "cloud_optima")
DB_USER = os.getenv("DB_USER", "cloud_optima_user")
DB_PASSWORD = os.getenv("DB_PASSWORD", "cloud_optima_password")

_decisions_store = []
_db_available = None


def get_db_connection():
    global _db_available
    try:
        conn = psycopg2.connect(
            host=DB_HOST, port=DB_PORT, dbname=DB_NAME,
            user=DB_USER, password=DB_PASSWORD, connect_timeout=3
        )
        _db_available = True
        return conn
    except Exception as e:
        if _db_available is not False:
            print(f"[DB] Unavailable — using in-memory storage. ({e})")
        _db_available = False
        return None


def init_db():
    conn = get_db_connection()
    if conn:
        cur = conn.cursor()
        cur.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash VARCHAR(255) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        cur.execute('''
            CREATE TABLE IF NOT EXISTS decisions (
                id SERIAL PRIMARY KEY,
                action VARCHAR(20),
                reason TEXT,
                provider VARCHAR(20) DEFAULT 'onpremise',
                instance_id VARCHAR(100) DEFAULT 'unknown',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        # migrate: add columns that may be missing from older schema
        cur.execute("ALTER TABLE decisions ADD COLUMN IF NOT EXISTS provider VARCHAR(20) DEFAULT 'onpremise'")
        cur.execute("ALTER TABLE decisions ADD COLUMN IF NOT EXISTS instance_id VARCHAR(100) DEFAULT 'unknown'")
        conn.commit()
        cur.close()
        conn.close()
        print("[DB] Connected and initialized.")
    else:
        print("[DB] Running with in-memory storage.")


def create_user(name, email, password_hash):
    conn = get_db_connection()
    if conn:
        try:
            cur = conn.cursor()
            cur.execute(
                "INSERT INTO users (name, email, password_hash) VALUES (%s, %s, %s) RETURNING id",
                (name, email, password_hash)
            )
            user_id = cur.fetchone()[0]
            conn.commit()
            cur.close()
            conn.close()
            return user_id
        except Exception as e:
            print(f"[DB] create_user failed: {e}")
            conn.close()
    return None


def get_user_by_email(email):
    conn = get_db_connection()
    if conn:
        try:
            cur = conn.cursor()
            cur.execute(
                "SELECT id, name, email, password_hash FROM users WHERE email=%s", (email,)
            )
            row = cur.fetchone()
            cur.close()
            conn.close()
            if row:
                return {"id": row[0], "name": row[1], "email": row[2], "password_hash": row[3]}
        except Exception as e:
            print(f"[DB] get_user_by_email failed: {e}")
    return None


def get_user_by_id(user_id):
    conn = get_db_connection()
    if conn:
        try:
            cur = conn.cursor()
            cur.execute("SELECT id, name, email FROM users WHERE id=%s", (user_id,))
            row = cur.fetchone()
            cur.close()
            conn.close()
            if row:
                return {"id": row[0], "name": row[1], "email": row[2]}
        except Exception as e:
            print(f"[DB] get_user_by_id failed: {e}")
    return None


def log_decision(action, reason, provider='onpremise', instance_id='unknown'):
    conn = get_db_connection()
    if conn:
        try:
            cur = conn.cursor()
            cur.execute(
                "INSERT INTO decisions (action, reason, provider, instance_id) VALUES (%s, %s, %s, %s)",
                (action, reason, provider, instance_id)
            )
            conn.commit()
            cur.close()
            conn.close()
        except Exception as e:
            print(f"[DB] log_decision failed: {e}")
    else:
        _decisions_store.append({
            "action": action, "reason": reason,
            "provider": provider, "instance_id": instance_id,
            "timestamp": datetime.now().strftime("%H:%M:%S")
        })
        if len(_decisions_store) > 300:
            _decisions_store.pop(0)


def get_latest_decisions(limit=50, provider=None):
    conn = get_db_connection()
    if conn:
        cur = conn.cursor()
        if provider and provider != 'all':
            cur.execute(
                "SELECT action, reason, provider, instance_id, created_at FROM decisions WHERE provider=%s ORDER BY created_at DESC LIMIT %s",
                (provider, limit)
            )
        else:
            cur.execute(
                "SELECT action, reason, provider, instance_id, created_at FROM decisions ORDER BY created_at DESC LIMIT %s",
                (limit,)
            )
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return [{"action": r[0], "reason": r[1], "provider": r[2], "instance_id": r[3],
                 "timestamp": r[4].strftime("%H:%M:%S")} for r in reversed(rows)]

    store = _decisions_store if not provider or provider == 'all' else [d for d in _decisions_store if d.get("provider") == provider]
    return list(store[-limit:])
