let booksList = [];
let authorsList = [];
let categoriesList = [];

let editingBookId = null;


// Book Dialog

const bookDialog = document.createElement("dialog");

bookDialog.className = "user-dialog book-dialog";

bookDialog.innerHTML = `

    <h2 id="bookDialogTitle">Add New Book</h2>

    <form id="bookForm">

        <label for="bookTitle">Book title</label>
        <input type="text" id="bookTitle"
               maxlength="150" required>

        <label for="bookIsbn">ISBN</label>
        <input type="text" id="bookIsbn"
               minlength="5" maxlength="20" required>

        <div class="book-form-grid">

            <div>
                <label for="bookAuthor">Author</label>
                <select id="bookAuthor" required></select>
            </div>

            <div>
                <label for="bookCategory">Category</label>
                <select id="bookCategory" required></select>
            </div>

        </div>

        <label for="bookCopies">Total copies</label>
        <input type="number" id="bookCopies"
               min="1" value="1" required>

        <label for="bookDescription">Description</label>
        <textarea id="bookDescription"></textarea>

        <p id="bookMessage"
           class="dialog-message"
           role="status"></p>

        <div class="form-actions">

            <button type="button" id="cancelBook"
                    class="secondary-btn">
                Cancel
            </button>

            <button type="submit" class="primary-btn">
                Save Book
            </button>

        </div>

    </form>

`;

document.body.appendChild(bookDialog);


// Delete Dialog

const deleteBookDialog = document.createElement("dialog");

deleteBookDialog.className = "user-dialog";

deleteBookDialog.innerHTML = `

    <h2>Delete Book</h2>

    <p id="deleteBookText"></p>

    <p id="deleteBookMessage"
       class="dialog-message"
       role="status"></p>

    <div class="form-actions">

        <button type="button"
                id="cancelDeleteBook"
                class="secondary-btn">
            Cancel
        </button>

        <button type="button"
                id="confirmDeleteBook"
                class="delete-btn">
            Delete Book
        </button>

    </div>

`;

document.body.appendChild(deleteBookDialog);


// Close Dialogs

document.getElementById("cancelBook").onclick = function() {

    bookDialog.close();

};

document.getElementById("cancelDeleteBook").onclick = function() {

    deleteBookDialog.close();

};


// Load Books

async function loadBooks() {

    content.textContent = "Loading...";

    const addButton = document.getElementById("addBookBtn");
    const searchInput = document.getElementById("bookSearch");

    addButton.disabled = true;
    searchInput.disabled = true;

    try {

        const data = await Promise.all([

            getData("/books/"),
            getData("/authors/"),
            getData("/categories/")

        ]);

        if (currentPage !== "books") {

            return false;

        }

        booksList = data[0];
        authorsList = data[1];
        categoriesList = data[2];

        filterBooks();

        addButton.disabled = false;
        searchInput.disabled = false;

        return true;

    } catch (error) {

        if (currentPage === "books") {

            content.textContent = error.message;

        }

        return false;

    }

}


// Fill Select

function fillSelect(elementId, data, placeholder) {

    const select = document.getElementById(elementId);

    select.replaceChildren();

    const firstOption = document.createElement("option");

    firstOption.value = "";
    firstOption.textContent = placeholder;

    select.appendChild(firstOption);

    data.forEach(item => {

        const option = document.createElement("option");

        option.value = item.id;
        option.textContent = item.name;

        select.appendChild(option);

    });

}


// Author Name

function getAuthorName(id) {

    const author = authorsList.find(item => item.id === id);

    return author ? author.name : "-";

}


// Category Name

function getCategoryName(id) {

    const category = categoriesList.find(item => item.id === id);

    return category ? category.name : "-";

}


// Search Books

