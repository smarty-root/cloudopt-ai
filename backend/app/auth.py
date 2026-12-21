"""Accounts: passwords are hashed (PBKDF2-SHA256 with a random salt) and stored in a local SQLite file.
Sessions are random tokens; only a hash of each token is stored, and each expires after SESSION_HOURS."""
import hashlib
import secrets
import sqlite3
import time

from . import config as C

ITERATIONS = 200_000
_fails: dict = {}  # email -> recent failed-login timestamps


class AuthError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.message, self.status = message, status


def _q(sql, args=(), one=False, write=False):
    c = sqlite3.connect(C.DB_FILE)
    try:
        c.row_factory = sqlite3.Row
        cur = c.execute(sql, args)
        if write:
            c.commit()
            return cur.lastrowid
        return cur.fetchone() if one else cur.fetchall()
    finally:
        c.close()


def _hash(password, salt):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)


def init():
    _q("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL,"
       " salt BLOB NOT NULL, pw_hash BLOB NOT NULL, created_at REAL NOT NULL)", write=True)
    _q("CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL, expires_at REAL NOT NULL)", write=True)
    if C.DEMO_USER and C.DEMO_PASSWORD and not _q("SELECT id FROM users WHERE email=?", (C.DEMO_USER.lower(),), one=True):
        salt = secrets.token_bytes(16)
        _q("INSERT INTO users(email,name,salt,pw_hash,created_at) VALUES(?,?,?,?,?)",
           (C.DEMO_USER.lower(), "Demo user", salt, _hash(C.DEMO_PASSWORD, salt), time.time()), write=True)


def _session(user_id):
    token = secrets.token_urlsafe(32)
    _q("INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
       (hashlib.sha256(token.encode()).hexdigest(), user_id, time.time() + C.SESSION_HOURS * 3600), write=True)
    return token


def register(name, email, password):
    name, email = name.strip(), email.strip().lower()
    if not name:
        raise AuthError("Enter your name")
    if "@" not in email or "." not in email.split("@")[-1]:
        raise AuthError("Enter a valid email address")
    if len(password) < 8:
        raise AuthError("Use a password with at least 8 characters")
    salt = secrets.token_bytes(16)
    try:
        uid = _q("INSERT INTO users(email,name,salt,pw_hash,created_at) VALUES(?,?,?,?,?)",
                 (email, name, salt, _hash(password, salt), time.time()), write=True)
    except sqlite3.IntegrityError:
        raise AuthError("An account with this email already exists", 409)
    return {"token": _session(uid), "user": {"name": name, "email": email}}


def login(email, password):
    email = email.strip().lower()
    now = time.time()
    recent = [t for t in _fails.get(email, []) if now - t < 300]
    if len(recent) >= 5:
        raise AuthError("Too many failed attempts. Try again in a few minutes.", 429)
    row = _q("SELECT * FROM users WHERE email=?", (email,), one=True)
    salt = row["salt"] if row else b"\0" * 16
    ok = secrets.compare_digest(_hash(password, salt), row["pw_hash"] if row else b"\0" * 32) and row is not None
    if not ok:
        _fails[email] = recent + [now]
        raise AuthError("Incorrect email or password", 401)
    _fails.pop(email, None)
    return {"token": _session(row["id"]), "user": {"name": row["name"], "email": row["email"]}}


def user_for(token):
    if not token:
        return None
    h = hashlib.sha256(token.encode()).hexdigest()
    row = _q("SELECT u.name, u.email, s.expires_at FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=?", (h,), one=True)
    if not row:
        return None
    if row["expires_at"] < time.time():
        _q("DELETE FROM sessions WHERE token_hash=?", (h,), write=True)
        return None
    return {"name": row["name"], "email": row["email"]}


def logout(token):
    _q("DELETE FROM sessions WHERE token_hash=?", (hashlib.sha256(token.encode()).hexdigest(),), write=True)
