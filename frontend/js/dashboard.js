
const token = sessionStorage.getItem("token");

const content = document.getElementById("content");
const overview = document.getElementById("overview");

const addUserBtn = document.getElementById("addUserBtn");
const userDialog = document.getElementById("userDialog");
const addUserForm = document.getElementById("addUserForm");
const userMessage = document.getElementById("userMessage");
const pageMessage = document.getElementById("pageMessage");

const booksToolbar = document.getElementById("booksToolbar");
const addBookBtn = document.getElementById("addBookBtn");

const catalogToolbar = document.getElementById("catalogToolbar");
const addCatalogBtn = document.getElementById("addCatalogBtn");

const loansToolbar = document.getElementById("loansToolbar");

const accountContainer = document.getElementById("accountContainer");
const accountButton = document.getElementById("accountButton");
const accountDropdown = document.getElementById("accountDropdown");
const myProfileBtn = document.getElementById("myProfileBtn");

let currentPage = "home";
let currentUser = null;


// Logout

function logout() {
    sessionStorage.removeItem("token");
    window.location.replace("index.html");
}

document.getElementById("logout").onclick = logout;


// Account Menu

function closeAccountMenu() {

    accountDropdown.hidden = true;

    accountButton.setAttribute("aria-expanded", "false");

}

accountButton.onclick = function() {

    const isOpen = !accountDropdown.hidden;

    accountDropdown.hidden = isOpen;

    accountButton.setAttribute(
        "aria-expanded",
        String(!isOpen)
    );

};


// Close Menu When Clicking Outside

document.addEventListener("click", function(event) {

    if (!accountContainer.contains(event.target)) {
        closeAccountMenu();
    }

});


// Close Menu With Escape

document.addEventListener("keydown", function(event) {

    if (event.key === "Escape" && !accountDropdown.hidden) {

        closeAccountMenu();

        accountButton.focus();

    }

});


// Open My Profile

myProfileBtn.onclick = function() {

    closeAccountMenu();

    if (currentUser && currentUser.role !== "admin") {
        loadPage("users");
    }

};


// Display Account Information

function displayAccount(user) {

    document.getElementById("currentUser").textContent =
        user.username + " | " + user.role.toUpperCase();

    document.getElementById("accountAvatar").textContent =
        user.username.substring(0, 2).toUpperCase();

    myProfileBtn.hidden = user.role === "admin";

    accountContainer.hidden = false;

}


// Fetch Data

async function getData(url) {

    const response = await fetch(url, {

        headers: {
            "Authorization": "Bearer " + token
        }

    });

    if (response.status === 401) {

        logout();

        throw new Error("Unauthorized");

    }

    if (!response.ok) {

        throw new Error("Unable to load data");

    }

    return await response.json();

}


// Display Table

function displayTable(data, columns) {

    content.replaceChildren();

    if (data.length === 0) {

        content.textContent = "No records found";

        return;

    }

    const table = document.createElement("table");

    const header = table.createTHead().insertRow();

    columns.forEach(column => {

        const th = document.createElement("th");

        th.textContent =
            column.replaceAll("_", " ").toUpperCase();

        header.appendChild(th);

    });

    const body = table.createTBody();

    data.forEach(item => {

        const row = body.insertRow();

        columns.forEach(column => {

            const cell = row.insertCell();

            cell.textContent = item[column] ?? "-";

        });

    });

    if (currentPage === "users" &&
        currentUser.role === "admin") {

        addUserActions(table, data);

    }

    content.appendChild(table);

}


// Dashboard Overview

async function showHome() {

    overview.hidden = false;

    addUserBtn.hidden = true;

    booksToolbar.hidden = true;

    catalogToolbar.hidden = true;

    loansToolbar.hidden = true;

    document.getElementById("pageTitle").textContent =
        "Overview";

    document.getElementById("recordsTitle").textContent =
        "Library Books";

    document.getElementById("loansLabel").textContent =
        currentUser.role === "admin"
        ? "Total Loans"
        : "My Loans";

    content.textContent = "Loading...";

    const requests = [

        ["books", "booksCount"],

        ["authors", "authorsCount"],

        ["categories", "categoriesCount"],

        ["loans", "loansCount"]

    ];

    await Promise.all(requests.map(async ([type, id]) => {

        try {

            const data = await getData("/" + type + "/");

            document.getElementById(id).textContent =
                data.length;

            if (type === "books" && currentPage === "home") {

                displayTable(data, [

                    "id",
                    "title",
                    "isbn",
                    "available_copies"

                ]);

            }

        } catch (error) {

            document.getElementById(id).textContent = "—";

            if (type === "books" && currentPage === "home") {

                content.textContent = error.message;

            }

        }

    }));

}


// Navigation

