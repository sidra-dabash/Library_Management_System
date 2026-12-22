
from fastapi import FastAPI

from app.api import auth, user, author, category, book, loan

from fastapi.staticfiles import StaticFiles

app = FastAPI(
    title="Library Management System",
    description="Library Management System API",
    version="1.0.0"
)


# Authentication Router - Must be first
app.include_router(auth.router)

# Other Routers
app.include_router(user.router)
app.include_router(author.router)
app.include_router(category.router)
app.include_router(book.router)
app.include_router(loan.router)


@app.get("/")
def home():
    return {
        "message": "Welcome to Library Management System",
        "status": "Running"
    }


app.mount("/frontend", StaticFiles(directory="frontend", html=True), name="frontend")