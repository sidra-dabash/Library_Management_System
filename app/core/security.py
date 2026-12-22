
import bcrypt
import jwt
import hashlib
import hmac

from datetime import datetime, timedelta, timezone

from app.core.config import settings


BCRYPT_MAX_BYTES = 72
ALGORITHM = "HS256"


# =========================
# Password Hashing
# =========================

def get_password_hash(password: str) -> str:
    password_bytes = password.encode("utf-8")

    if not password_bytes or len(password_bytes) > BCRYPT_MAX_BYTES:
        raise ValueError("Invalid password length")

    hashed_password = bcrypt.hashpw(
        password_bytes,
        bcrypt.gensalt()
    )

    return hashed_password.decode("ascii")


# =========================
# Verify Password
# =========================

def verify_password(password: str, hashed_password: str) -> bool:
    password_bytes = password.encode("utf-8")

    if not password_bytes or len(password_bytes) > BCRYPT_MAX_BYTES:
        return False

    try:
        return bcrypt.checkpw(
            password_bytes,
            hashed_password.encode("ascii")
        )
    except (ValueError, TypeError):
        return False


# =========================
# Password Stamp
# =========================

def password_stamp(hashed_password: str) -> str:
    secret = settings.secret_key.get_secret_value().encode("utf-8")

    return hmac.new(
        secret,
        hashed_password.encode("ascii"),
        hashlib.sha256
    ).hexdigest()


# =========================
# Create JWT Token
# =========================

def create_access_token(user_id: int, hashed_password: str) -> str:

    expires = datetime.now(timezone.utc) + timedelta(
        minutes=settings.access_token_expire_minutes
    )

    claims = {
        "sub": str(user_id),
        "exp": expires,
        "pwd": password_stamp(hashed_password)
    }

    return jwt.encode(
        claims,
        settings.secret_key.get_secret_value(),
        algorithm=ALGORITHM
    )


# =========================
# Decode JWT Token
# =========================

def decode_access_token(token: str) -> dict:

    return jwt.decode(
        token,
        settings.secret_key.get_secret_value(),
        algorithms=[ALGORITHM],
        options={
            "require": ["sub", "exp", "pwd"]
        }
    )


# Dummy Password Hash
DUMMY_HASH = get_password_hash(
    "dummy-password-not-a-real-user"
)
