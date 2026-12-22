from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas import AuthorCreate, AuthorOut
from app.api.user import require_admin

from app.crud import (
    create_author,
    get_authors,
    get_author_by_id,
    update_author,
    delete_author
)


router = APIRouter(tags=["Authors"])


# Create Author - Admin Only
@router.post(
    "/authors/",
    response_model=AuthorOut,
    dependencies=[Depends(require_admin)]
)
def create_author_endpoint(
    author: AuthorCreate,
    db: Session = Depends(get_db)
):

    return create_author(
        db,
        author.name,
        author.biography
    )


# Read All Authors - Public
@router.get("/authors/", response_model=list[AuthorOut])
def read_authors(
    db: Session = Depends(get_db)
):

    return get_authors(db)


# Read Author by ID - Public
@router.get("/authors/{author_id}", response_model=AuthorOut)
def read_author(
    author_id: int,
    db: Session = Depends(get_db)
):

    author = get_author_by_id(db, author_id)

    if not author:

        raise HTTPException(
            status_code=404,
            detail="Author not found"
        )

    return author


# Update Author - Admin Only
@router.put(
    "/authors/{author_id}",
    response_model=AuthorOut,
    dependencies=[Depends(require_admin)]
)
def update_author_endpoint(
    author_id: int,
    author: AuthorCreate,
    db: Session = Depends(get_db)
):

    return update_author(
        db,
        author_id,
        author.name,
        author.biography
    )


# Delete Author - Admin Only
@router.delete(
    "/authors/{author_id}",
    dependencies=[Depends(require_admin)]
)
def delete_author_endpoint(
    author_id: int,
    db: Session = Depends(get_db)
):

    return delete_author(db, author_id)