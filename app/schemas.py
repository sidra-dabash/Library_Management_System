from datetime import date, datetime
from pydantic import BaseModel, Field, ConfigDict


# User Schemas
class UserCreate(BaseModel):

    full_name: str = Field(..., min_length=3, max_length=100)
    username: str = Field(..., min_length=3, max_length=50)
    email: str = Field(..., min_length=5, max_length=120)
    password: str = Field(..., min_length=8)


class UserUpdate(BaseModel):

    full_name: str = Field(..., min_length=3, max_length=100)

    username: str = Field(..., min_length=3, max_length=50)

    email: str = Field(
        ...,
        min_length=5,
        max_length=120,
        pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$"
    )

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )


class UserOut(BaseModel):

    id: int
    full_name: str
    username: str
    email: str
    role: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# Author Schemas
class AuthorCreate(BaseModel):

    name: str = Field(..., min_length=2, max_length=100)
    biography: str | None = None


class AuthorOut(BaseModel):

    id: int
    name: str
    biography: str | None

    model_config = ConfigDict(from_attributes=True)


# Category Schemas
class CategoryCreate(BaseModel):

    name: str = Field(..., min_length=2, max_length=80)
    description: str | None = None


class CategoryOut(BaseModel):

    id: int
    name: str
    description: str | None

    model_config = ConfigDict(from_attributes=True)


# Book Schemas
class BookCreate(BaseModel):

    title: str = Field(..., min_length=1, max_length=150)
    isbn: str = Field(..., min_length=5, max_length=20)
    description: str | None = None
    author_id: int = Field(..., gt=0)
    category_id: int = Field(..., gt=0)
    total_copies: int = Field(default=1, ge=1)


class BookOut(BaseModel):

    id: int
    title: str
    isbn: str
    description: str | None
    author_id: int
    category_id: int
    total_copies: int
    available_copies: int

    model_config = ConfigDict(from_attributes=True)


# Loan Schemas
class LoanCreate(BaseModel):

    book_id: int = Field(..., gt=0)
    due_date: date


class LoanOut(BaseModel):

    id: int
    user_id: int
    book_id: int
    loan_date: date
    due_date: date
    return_date: date | None
    status: str

    model_config = ConfigDict(from_attributes=True)


# JWT Token Schema
class Token(BaseModel):

    access_token: str
    token_type: str = "bearer"