function filterBooks() {

    if (currentPage !== "books") {

        return;

    }

    const search = document.getElementById("bookSearch")
        .value.trim().toLowerCase();

    const filteredBooks = booksList.filter(book => {

        return book.title.toLowerCase().includes(search) ||

            String(book.isbn).toLowerCase().includes(search) ||

            getAuthorName(book.author_id)
                .toLowerCase().includes(search) ||

            getCategoryName(book.category_id)
                .toLowerCase().includes(search);

    });

    displayBooks(filteredBooks);

}


// Display Books

function displayBooks(books) {

    content.replaceChildren();

    if (books.length === 0) {

        content.textContent = "No books found";

        return;

    }

    const table = document.createElement("table");

    const header = table.createTHead().insertRow();

    const columns = [

        "ID",
        "Title",
        "ISBN",
        "Author",
        "Category",
        "Total Copies",
        "Available",
        "Actions"

    ];

    columns.forEach(column => {

        const th = document.createElement("th");

        th.textContent = column;

        header.appendChild(th);

    });

    const body = table.createTBody();

    books.forEach(book => {

        const row = body.insertRow();

        row.insertCell().textContent = book.id;

        const titleCell = row.insertCell();

        titleCell.textContent = book.title;
        titleCell.className = "book-title";

        row.insertCell().textContent = book.isbn;

        row.insertCell().textContent =
            getAuthorName(book.author_id);

        row.insertCell().textContent =
            getCategoryName(book.category_id);

        row.insertCell().textContent =
            book.total_copies;


        // Available Copies

        const statusCell = row.insertCell();

        const status = document.createElement("span");

        status.textContent = book.available_copies;

        status.className = book.available_copies > 0
            ? "available-status"
            : "unavailable-status";

        statusCell.appendChild(status);


        const actionsCell = row.insertCell();


        // Admin Actions

        if (currentUser.role === "admin") {

            const editBtn = document.createElement("button");

            editBtn.textContent = "Edit";
            editBtn.className = "edit-btn";

            editBtn.onclick = () => openBookDialog(book);

            actionsCell.appendChild(editBtn);


            const deleteBtn = document.createElement("button");

            deleteBtn.textContent = "Delete";
            deleteBtn.className = "delete-btn";

            deleteBtn.onclick = () => removeBook(book);

            actionsCell.appendChild(deleteBtn);

        } else {

            // Member Actions

            const borrowBtn = document.createElement("button");

            if (book.available_copies > 0) {

                borrowBtn.textContent = "Borrow";
                borrowBtn.className = "return-btn";

                borrowBtn.onclick = () =>
                    borrowBookFromList(book);

            } else {

                borrowBtn.textContent = "Unavailable";
                borrowBtn.className = "secondary-btn";
                borrowBtn.disabled = true;

            }

            actionsCell.appendChild(borrowBtn);

        }

    });

    content.appendChild(table);

}


// Borrow Book Directly

async function borrowBookFromList(book) {

    if (book.available_copies <= 0) {

        return;

    }

    const loaded = await loadPage("loans");

    if (!loaded || currentPage !== "loans") {

        return;

    }

    const availableBook = loanBooks.find(

        item => item.id === book.id &&
                item.available_copies > 0

    );

    if (!availableBook) {

        pageMessage.textContent =
            "This book is no longer available.";

        return;

    }

    openLoanDialog();

    if (loanDialog.open) {

        document.getElementById("loanBook").value =
            String(book.id);

    }

}


// Open Add or Edit Dialog

