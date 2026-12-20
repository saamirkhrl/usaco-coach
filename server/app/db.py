"""SQLite storage (SPEC 5)."""
from __future__ import annotations

import sqlite3
import threading
from contextlib import contextmanager

SCHEMA = """
CREATE TABLE IF NOT EXISTS submissions(
  id TEXT PRIMARY KEY, user_id TEXT, problem_id TEXT, language TEXT, code TEXT,
  verdict TEXT, result_json TEXT, habit_id TEXT, created_at REAL);
CREATE TABLE IF NOT EXISTS hints(
  submission_id TEXT, level INTEGER, text TEXT, created_at REAL,
  PRIMARY KEY(submission_id, level));
CREATE TABLE IF NOT EXISTS llm_calls(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, ip TEXT, kind TEXT, created_at REAL);
CREATE TABLE IF NOT EXISTS chat_turns(
  id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT, problem_id TEXT, role TEXT, text TEXT, created_at REAL);
CREATE INDEX IF NOT EXISTS idx_chat_user_problem ON chat_turns(user_id, problem_id, id);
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
            cols = [r["name"] for r in self.conn.execute("PRAGMA table_info(hints)").fetchall()]
            if "source" not in cols:
                self.conn.execute("ALTER TABLE hints ADD COLUMN source TEXT")
            self.conn.commit()

    @contextmanager
    def tx(self):
        with self.lock:
            try:
                yield self.conn
                self.conn.commit()
            except BaseException:
                self.conn.rollback()
                raise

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
