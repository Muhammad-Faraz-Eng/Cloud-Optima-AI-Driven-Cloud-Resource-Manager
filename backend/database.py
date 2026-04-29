import psycopg2
import os
from datetime import datetime

DB_HOST = os.getenv("DB_HOST", "localhost")
DB_PORT = os.getenv("DB_PORT", "5432")
DB_NAME = os.getenv("DB_NAME", "cloud_optima")
DB_USER = os.getenv("DB_USER", "cloud_optima_user")
DB_PASSWORD = os.getenv("DB_PASSWORD", "cloud_optima_password")

import time

def get_db_connection():
    max_retries = 5
    retry_delay = 5
    for i in range(max_retries):
        try:
            conn = psycopg2.connect(
                host=DB_HOST,
                port=DB_PORT,
                dbname=DB_NAME,
                user=DB_USER,
                password=DB_PASSWORD
            )
            return conn
        except Exception as e:
            if i < max_retries - 1:
                print(f"Database connection failed ({e}). Retrying in {retry_delay}s... ({i+1}/{max_retries})")
                time.sleep(retry_delay)
            else:
                print(f"Database connection failed after {max_retries} attempts. Falling back to in-memory storage simulation.")
                return None

def init_db():
    conn = get_db_connection()
    if conn:
        cur = conn.cursor()
        cur.execute('''
            CREATE TABLE IF NOT EXISTS metrics (
                id SERIAL PRIMARY KEY,
                resource_id VARCHAR(50),
                cpu_util FLOAT,
                network_in FLOAT,
                response_time FLOAT,
                mode VARCHAR(20) DEFAULT 'SIMULATED',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        cur.execute('''
            CREATE TABLE IF NOT EXISTS decisions (
                id SERIAL PRIMARY KEY,
                action VARCHAR(20),
                reason TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        conn.commit()
        cur.close()
        conn.close()

def insert_metric(resource_id, cpu_util, network_in, response_time, mode='SIMULATED'):
    conn = get_db_connection()
    if conn:
        try:
            cur = conn.cursor()
            cur.execute(
                "INSERT INTO metrics (resource_id, cpu_util, network_in, response_time, mode) VALUES (%s, %s, %s, %s, %s)",
                (resource_id, cpu_util, network_in, response_time, mode)
            )
            conn.commit()
            cur.close()
            conn.close()
        except Exception as e:
            print(f"Failed to insert metric: {e}")
    else:
        # Simulation: print to console if DB is down
        print(f"[MEMORY-STORE] Metric: {resource_id} CPU:{cpu_util}% Net:{network_in}KB/s Mode:{mode}")

def get_latest_metrics(limit=10):
    conn = get_db_connection()
    if conn:
        cur = conn.cursor()
        cur.execute("SELECT cpu_util, network_in, response_time, created_at, mode FROM metrics ORDER BY created_at DESC LIMIT %s", (limit,))
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return [{"cpu_util": r[0], "network_in": r[1], "response_time": r[2], "timestamp": r[3].strftime("%H:%M:%S"), "mode": r[4]} for r in reversed(rows)]
    return []

def log_decision(action, reason):
    conn = get_db_connection()
    if conn:
        cur = conn.cursor()
        cur.execute("INSERT INTO decisions (action, reason) VALUES (%s, %s)", (action, reason))
        conn.commit()
        cur.close()
        conn.close()
    else:
        print(f"[MEMORY-STORE] Decision: {action} Reason: {reason}")

def get_latest_decisions(limit=10):
    conn = get_db_connection()
    if conn:
        cur = conn.cursor()
        cur.execute("SELECT action, reason, created_at FROM decisions ORDER BY created_at DESC LIMIT %s", (limit,))
        rows = cur.fetchall()
        cur.close()
        conn.close()
        return [{"action": r[0], "reason": r[1], "timestamp": r[2].strftime("%H:%M:%S")} for r in reversed(rows)]
    return []
