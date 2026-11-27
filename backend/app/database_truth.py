import sqlite3
import os

DB_PATH = os.getenv("DB_PATH", "/app/data/watchtower.db")

def get_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    conn = get_db()
    c = conn.cursor()
    c.execute("""
        CREATE TABLE IF NOT EXISTS events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            source TEXT NOT NULL,
            raw_line TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            timestamp TEXT NOT NULL,
            rule_id TEXT NOT NULL,
            rule_name TEXT NOT NULL,
            severity TEXT NOT NULL,
            description TEXT NOT NULL,
            source_ip TEXT,
            user TEXT,
            raw_line TEXT,
            mitre_technique TEXT,
            mitre_tactic TEXT,
            incident_id INTEGER,
            ground_truth TEXT DEFAULT NULL,
            explanation TEXT DEFAULT '',
            classification TEXT DEFAULT NULL,
            classification_note TEXT DEFAULT '',
            classification_correct INTEGER DEFAULT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    c.execute("""
        CREATE TABLE IF NOT EXISTS incidents (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            status TEXT DEFAULT 'open',
            severity TEXT NOT NULL,
            description TEXT,
            alert_ids TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    """)
    # Migrate existing DBs
    for col, defval in [
        ("ground_truth", "NULL"),
        ("explanation", "''"),
        ("classification", "NULL"),
        ("classification_note", "''"),
        ("classification_correct", "NULL"),
    ]:
        try:
            c.execute(f"ALTER TABLE alerts ADD COLUMN {col} TEXT DEFAULT {defval}")
        except Exception:
            pass
    conn.commit()
    conn.close()
