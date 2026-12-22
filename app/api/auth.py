
from hmac import compare_digest

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jwt.exceptions import InvalidTokenError
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import User
from app.schemas import Token, UserOut

from app.crud import get_user_by_username, get_user_by_id

from app.core.security import (
    verify_password,
    create_access_token,
    decode_access_token,
    password_stamp,
    DUMMY_HASH
)


router = APIRouter(tags=["Authentication"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/token")


# =========================
# Authentication Error
# =========================

def credentials_error():
    return HTTPException(
        status_code=401,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"}
    )


# =========================
# Login
# =========================

@router.post("/token", response_model=Token)
def login(
    response: Response,
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db)
):
    user = get_user_by_username(db, form.username)

    stored_hash = user.hashed_password if user else DUMMY_HASH

    valid_password = verify_password(
        form.password,
        stored_hash
    )

    if user is None or not valid_password:
        raise credentials_error()

    response.headers["Cache-Control"] = "no-store"
    response.headers["Pragma"] = "no-cache"

    return Token(
        access_token=create_access_token(
            user.id,
            user.hashed_password
        )
    )


# =========================
# Get Current User
# =========================

def get_current_user(
    token: str = Depends(oauth2_scheme),
    db: Session = Depends(get_db)
) -> User:

    try:
        claims = decode_access_token(token)

        user_id = int(claims["sub"])
        stamp = claims["pwd"]

        if not isinstance(stamp, str) or not stamp.isascii():
            raise ValueError

    except (InvalidTokenError, ValueError, TypeError):
        raise credentials_error() from None

    user = get_user_by_id(db, user_id)

    if user is None or not compare_digest(
        stamp,
        password_stamp(user.hashed_password)
    ):
        raise credentials_error()

    return user


# =========================
# Current User Information
# =========================

@router.get("/users/me", response_model=UserOut)
def read_me(
    user: User = Depends(get_current_user)
):
    return user
