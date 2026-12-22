from datetime import date
from fastapi import HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models import User, Author, Category, Book, Loan
from app.core.security import get_password_hash


# =====================================
# USERS
# =====================================

def create_user(db: Session, full_name: str, username: str,
                email: str, password: str):

    try:

        db_user = User(
            full_name=full_name,
            username=username,
            email=email,
            hashed_password=get_password_hash(password)
        )

        db.add(db_user)
        db.commit()
        db.refresh(db_user)

        return db_user

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "Username or email already exists")


def get_users(db: Session):

    return db.query(User).all()


def get_user_by_id(db: Session, user_id: int):

    return db.query(User).filter(User.id == user_id).first()


def get_user_by_username(db: Session, username: str):

    return db.query(User).filter(User.username == username).first()


def update_user_email(db: Session, user_id: int, new_email: str):

    user = get_user_by_id(db, user_id)

    if not user:
        raise HTTPException(404, "User not found")

    try:

        user.email = new_email

        db.commit()
        db.refresh(user)

        return user

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "Email already exists")


def update_user(db: Session, user_id: int, full_name: str,
                username: str, email: str):

    user = get_user_by_id(db, user_id)

    if not user:

        raise HTTPException(404, "User not found")

    existing_username = db.query(User).filter(
        User.username == username,
        User.id != user_id
    ).first()

    if existing_username:

        raise HTTPException(400, "Username already exists")

    existing_email = db.query(User).filter(
        User.email == email,
        User.id != user_id
    ).first()

    if existing_email:

        raise HTTPException(400, "Email already exists")

    try:

        user.full_name = full_name
        user.username = username
        user.email = email

        db.commit()
        db.refresh(user)

        return user

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "Username or email already exists")


def delete_user(db: Session, user_id: int):

    user = get_user_by_id(db, user_id)

    if not user:

        raise HTTPException(404, "User not found")

    if user.loans:

        raise HTTPException(400, "User has borrowing records")

    db.delete(user)
    db.commit()

    return {"message": "User deleted successfully"}


# =====================================
# AUTHORS
# =====================================

def create_author(db: Session, name: str, biography: str = None):

    author = Author(name=name, biography=biography)

    try:

        db.add(author)
        db.commit()
        db.refresh(author)

        return author

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "Could not create author")


def get_authors(db: Session):

    return db.query(Author).all()


def get_author_by_id(db: Session, author_id: int):

    return db.query(Author).filter(
        Author.id == author_id
    ).first()


def update_author(db: Session, author_id: int,
                  name: str, biography: str = None):

    author = get_author_by_id(db, author_id)

    if not author:

        raise HTTPException(404, "Author not found")

    author.name = name
    author.biography = biography

    try:

        db.commit()
        db.refresh(author)

        return author

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "Author update failed")


def delete_author(db: Session, author_id: int):

    author = get_author_by_id(db, author_id)

    if not author:

        raise HTTPException(404, "Author not found")

    if author.books:

        raise HTTPException(400, "Author has books")

    db.delete(author)
    db.commit()

    return {"message": "Author deleted successfully"}


# =====================================
# CATEGORIES
# =====================================

def create_category(db: Session, name: str,
                    description: str = None):

    category = Category(
        name=name,
        description=description
    )

    try:

        db.add(category)
        db.commit()
        db.refresh(category)

        return category

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "Category already exists")


def get_categories(db: Session):

    return db.query(Category).all()


def get_category_by_id(db: Session, category_id: int):

    return db.query(Category).filter(
        Category.id == category_id
    ).first()


def update_category(db: Session, category_id: int,
                    name: str, description: str = None):

    category = get_category_by_id(db, category_id)

    if not category:

        raise HTTPException(404, "Category not found")

    category.name = name
    category.description = description

    try:

        db.commit()
        db.refresh(category)

        return category

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "Category update failed")


def delete_category(db: Session, category_id: int):

    category = get_category_by_id(db, category_id)

    if not category:

        raise HTTPException(404, "Category not found")

    if category.books:

        raise HTTPException(400, "Category contains books")

    db.delete(category)
    db.commit()

    return {"message": "Category deleted successfully"}


# =====================================
# BOOKS
# =====================================

