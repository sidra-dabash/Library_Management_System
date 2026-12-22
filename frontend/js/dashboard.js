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

let currentPage = "home";

let currentUser = null;


// Logout

function logout() {

    sessionStorage.removeItem("token");

    window.location.replace("index.html");

}

document.getElementById("logout").onclick = logout;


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
        currentUser?.role === "admin") {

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

    currentPage = page;

    pageMessage.textContent = "";

    addUserBtn.hidden = true;

    booksToolbar.hidden = true;

    addBookBtn.hidden = true;

    catalogToolbar.hidden = true;

    addCatalogBtn.hidden = true;

    loansToolbar.hidden = true;


    document.querySelectorAll(".nav-button").forEach(button => {

        button.classList.toggle(

            "active",

            button.dataset.page === page

        );

    });


    // Home

    if (page === "home") {

        await showHome();

        return true;

    }


    overview.hidden = true;

    const title =
        page.charAt(0).toUpperCase() + page.slice(1);

    document.getElementById("pageTitle").textContent =
        title;

    document.getElementById("recordsTitle").textContent =
        title;

    content.textContent = "Loading...";


    // Books Page

    if (page === "books") {

        booksToolbar.hidden = false;

        addBookBtn.hidden =
            currentUser.role !== "admin";

        document.getElementById("bookSearch").value = "";

        return await loadBooks();

    }


    // Authors Page

    if (page === "authors") {

        catalogToolbar.hidden = false;

        return await loadAuthors();

    }


    // Categories Page

    if (page === "categories") {

        catalogToolbar.hidden = false;

        return await loadCategories();

    }


    // Loans Page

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


    // Users Page

    if (page === "users") {

        if (currentUser.role === "admin") {

            addUserBtn.hidden = false;

        }

        try {

            let data;

            if (currentUser.role === "admin") {

                data = await getData("/users/");

            } else {

                data = [await getData("/users/me")];

            }


            if (currentPage === page) {

                displayTable(data, [

                    "id",
                    "full_name",
                    "username",
                    "email",
                    "role"

                ]);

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


// Close User Dialog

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
            document.getElementById("newFullName").value.trim(),

        username:
            document.getElementById("newUsername").value.trim(),

        email:
            document.getElementById("newEmail").value.trim(),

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


// Check Current User

async function initialize() {

    if (!token) {

        logout();

        return;

    }


    try {

        const user = await getData("/users/me");

        currentUser = user;

        document.getElementById("currentUser").textContent =
            user.username + " | " + user.role.toUpperCase();

        document.getElementById("welcome").textContent =
            "Welcome back, " + user.full_name;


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