
let loansList = [];
let loanBooks = [];
let loanUsers = [];
let editingLoanId = null;


// Create Loan Dialog

const loanDialog = document.createElement("dialog");

loanDialog.className = "user-dialog loan-dialog";

loanDialog.innerHTML = `

    <h2 id="loanDialogTitle">Borrow Book</h2>

    <form id="loanForm">

        <div id="loanBookField">

            <label for="loanBook">Select Book</label>

            <select id="loanBook"></select>

        </div>

        <label for="loanDueDate">Due Date</label>

        <input type="date"
               id="loanDueDate"
               required>

        <p id="loanMessage"
           class="dialog-message"
           role="status"></p>

        <div class="form-actions">

            <button type="button"
                    id="cancelLoan"
                    class="secondary-btn">
                Cancel
            </button>

            <button type="submit"
                    class="primary-btn"
                    id="saveLoanBtn">
                Borrow Book
            </button>

        </div>

    </form>

`;

document.body.appendChild(loanDialog);


// Create Confirmation Dialog

const loanConfirmDialog = document.createElement("dialog");

loanConfirmDialog.className = "user-dialog";

loanConfirmDialog.innerHTML = `

    <h2 id="loanConfirmTitle"></h2>

    <p id="loanConfirmText"
       class="loan-confirm-text"></p>

    <p id="loanConfirmMessage"
       class="dialog-message"
       role="status"></p>

    <div class="form-actions">

        <button type="button"
                id="cancelLoanConfirm"
                class="secondary-btn">
            Cancel
        </button>

        <button type="button"
                id="confirmLoanAction"
                class="primary-btn">
            Confirm
        </button>

    </div>

`;

document.body.appendChild(loanConfirmDialog);


// Close Dialogs

document.getElementById("cancelLoan").onclick = function() {

    loanDialog.close();

};

document.getElementById("cancelLoanConfirm").onclick = function() {

    loanConfirmDialog.close();

};


// Get Local Date

function getLocalDate(days = 0) {

    const date = new Date();

    date.setDate(date.getDate() + days);

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return year + "-" + month + "-" + day;

}


// Load Loans

async function loadLoans() {

    content.textContent = "Loading...";


    // Borrow Button - Member Only

    document.getElementById("borrowBookBtn").hidden =
        currentUser.role !== "member";


    try {

        const requests = [

            getData("/loans/"),

            getData("/books/")

        ];

        if (currentUser.role === "admin") {

            requests.push(
                getData("/users/")
            );

        }

        const data = await Promise.all(requests);

        if (currentPage !== "loans") {

            return false;

        }

        loansList = data[0];

        loanBooks = data[1];

        loanUsers = data[2] ?? [];

        filterLoans();

        return true;

    } catch (error) {

        if (currentPage === "loans") {

            content.textContent = error.message;

        }

        return false;

    }

}


// Get Book Title

function getLoanBookTitle(bookId) {

    const book = loanBooks.find(
        item => item.id === bookId
    );

    return book
        ? book.title
        : "Book #" + bookId;

}


// Get User Name

function getLoanUserName(userId) {

    if (userId === currentUser.id) {

        return currentUser.username;

    }

    const user = loanUsers.find(
        item => item.id === userId
    );

    return user
        ? user.username
        : "User #" + userId;

}


// Get Loan Status

function getLoanStatus(loan) {

    if (loan.status === "borrowed" &&
        loan.due_date < getLocalDate()) {

        return "overdue";

    }

    return loan.status;

}


// Search Loans

function filterLoans() {

    if (currentPage !== "loans") {

        return;

    }

    const search =
        document.getElementById("loanSearch")
            .value.trim().toLowerCase();

    const filtered = loansList.filter(loan => {

        return getLoanBookTitle(loan.book_id)
            .toLowerCase().includes(search) ||

            getLoanUserName(loan.user_id)
                .toLowerCase().includes(search) ||

            getLoanStatus(loan)
                .toLowerCase().includes(search);

    });

    displayLoans(filtered);

}


// Display Loans

