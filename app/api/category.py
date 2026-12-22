from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas import CategoryCreate, CategoryOut
from app.api.user import require_admin

from app.crud import (
    create_category,
    get_categories,
    get_category_by_id,
    update_category,
    delete_category
)


router = APIRouter(tags=["Categories"])


# Create Category - Admin Only
@router.post(
    "/categories/",
    response_model=CategoryOut,
    dependencies=[Depends(require_admin)]
)
def create_category_endpoint(
    category: CategoryCreate,
    db: Session = Depends(get_db)
):

    return create_category(
        db,
        category.name,
        category.description
    )


# Read All Categories - Public
@router.get("/categories/", response_model=list[CategoryOut])
def read_categories(
    db: Session = Depends(get_db)
):

    return get_categories(db)


# Read Category by ID - Public
@router.get(
    "/categories/{category_id}",
    response_model=CategoryOut
)
def read_category(
    category_id: int,
    db: Session = Depends(get_db)
):

    category = get_category_by_id(db, category_id)

    if not category:

        raise HTTPException(
            status_code=404,
            detail="Category not found"
        )

    return category


# Update Category - Admin Only
@router.put(
    "/categories/{category_id}",
    response_model=CategoryOut,
    dependencies=[Depends(require_admin)]
)
def update_category_endpoint(
    category_id: int,
    category: CategoryCreate,
    db: Session = Depends(get_db)
):

    return update_category(
        db,
        category_id,
        category.name,
        category.description
    )


# Delete Category - Admin Only
@router.delete(
    "/categories/{category_id}",
    dependencies=[Depends(require_admin)]
)
def delete_category_endpoint(
    category_id: int,
    db: Session = Depends(get_db)
):

    return delete_category(db, category_id)