import base64
import sqlite3

from app import db

FAKE_JPEG = b"\xff\xd8\xff\xe0" + b"x" * 5000


def fake_selfie_b64(extra: bytes = b"") -> str:
    return base64.b64encode(FAKE_JPEG + extra).decode()


def memory_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(":memory:")
    conn.row_factory = sqlite3.Row
    conn.executescript(db.SCHEMA)
    return conn


def register_args(**over):
    args = dict(full_name="Alexian Official", birth_date="1994-05-14", phone="+243 97 123 4567",
                address="Avenue Patrice Lumumba, Bukavu", selfie_b64=fake_selfie_b64())
    args.update(over)
    return args