function displayLoans(loans) {

    content.replaceChildren();

    if (loans.length === 0) {

        content.textContent = "No loans found";

        return;

    }

    const table = document.createElement("table");

    const header = table.createTHead().insertRow();

    const columns = [

        "ID",
        "User",
        "Book",
        "Loan Date",
        "Due Date",
        "Return Date",
        "Status",
        "Actions"

    ];

    columns.forEach(column => {

        const th = document.createElement("th");

        th.textContent = column;

        header.appendChild(th);

    });

    const body = table.createTBody();

    loans.forEach(loan => {

        const row = body.insertRow();

        row.insertCell().textContent = loan.id;

        row.insertCell().textContent =
            getLoanUserName(loan.user_id);


        const bookCell = row.insertCell();

        bookCell.textContent =
            getLoanBookTitle(loan.book_id);

        bookCell.className = "loan-book-title";


        row.insertCell().textContent =
            loan.loan_date;

        row.insertCell().textContent =
            loan.due_date;

        row.insertCell().textContent =
            loan.return_date ?? "-";


        // Status

        const statusCell = row.insertCell();

        const status = document.createElement("span");

        const statusValue = getLoanStatus(loan);

        status.textContent =
            statusValue.charAt(0).toUpperCase() +
            statusValue.slice(1);

        status.className =
            "loan-status status-" + statusValue;

        statusCell.appendChild(status);


        // Actions

        const actions = row.insertCell();


        // Return Book - Owner or Admin

        if (loan.status === "borrowed" &&
            (currentUser.role === "admin" ||
             loan.user_id === currentUser.id)) {

            const returnBtn =
                document.createElement("button");

            returnBtn.textContent = "Return";

            returnBtn.className = "return-btn";

            returnBtn.onclick = () =>
                confirmLoanAction(loan, "return");

            actions.appendChild(returnBtn);

        }


        // Admin Actions

        if (currentUser.role === "admin") {

            if (loan.status === "borrowed") {

                const editBtn =
                    document.createElement("button");

                editBtn.textContent = "Edit";

                editBtn.className = "edit-btn";

                editBtn.onclick = () =>
                    openLoanDialog(loan);

                actions.appendChild(editBtn);

            }

            const deleteBtn =
                document.createElement("button");

            deleteBtn.textContent = "Delete";

            deleteBtn.className = "delete-btn";

            deleteBtn.onclick = () =>
                confirmLoanAction(loan, "delete");

            actions.appendChild(deleteBtn);

        }

        if (!actions.hasChildNodes()) {

            actions.textContent = "-";

        }

    });

    content.appendChild(table);

}


// Open Borrow or Edit Dialog

function openLoanDialog(loan = null) {

    if (!currentUser) {

        return;

    }


    // Check Permissions

    if (loan && currentUser.role !== "admin") {

        return;

    }

    if (!loan && currentUser.role !== "member") {

        return;

    }


    const form = document.getElementById("loanForm");

    const bookSelect =
        document.getElementById("loanBook");

    const dueDate =
        document.getElementById("loanDueDate");

    const bookField =
        document.getElementById("loanBookField");

    const message =
        document.getElementById("loanMessage");

    form.reset();

    message.textContent = "";

    dueDate.min = getLocalDate(1);


    // Edit Due Date - Admin Only

    if (loan) {

        editingLoanId = loan.id;

        bookField.hidden = true;

        bookSelect.required = false;

        document.getElementById("loanDialogTitle")
            .textContent = "Edit Due Date";

        document.getElementById("saveLoanBtn")
            .textContent = "Save Changes";

        dueDate.value = loan.due_date;

    } else {


        // Borrow New Book - Member Only

        editingLoanId = null;

        bookField.hidden = false;

        bookSelect.required = true;

        bookSelect.replaceChildren();

        document.getElementById("loanDialogTitle")
            .textContent = "Borrow Book";

        document.getElementById("saveLoanBtn")
            .textContent = "Borrow Book";

        const availableBooks = loanBooks.filter(

            book => book.available_copies > 0

        );

        if (availableBooks.length === 0) {

            pageMessage.textContent =
                "No books are available for borrowing.";

            return;

        }

        const firstOption =
            document.createElement("option");

        firstOption.value = "";

        firstOption.textContent = "Select a book";

        bookSelect.appendChild(firstOption);

        availableBooks.forEach(book => {

            const option =
                document.createElement("option");

            option.value = book.id;

            option.textContent =
                book.title + " (" +
                book.available_copies +
                " available)";

            bookSelect.appendChild(option);

        });

        dueDate.value = getLocalDate(14);

    }

    loanDialog.showModal();

}