def create_book(db: Session, title: str, isbn: str,
                author_id: int, category_id: int,
                total_copies: int = 1,
                description: str = None):

    author = get_author_by_id(db, author_id)
    category = get_category_by_id(db, category_id)

    if not author:

        raise HTTPException(404, "Author not found")

    if not category:

        raise HTTPException(404, "Category not found")

    if total_copies < 1:

        raise HTTPException(400, "Copies must be at least 1")

    book = Book(

        title=title,
        isbn=isbn,
        author_id=author_id,
        category_id=category_id,
        total_copies=total_copies,
        available_copies=total_copies,
        description=description

    )

    try:

        db.add(book)
        db.commit()
        db.refresh(book)

        return book

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "ISBN already exists")


def get_books(db: Session):

    return db.query(Book).all()


def get_book_by_id(db: Session, book_id: int):

    return db.query(Book).filter(Book.id == book_id).first()


def update_book(db: Session, book_id: int, title: str,
                isbn: str, author_id: int, category_id: int,
                total_copies: int, description: str = None):

    book = get_book_by_id(db, book_id)

    if not book:

        raise HTTPException(404, "Book not found")

    if not get_author_by_id(db, author_id):

        raise HTTPException(404, "Author not found")

    if not get_category_by_id(db, category_id):

        raise HTTPException(404, "Category not found")

    borrowed_copies = book.total_copies - book.available_copies

    if total_copies < borrowed_copies or total_copies < 1:

        raise HTTPException(400, "Invalid number of copies")

    book.title = title
    book.isbn = isbn
    book.author_id = author_id
    book.category_id = category_id
    book.total_copies = total_copies
    book.available_copies = total_copies - borrowed_copies
    book.description = description

    try:

        db.commit()
        db.refresh(book)

        return book

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "Book update failed")


def delete_book(db: Session, book_id: int):

    book = get_book_by_id(db, book_id)

    if not book:

        raise HTTPException(404, "Book not found")

    if book.loans:

        raise HTTPException(400, "Book has borrowing records")

    db.delete(book)
    db.commit()

    return {"message": "Book deleted successfully"}


# =====================================
# LOANS
# =====================================

def create_loan(db: Session, user_id: int,
                book_id: int, due_date: date):

    user = get_user_by_id(db, user_id)
    book = get_book_by_id(db, book_id)

    if not user or not user.is_active:

        raise HTTPException(404, "Active user not found")

    if not book:

        raise HTTPException(404, "Book not found")

    if book.available_copies <= 0:

        raise HTTPException(400, "No available copies")

    if due_date <= date.today():

        raise HTTPException(400, "Due date must be in the future")

    loan = Loan(

        user_id=user_id,
        book_id=book_id,
        due_date=due_date,
        status="borrowed"

    )

    book.available_copies -= 1

    try:

        db.add(loan)
        db.commit()
        db.refresh(loan)

        return loan

    except IntegrityError:

        db.rollback()

        raise HTTPException(400, "Could not create loan")


def get_loans(db: Session):

    return db.query(Loan).all()


def get_loan_by_id(db: Session, loan_id: int):

    return db.query(Loan).filter(Loan.id == loan_id).first()


def get_user_loans(db: Session, user_id: int):

    return db.query(Loan).filter(
        Loan.user_id == user_id
    ).all()


def update_loan_due_date(db: Session, loan_id: int,
                         new_due_date: date):

    loan = get_loan_by_id(db, loan_id)

    if not loan:

        raise HTTPException(404, "Loan not found")

    if loan.status != "borrowed":

        raise HTTPException(400, "Loan already returned")

    if new_due_date <= date.today():

        raise HTTPException(400, "Invalid due date")

    loan.due_date = new_due_date

    db.commit()
    db.refresh(loan)

    return loan


def return_loan(db: Session, loan_id: int):

    loan = get_loan_by_id(db, loan_id)

    if not loan:

        raise HTTPException(404, "Loan not found")

    if loan.status != "borrowed":

        raise HTTPException(400, "Book already returned")

    book = get_book_by_id(db, loan.book_id)

    if not book:

        raise HTTPException(404, "Book not found")

    loan.status = "returned"
    loan.return_date = date.today()
    book.available_copies += 1

    db.commit()
    db.refresh(loan)

    return loan


def delete_loan(db: Session, loan_id: int):

    loan = get_loan_by_id(db, loan_id)

    if not loan:

        raise HTTPException(404, "Loan not found")

    if loan.status == "borrowed":

        book = get_book_by_id(db, loan.book_id)

        if book:

            book.available_copies += 1

    db.delete(loan)
    db.commit()

    return {"message": "Loan deleted successfully"}