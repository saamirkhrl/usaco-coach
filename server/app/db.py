"""SQLite storage (SPEC 5)."""
from __future__ import annotations

import sqlite3
import threading

SCHEMA = """
CREATE TABLE IF NOT EXISTS submissions(
  id TEXT PRIMARY KEY, user_id TEXT, problem_id TEXT, language TEXT, code TEXT,
  verdict TEXT, result_json TEXT, habit_id TEXT, created_at REAL);
CREATE TABLE IF NOT EXISTS hints(
  submission_id TEXT, level INTEGER, text TEXT, created_at REAL,
  PRIMARY KEY(submission_id, level));
CREATE TABLE IF NOT EXISTS llm_calls(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, ip TEXT, kind TEXT, created_at REAL);
CREATE INDEX IF NOT EXISTS idx_llm_created ON llm_calls(created_at);
CREATE INDEX IF NOT EXISTS idx_sub_user ON submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_sub_user_problem ON submissions(user_id, problem_id);
"""


class Database:
    def __init__(self, path):
        self.conn = sqlite3.connect(str(path), check_same_thread=False)
        self.conn.row_factory = sqlite3.Row
        self.lock = threading.Lock()
        with self.lock:
            self.conn.executescript(SCHEMA)
            self.conn.commit()

    def write(self, sql: str, params=()):
        with self.lock:
            cur = self.conn.execute(sql, params)
            self.conn.commit()
            return cur.rowcount

    def query(self, sql: str, params=()):
        with self.lock:
            return self.conn.execute(sql, params).fetchall()

    def one(self, sql: str, params=()):
        rows = self.query(sql, params)
        return rows[0] if rows else None

    def close(self):
        with self.lock:
            self.conn.close()
