function createCatalogSection(config) {

    let items = [];

    let editingId = null;

    const endpoint = "/" + config.page + "/";


    // Create Add and Edit Dialog

    const dialog = document.createElement("dialog");

    dialog.className = "user-dialog catalog-dialog";

    dialog.innerHTML = `

        <h2 class="catalog-dialog-title"></h2>

        <form>

            <label for="${config.page}Name">
                ${config.label} name
            </label>

            <input type="text"
                   id="${config.page}Name"
                   class="catalog-input-name"
                   minlength="2"
                   maxlength="${config.maxLength}"
                   required>

            <label for="${config.page}Details">
                ${config.detailsLabel}
            </label>

            <textarea id="${config.page}Details"
                      class="catalog-input-details"></textarea>

            <p class="dialog-message"
               role="status"></p>

            <div class="form-actions">

                <button type="button"
                        class="secondary-btn catalog-cancel">

                    Cancel

                </button>

                <button type="submit" class="primary-btn">

                    Save ${config.label}

                </button>

            </div>

        </form>

    `;

    document.body.appendChild(dialog);


    const form = dialog.querySelector("form");

    const nameInput =
        dialog.querySelector(".catalog-input-name");

    const detailsInput =
        dialog.querySelector(".catalog-input-details");

    const message =
        dialog.querySelector(".dialog-message");


    dialog.querySelector(".catalog-cancel").onclick = () => {

        dialog.close();

    };


    // Create Delete Dialog

    const deleteDialog = document.createElement("dialog");

    deleteDialog.className = "user-dialog";

    deleteDialog.innerHTML = `

        <h2>Delete ${config.label}</h2>

        <p class="catalog-delete-text"></p>

        <p class="dialog-message"
           role="status"></p>

        <div class="form-actions">

            <button class="secondary-btn catalog-cancel">

                Cancel

            </button>

            <button class="catalog-danger">

                Delete ${config.label}

            </button>

        </div>

    `;

    document.body.appendChild(deleteDialog);


    deleteDialog.querySelector(".catalog-cancel").onclick = () => {

        deleteDialog.close();

    };


    // Load Records

    async function load() {

        const search = document.getElementById("catalogSearch");

        const addButton =
            document.getElementById("addCatalogBtn");

        search.value = "";

        search.placeholder =
            "Search " + config.page + "...";

        search.oninput = render;


        addButton.textContent =
            "+ Add " + config.label;

        addButton.hidden =
            currentUser.role !== "admin";

        addButton.disabled = true;

        addButton.onclick = () => openDialog();


        try {

            const data = await getData(endpoint);

            if (currentPage !== config.page) {

                return false;

            }

            items = data;

            render();

            addButton.disabled = false;

            return true;

        } catch (error) {

            if (currentPage === config.page) {

                content.textContent = error.message;

            }

            return false;

        }

    }


    // Search and Display Records

    function render() {

        if (currentPage !== config.page) {

            return;

        }

        const search =
            document.getElementById("catalogSearch")
                .value.trim().toLowerCase();

        const filtered = items.filter(item => {

            return item.name.toLowerCase().includes(search) ||

                (item[config.detailsField] ?? "")
                    .toLowerCase().includes(search);

        });

        content.replaceChildren();

        if (filtered.length === 0) {

            content.textContent = "No records found";

            return;

        }

        const table = document.createElement("table");

        const header = table.createTHead().insertRow();

        const columns = [

            "ID",
            "Name",
            config.detailsLabel

        ];

        if (currentUser.role === "admin") {

            columns.push("Actions");

        }

        columns.forEach(column => {

            const th = document.createElement("th");

            th.textContent = column;

            header.appendChild(th);

        });


        const body = table.createTBody();

        filtered.forEach(item => {

            const row = body.insertRow();

            row.insertCell().textContent = item.id;


            const nameCell = row.insertCell();

            nameCell.textContent = item.name;

            nameCell.className = "catalog-name";


            const detailsCell = row.insertCell();

            detailsCell.textContent =
                item[config.detailsField] ?? "-";

            detailsCell.className = "catalog-description";


            if (currentUser.role === "admin") {

                const actions = row.insertCell();

                const editBtn =
                    document.createElement("button");

                editBtn.textContent = "Edit";

                editBtn.className = "edit-btn";

                editBtn.onclick = () => openDialog(item);

                actions.appendChild(editBtn);


                const deleteBtn =
                    document.createElement("button");

                deleteBtn.textContent = "Delete";

                deleteBtn.className = "delete-btn";

                deleteBtn.onclick = () => removeItem(item);

                actions.appendChild(deleteBtn);

            }

        });

        content.appendChild(table);

    }


    // Open Add or Edit Dialog

    function openDialog(item = null) {

        if (currentUser?.role !== "admin") {

            return;

        }

        form.reset();

        message.textContent = "";

        const title =
            dialog.querySelector(".catalog-dialog-title");

        if (item) {

            editingId = item.id;

            title.textContent =
                "Edit " + config.label;

            nameInput.value = item.name;

            detailsInput.value =
                item[config.detailsField] ?? "";

        } else {

            editingId = null;

            title.textContent =
                "Add New " + config.label;

        }

        dialog.showModal();

    }


    // Create and Update

    form.onsubmit = async function(event) {

        event.preventDefault();

        if (currentUser?.role !== "admin") {

            return;

        }

        const button =
            form.querySelector('button[type="submit"]');

        const data = {

            name: nameInput.value.trim()

        };

        data[config.detailsField] =
            detailsInput.value.trim();


        const isEditing = editingId !== null;

        const url = isEditing
            ? endpoint + editingId
            : endpoint;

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

                body: JSON.stringify(data)

            });

            if (response.status === 401) {

                logout();

                return;

            }

            const result = await response.json();

            if (response.ok) {

                dialog.close();

                const loaded = await loadPage(config.page);

                pageMessage.textContent = loaded
                    ? config.label + (isEditing
                        ? " updated successfully!"
                        : " added successfully!")
                    : config.label +
                        " saved, but the table could not be refreshed.";

            } else {

                message.textContent =
                    typeof result.detail === "string"
                    ? result.detail
                    : "Please check the entered information";

            }

        } catch (error) {

            message.textContent = "Connection error";

        } finally {

            button.disabled = false;

        }

    };


    // Delete Record

    function removeItem(item) {

        if (currentUser?.role !== "admin") {

            return;

        }

        const text =
            deleteDialog.querySelector(".catalog-delete-text");

        const deleteMessage =
            deleteDialog.querySelector(".dialog-message");

        const button =
            deleteDialog.querySelector(".catalog-danger");

        text.textContent =
            "Are you sure you want to delete " +
            item.name + "?";

        deleteMessage.textContent = "";

        deleteDialog.showModal();


        button.onclick = async function() {

            button.disabled = true;

            deleteMessage.textContent = "";

            try {

                const response = await fetch(

                    endpoint + item.id, {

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

                    deleteDialog.close();

                    const loaded =
                        await loadPage(config.page);

                    pageMessage.textContent = loaded
                        ? config.label + " deleted successfully!"
                        : config.label +
                            " deleted, but unable to refresh the table.";

                } else {

                    const result = await response.json();

                    deleteMessage.textContent =
                        typeof result.detail === "string"
                        ? result.detail
                        : "Unable to delete record";

                }

            } catch (error) {

                deleteMessage.textContent =
                    "Connection error";

            } finally {

                button.disabled = false;

            }

        };

    }


    return {

        load: load

    };

}


// Authors Configuration

const authorsSection = createCatalogSection({

    page: "authors",

    label: "Author",

    detailsLabel: "Biography",

    detailsField: "biography",

    maxLength: 100

});


// Load Authors

async function loadAuthors() {

    return await authorsSection.load();

}