from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas import BookCreate, BookOut
from app.api.user import require_admin

from app.crud import (
    create_book,
    get_books,
    get_book_by_id,
    update_book,
    delete_book
)


router = APIRouter(tags=["Books"])


# Create Book - Admin Only
@router.post(
    "/books/",
    response_model=BookOut,
    dependencies=[Depends(require_admin)]
)
def create_book_endpoint(
    book: BookCreate,
    db: Session = Depends(get_db)
):

    return create_book(

        db=db,
        title=book.title,
        isbn=book.isbn,
        author_id=book.author_id,
        category_id=book.category_id,
        total_copies=book.total_copies,
        description=book.description

    )


# Read All Books - Public
@router.get("/books/", response_model=list[BookOut])
def read_books(
    db: Session = Depends(get_db)
):

    return get_books(db)


# Read Book by ID - Public
@router.get("/books/{book_id}", response_model=BookOut)
def read_book(
    book_id: int,
    db: Session = Depends(get_db)
):

    book = get_book_by_id(db, book_id)

    if not book:

        raise HTTPException(
            status_code=404,
            detail="Book not found"
        )

    return book


# Update Book - Admin Only
@router.put(
    "/books/{book_id}",
    response_model=BookOut,
    dependencies=[Depends(require_admin)]
)
def update_book_endpoint(
    book_id: int,
    book: BookCreate,
    db: Session = Depends(get_db)
):

    return update_book(

        db=db,
        book_id=book_id,
        title=book.title,
        isbn=book.isbn,
        author_id=book.author_id,
        category_id=book.category_id,
        total_copies=book.total_copies,
        description=book.description

    )


# Delete Book - Admin Only
@router.delete(
    "/books/{book_id}",
    dependencies=[Depends(require_admin)]
)
def delete_book_endpoint(
    book_id: int,
    db: Session = Depends(get_db)
):

    return delete_book(db, book_id)