// Send Request

async function sendLoanRequest(url, method, data = null) {

    const options = {

        method: method,

        headers: {
            "Authorization": "Bearer " + token
        }

    };

    if (data !== null) {

        options.headers["Content-Type"] =
            "application/json";

        options.body = JSON.stringify(data);

    }

    const response = await fetch(url, options);

    if (response.status === 401) {

        logout();

        throw new Error("Unauthorized");

    }

    if (!response.ok) {

        const result = await response.json();

        throw new Error(

            typeof result.detail === "string"
            ? result.detail
            : "Unable to complete the operation"

        );

    }

}


// Borrow or Update Loan

document.getElementById("loanForm").onsubmit =
    async function(event) {

    event.preventDefault();

    const button =
        document.getElementById("saveLoanBtn");

    const message =
        document.getElementById("loanMessage");

    const dueDate =
        document.getElementById("loanDueDate").value;

    const isEditing = editingLoanId !== null;

    button.disabled = true;

    message.textContent = "";

    try {


        // Update Loan - Admin Only

        if (isEditing) {

            if (currentUser?.role !== "admin") {

                throw new Error("Access denied");

            }

            await sendLoanRequest(

                "/loans/" + editingLoanId +
                "?new_due_date=" + encodeURIComponent(dueDate),

                "PUT"

            );

        } else {


            // Borrow Book - Member Only

            if (currentUser?.role !== "member") {

                throw new Error("Only members can borrow books");

            }

            const data = {

                book_id: Number(

                    document.getElementById("loanBook").value

                ),

                due_date: dueDate

            };

            await sendLoanRequest(

                "/loans/",

                "POST",

                data

            );

        }

        loanDialog.close();

        const loaded = await loadPage("loans");

        pageMessage.textContent = loaded
            ? (isEditing
                ? "Due date updated successfully!"
                : "Book borrowed successfully!")
            : "Operation completed, but unable to refresh the table.";

    } catch (error) {

        message.textContent = error.message;

    } finally {

        button.disabled = false;

    }

};


// Return or Delete Loan

function confirmLoanAction(loan, action) {

    if (!currentUser) {

        return;

    }

    const title =
        document.getElementById("loanConfirmTitle");

    const text =
        document.getElementById("loanConfirmText");

    const message =
        document.getElementById("loanConfirmMessage");

    const button =
        document.getElementById("confirmLoanAction");

    const isReturn = action === "return";

    if (!isReturn && action !== "delete") {

        return;

    }


    // Delete - Admin Only

    if (!isReturn && currentUser.role !== "admin") {

        return;

    }


    // Return - Owner or Admin

    if (isReturn &&
        currentUser.role !== "admin" &&
        loan.user_id !== currentUser.id) {

        return;

    }

    title.textContent =
        isReturn ? "Return Book" : "Delete Loan";

    text.textContent = isReturn

        ? "Return " + getLoanBookTitle(loan.book_id) + "?"

        : "Are you sure you want to delete this loan record?";

    button.textContent =
        isReturn ? "Return Book" : "Delete Loan";

    button.className =
        isReturn ? "primary-btn" : "catalog-danger";

    message.textContent = "";

    loanConfirmDialog.showModal();

    button.onclick = async function() {

        button.disabled = true;

        message.textContent = "";

        try {

            if (isReturn) {

                await sendLoanRequest(

                    "/loans/" + loan.id + "/return",

                    "POST"

                );

            } else {

                await sendLoanRequest(

                    "/loans/" + loan.id,

                    "DELETE"

                );

            }

            loanConfirmDialog.close();

            const loaded =
                await loadPage("loans");

            pageMessage.textContent = loaded

                ? (isReturn
                    ? "Book returned successfully!"
                    : "Loan deleted successfully!")

                : "Operation completed, but unable to refresh the table.";

        } catch (error) {

            message.textContent = error.message;

        } finally {

            button.disabled = false;

        }

    };

}


// Borrow Button - Member Only

document.getElementById("borrowBookBtn").onclick =
    function() {

        if (currentUser?.role !== "member") {

            return;

        }

        openLoanDialog();

    };


// Search Button

document.getElementById("loanSearch").oninput =
    function() {

        filterLoans();

    };
