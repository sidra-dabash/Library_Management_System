from app.db.session import get_db
from app.models import User


db_generator = get_db()
db = next(db_generator)

try:

    username = input("Enter admin username: ").strip()

    user = db.query(User).filter(
        User.username == username
    ).first()

    if user and user.is_active:

        user.role = "admin"

        db.commit()

        print("Admin account updated successfully!")

    else:

        print("Active user not found!")

finally:

    db_generator.close()