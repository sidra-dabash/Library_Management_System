
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models import User
from app.schemas import LoanCreate, LoanOut
from app.api.auth import get_current_user
from app.api.user import require_admin

from app.crud import (
    create_loan,
    get_loans,
    get_loan_by_id,
    get_user_loans,
    update_loan_due_date,
    return_loan,
    delete_loan
)


router = APIRouter(tags=["Loans"])


# Check Active User

def require_active_user(
    user: User = Depends(get_current_user)
) -> User:

    if not user.is_active:

        raise HTTPException(
            status_code=403,
            detail="Account is inactive"
        )

    return user


# Check Member Role

def require_member(
    user: User = Depends(require_active_user)
) -> User:

    if user.role != "member":

        raise HTTPException(
            status_code=403,
            detail="Only members can borrow books"
        )

    return user


# Check Loan Owner or Admin

def check_loan_owner(
    loan_id: int,
    db: Session,
    user: User
):

    loan = get_loan_by_id(db, loan_id)

    if not loan:

        raise HTTPException(
            status_code=404,
            detail="Loan not found"
        )

    if loan.user_id != user.id and user.role != "admin":

        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    return loan


# Create Loan - Member Only

@router.post("/loans/", response_model=LoanOut)
def create_loan_endpoint(
    loan: LoanCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_member)
):

    return create_loan(

        db=db,
        user_id=user.id,
        book_id=loan.book_id,
        due_date=loan.due_date

    )


# Read Loans

@router.get("/loans/", response_model=list[LoanOut])
def read_loans(
    db: Session = Depends(get_db),
    user: User = Depends(require_active_user)
):

    if user.role == "admin":

        return get_loans(db)

    return get_user_loans(db, user.id)


# Read Loan by ID

@router.get("/loans/{loan_id}", response_model=LoanOut)
def read_loan(
    loan_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_active_user)
):

    return check_loan_owner(
        loan_id,
        db,
        user
    )


# Update Loan Due Date - Admin Only

@router.put("/loans/{loan_id}", response_model=LoanOut)
def update_loan_endpoint(
    loan_id: int,
    new_due_date: date,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):

    return update_loan_due_date(
        db,
        loan_id,
        new_due_date
    )


# Return Book - Owner or Admin

@router.post("/loans/{loan_id}/return", response_model=LoanOut)
def return_book_endpoint(
    loan_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_active_user)
):

    check_loan_owner(
        loan_id,
        db,
        user
    )

    return return_loan(db, loan_id)


# Delete Loan - Admin Only

@router.delete("/loans/{loan_id}")
def delete_loan_endpoint(
    loan_id: int,
    db: Session = Depends(get_db),
    admin: User = Depends(require_admin)
):

    return delete_loan(db, loan_id)