function openBookDialog(book = null) {

    if (currentUser?.role !== "admin") {

        return;

    }

    if (authorsList.length === 0 ||
        categoriesList.length === 0) {

        pageMessage.textContent =
            "Please add an author and a category first.";

        return;

    }

    document.getElementById("bookForm").reset();

    document.getElementById("bookMessage").textContent = "";

    fillSelect(
        "bookAuthor",
        authorsList,
        "Select author"
    );

    fillSelect(
        "bookCategory",
        categoriesList,
        "Select category"
    );

    if (book) {

        editingBookId = book.id;

        document.getElementById("bookDialogTitle").textContent =
            "Edit Book";

        document.getElementById("bookTitle").value =
            book.title;

        document.getElementById("bookIsbn").value =
            book.isbn;

        document.getElementById("bookAuthor").value =
            book.author_id;

        document.getElementById("bookCategory").value =
            book.category_id;

        document.getElementById("bookCopies").value =
            book.total_copies;

        document.getElementById("bookDescription").value =
            book.description ?? "";

    } else {

        editingBookId = null;

        document.getElementById("bookDialogTitle").textContent =
            "Add New Book";

        document.getElementById("bookCopies").value = 1;

    }

    bookDialog.showModal();

}


// Create or Update Book

document.getElementById("bookForm").onsubmit =
    async function(event) {

    event.preventDefault();

    if (currentUser?.role !== "admin") {

        return;

    }

    const message =
        document.getElementById("bookMessage");

    const button =
        this.querySelector('button[type="submit"]');

    const isEditing = editingBookId !== null;

    const book = {

        title:
            document.getElementById("bookTitle").value.trim(),

        isbn:
            document.getElementById("bookIsbn").value.trim(),

        author_id:
            Number(document.getElementById("bookAuthor").value),

        category_id:
            Number(document.getElementById("bookCategory").value),

        total_copies:
            Number(document.getElementById("bookCopies").value),

        description:
            document.getElementById("bookDescription").value.trim()

    };

    const url = isEditing
        ? "/books/" + editingBookId
        : "/books/";

    const method = isEditing ? "PUT" : "POST";

    button.disabled = true;

    message.textContent = "";

    try {

        const response = await fetch(url, {

            method: method,

            headers: {

                "Content-Type": "application/json",

                "Authorization": "Bearer " + token

            },

            body: JSON.stringify(book)

        });

        if (response.status === 401) {

            logout();

            return;

        }

        const result = await response.json();

        if (response.ok) {

            bookDialog.close();

            document.getElementById("bookSearch").value = "";

            const loaded = await loadBooks();

            pageMessage.textContent = loaded

                ? (isEditing
                    ? "Book updated successfully!"
                    : "Book added successfully!")

                : "Book saved, but unable to refresh the table.";

        } else {

            message.textContent =

                typeof result.detail === "string"

                ? result.detail

                : "Please check the book information";

        }

    } catch (error) {

        message.textContent = "Connection error";

    } finally {

        button.disabled = false;

    }

};


// Delete Book

function removeBook(book) {

    if (currentUser?.role !== "admin") {

        return;

    }

    document.getElementById("deleteBookText").textContent =
        "Are you sure you want to delete " + book.title + "?";

    const message =
        document.getElementById("deleteBookMessage");

    const button =
        document.getElementById("confirmDeleteBook");

    message.textContent = "";

    deleteBookDialog.showModal();

    button.onclick = async function() {

        button.disabled = true;

        message.textContent = "";

        try {

            const response = await fetch(

                "/books/" + book.id, {

                method: "DELETE",

                headers: {

                    "Authorization": "Bearer " + token

                }

            });

            if (response.status === 401) {

                logout();

                return;

            }

            if (response.ok) {

                deleteBookDialog.close();

                const loaded = await loadBooks();

                pageMessage.textContent = loaded

                    ? "Book deleted successfully!"

                    : "Book deleted, but unable to refresh the table.";

            } else {

                const result = await response.json();

                message.textContent =

                    typeof result.detail === "string"

                    ? result.detail

                    : "Unable to delete book";

            }

        } catch (error) {

            message.textContent = "Connection error";

        } finally {

            button.disabled = false;

        }

    };

}


// Book Buttons

document.getElementById("addBookBtn").onclick =
    function() {

        openBookDialog();

    };


document.getElementById("bookSearch").oninput =
    function() {

        filterBooks();

    };