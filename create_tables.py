
from app.db.session import engine, Base
from app import models

# Create all database tables
Base.metadata.create_all(bind=engine)

print("Library database created successfully!")
print("Tables:", list(Base.metadata.tables.keys()))
