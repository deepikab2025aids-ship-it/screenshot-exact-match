"""SQLite storage for readings and their predictions."""
import json
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Iterator, Optional

SCHEMA = """
CREATE TABLE IF NOT EXISTS readings (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp    TEXT NOT NULL,          -- UTC, ISO 8601
    local_time   TEXT NOT NULL,          -- server local time, shown in the UI
    temperature  REAL NOT NULL,
    vibration    REAL NOT NULL,
    current      REAL NOT NULL,
    status       TEXT NOT NULL,
    confidence   REAL NOT NULL,
    health_score REAL NOT NULL,
    probabilities TEXT NOT NULL,
    source       TEXT NOT NULL,
    device_id    TEXT
);
CREATE INDEX IF NOT EXISTS idx_readings_status ON readings(status, id);
"""


class Database:
    def __init__(self, path: Path):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self._connect() as conn:
            conn.execute("PRAGMA journal_mode=WAL")
            conn.executescript(SCHEMA)

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        conn = sqlite3.connect(self.path, timeout=10)
        conn.row_factory = sqlite3.Row
        try:
            with conn:  # commit / rollback
                yield conn
        finally:
            conn.close()  # important on Windows: releases the file

    @staticmethod
    def _to_dict(row: sqlite3.Row) -> dict:
        data = dict(row)
        data["probabilities"] = json.loads(data["probabilities"])
        return data

    def insert(self, reading, prediction: dict) -> dict:
        now = datetime.now(timezone.utc)
        record = {
            "timestamp": now.isoformat(timespec="milliseconds"),
            "local_time": now.astimezone().strftime("%Y-%m-%d %H:%M:%S"),
            "temperature": reading.temperature,
            "vibration": reading.vibration,
            "current": reading.current,
            "status": prediction["status"],
            "confidence": prediction["confidence"],
            "health_score": prediction["health_score"],
            "probabilities": json.dumps(prediction["probabilities"]),
            "source": reading.source,
            "device_id": reading.device_id,
        }
        columns = ", ".join(record)
        marks = ", ".join(f":{c}" for c in record)
        with self._connect() as conn:
            cursor = conn.execute(f"INSERT INTO readings ({columns}) VALUES ({marks})", record)
        return {**record, "id": cursor.lastrowid, "probabilities": prediction["probabilities"]}

    def latest(self, count: int = 1) -> list:
        """Newest first."""
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM readings ORDER BY id DESC LIMIT ?", (count,)).fetchall()
        return [self._to_dict(r) for r in rows]

    @staticmethod
    def _where(status: Optional[str], search: Optional[str]):
        clauses, params = [], []
        if status:
            clauses.append("status = ?")
            params.append(status)
        if search:
            escaped = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
            clauses.append(
                "(local_time || ' ' || printf('%.2f', temperature) || ' ' || "
                "printf('%.2f', vibration) || ' ' || printf('%.2f', current) || ' ' || "
                "status || ' ' || printf('%.1f', confidence) || '%') LIKE ? ESCAPE '\\'")
            params.append(f"%{escaped}%")
        return (" WHERE " + " AND ".join(clauses) if clauses else ""), params

    def page(self, page: int, page_size: int, status: str = None, search: str = None) -> dict:
        where, params = self._where(status, search)
        with self._connect() as conn:
            total = conn.execute(f"SELECT COUNT(*) FROM readings{where}", params).fetchone()[0]
            pages = max(1, -(-total // page_size))
            page = min(page, pages)
            rows = conn.execute(
                f"SELECT * FROM readings{where} ORDER BY id DESC LIMIT ? OFFSET ?",
                [*params, page_size, (page - 1) * page_size]).fetchall()
        return {"items": [self._to_dict(r) for r in rows], "total": total,
                "page": page, "page_size": page_size, "pages": pages}

    def iterate(self, status: str = None, search: str = None, chunk: int = 1000) -> Iterator[dict]:
        """All matching rows, newest first, read in chunks so exports stay light."""
        where, params = self._where(status, search)
        last_id = None
        while True:
            clause, values = where, list(params)
            if last_id is not None:
                clause += (" AND " if clause else " WHERE ") + "id < ?"
                values.append(last_id)
            with self._connect() as conn:
                rows = conn.execute(f"SELECT * FROM readings{clause} ORDER BY id DESC LIMIT ?",
                                    [*values, chunk]).fetchall()
            if not rows:
                return
            for row in rows:
                yield self._to_dict(row)
            last_id = rows[-1]["id"]

    def stats(self) -> dict:
        with self._connect() as conn:
            row = conn.execute("""
                SELECT COUNT(*) AS total,
                       COALESCE(SUM(status = 'HEALTHY'), 0) AS healthy,
                       COALESCE(SUM(status = 'WARNING'), 0) AS warning,
                       COALESCE(SUM(status = 'DEFECT DETECTED'), 0) AS defect,
                       AVG(temperature) AS avg_temperature, MAX(temperature) AS max_temperature,
                       AVG(vibration) AS avg_vibration, MAX(vibration) AS max_vibration,
                       AVG(current) AS avg_current, MAX(current) AS max_current,
                       MIN(local_time) AS first_reading,
                       MAX(CASE WHEN status = 'DEFECT DETECTED' THEN local_time END) AS last_defect
                FROM readings""").fetchone()
        return dict(row)