async function loadPage(page) {

    if (!currentUser) {
        return false;
    }

    closeAccountMenu();

    currentPage = page;

    pageMessage.textContent = "";

    addUserBtn.hidden = true;

    booksToolbar.hidden = true;

    addBookBtn.hidden = true;

    catalogToolbar.hidden = true;

    addCatalogBtn.hidden = true;

    loansToolbar.hidden = true;

    document.getElementById("recordsTitle").hidden = false;


    // Active Navigation Button

    document.querySelectorAll(".nav-button").forEach(button => {

        button.classList.toggle(

            "active",

            !button.hidden && button.dataset.page === page

        );

    });


    // Active Profile Button

    myProfileBtn.classList.toggle(

        "active",

        page === "users" && currentUser.role !== "admin"

    );


    if (page === "home") {

        await showHome();

        return true;

    }

    overview.hidden = true;

    let title =
        page.charAt(0).toUpperCase() + page.slice(1);


    if (currentUser.role !== "admin") {

        if (page === "users") {
            title = "My Profile";
        }

        if (page === "books") {
            title = "Browse Books";
        }

        if (page === "loans") {
            title = "My Loans";
        }

    }

    document.getElementById("pageTitle").textContent =
        title;

    document.getElementById("recordsTitle").textContent =
        title;

    content.textContent = "Loading...";


    // Books

    if (page === "books") {

        booksToolbar.hidden = false;

        addBookBtn.hidden =
            currentUser.role !== "admin";

        document.getElementById("bookSearch").value = "";

        return await loadBooks();

    }


    // Authors

    if (page === "authors") {

        catalogToolbar.hidden = false;

        return await loadAuthors();

    }


    // Categories

    if (page === "categories") {

        catalogToolbar.hidden = false;

        return await loadCategories();

    }


    // Loans

    if (page === "loans") {

        loansToolbar.hidden = false;

        document.getElementById("loanSearch").value = "";

        const button =
            document.getElementById("borrowBookBtn");

        button.disabled = true;

        const loaded = await loadLoans();

        button.disabled = !loaded;

        return loaded;

    }


    // Users or My Profile

    if (page === "users") {

        try {

            // Admin - Manage Users

            if (currentUser.role === "admin") {

                addUserBtn.hidden = false;

                const users = await getData("/users/");

                if (currentPage === page) {

                    displayTable(users, [

                        "id",
                        "full_name",
                        "username",
                        "email",
                        "role"

                    ]);

                }

            } else {

                // Member - Personal Profile

                const user = await getData("/users/me");

                if (currentPage === page) {

                    currentUser = user;

                    displayAccount(user);

                    document.getElementById("recordsTitle")
                        .hidden = true;

                    displayMemberProfile(user);

                }

            }

            return true;

        } catch (error) {

            if (currentPage === page) {

                content.textContent = error.message;

            }

            return false;

        }

    }

    return false;

}


// Open Add User Dialog

addUserBtn.onclick = function() {

    if (currentUser?.role !== "admin") {

        return;

    }

    addUserForm.reset();

    userMessage.textContent = "";

    userDialog.showModal();

};


// Close Dialog

document.getElementById("cancelUserBtn").onclick = function() {

    userDialog.close();

};

userDialog.addEventListener("close", function() {

    addUserForm.reset();

    userMessage.textContent = "";

});


// Add User

addUserForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    if (currentUser?.role !== "admin") {

        userMessage.textContent = "Access denied";

        return;

    }

    const submitButton =
        addUserForm.querySelector('button[type="submit"]');

    const user = {

        full_name:
            document.getElementById("newFullName")
                .value.trim(),

        username:
            document.getElementById("newUsername")
                .value.trim(),

        email:
            document.getElementById("newEmail")
                .value.trim(),

        password:
            document.getElementById("newPassword").value

    };

    submitButton.disabled = true;

    userMessage.textContent = "";

    try {

        const response = await fetch("/users/", {

            method: "POST",

            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            },

            body: JSON.stringify(user)

        });

        if (response.status === 401) {

            logout();

            return;

        }

        const result = await response.json();

        if (response.ok) {

            addUserForm.reset();

            userDialog.close();

            const loaded = await loadPage("users");

            pageMessage.textContent = loaded
                ? "User created successfully!"
                : "User created, but unable to refresh the table.";

        } else {

            userMessage.textContent =
                typeof result.detail === "string"
                ? result.detail
                : "Unable to create user. Check the information.";

        }

    } catch (error) {

        userMessage.textContent = "Connection error";

    } finally {

        submitButton.disabled = false;

    }

});


// Initialize Dashboard

async function initialize() {

    if (!token) {

        logout();

        return;

    }

    try {

        const user = await getData("/users/me");

        currentUser = user;

        displayAccount(user);

        document.getElementById("welcome").textContent =
            "Welcome back, " + user.full_name;


        // Member Navigation

        if (user.role !== "admin") {

            document.querySelector(
                '[data-page="users"]'
            ).hidden = true;

            document.querySelector(
                '[data-page="books"]'
            ).textContent = "Browse Books";

            document.querySelector(
                '[data-page="loans"]'
            ).textContent = "My Loans";

        }


        // Admin Navigation

        else {

            document.querySelector(
                '[data-page="users"]'
            ).hidden = false;

        }


        document.querySelectorAll(".nav-button").forEach(button => {

            button.onclick =
                () => loadPage(button.dataset.page);

        });

        await loadPage("home");

    } catch (error) {

        logout();

    }

}

initialize();
