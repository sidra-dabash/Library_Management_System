from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import User
from app.schemas import UserCreate, UserUpdate, UserOut

from app.crud import (
    create_user,
    get_user_by_id,
    update_user,
    delete_user
)

from app.api.auth import get_current_user


router = APIRouter(tags=["Users"])


# Check Admin
def require_admin(
    user: User = Depends(get_current_user)
) -> User:

    if user.role != "admin" or not user.is_active:

        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )

    return user


# Check Owner or Admin
def require_own_user(
    user_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
) -> User:

    if not user.is_active:

        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    if user_id != user.id and user.role != "admin":

        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    target_user = get_user_by_id(db, user_id)

    if not target_user:

        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return target_user


# Create User
@router.post("/users/", response_model=UserOut)
def create_user_endpoint(
    user: UserCreate,
    db: Session = Depends(get_db)
):

    return create_user(

        db=db,
        full_name=user.full_name,
        username=user.username,
        email=user.email,
        password=user.password

    )


# Get Members
@router.get("/users/", response_model=list[UserOut])
def read_users(
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):

    return db.query(User).filter(
        User.role == "member"
    ).order_by(User.id).all()


# Get User
@router.get("/users/{user_id}", response_model=UserOut)
def read_user(
    user: User = Depends(require_own_user)
):

    return user


# Update User
@router.put("/users/{user_id}", response_model=UserOut)
def update_user_endpoint(

    user_id: int,
    data: UserUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_own_user)

):

    return update_user(

        db=db,
        user_id=user.id,
        full_name=data.full_name,
        username=data.username,
        email=data.email

    )


# Delete User
@router.delete("/users/{user_id}")
def delete_user_endpoint(

    user_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_own_user)

):

    if user.role == "admin":

        raise HTTPException(
            status_code=403,
            detail="Admin account cannot be deleted"
        )

    return delete_user(db, user.id)