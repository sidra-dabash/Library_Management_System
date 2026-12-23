// Edit Dialog

const editDialog = document.createElement("dialog");

editDialog.className = "user-dialog";

editDialog.innerHTML = `

    <h2 id="editUserTitle">Edit User</h2>

    <form id="editUserForm">

        <label for="editFullName">Full name</label>

        <input type="text"
               id="editFullName"
               minlength="3"
               maxlength="100"
               required>

        <label for="editUsername">Username</label>

        <input type="text"
               id="editUsername"
               minlength="3"
               maxlength="50"
               required>

        <label for="editEmail">Email address</label>

        <input type="email"
               id="editEmail"
               minlength="5"
               maxlength="120"
               required>

        <p id="editMessage"
           class="dialog-message"
           role="status"></p>

        <div class="form-actions">

            <button type="button"
                    id="cancelEdit"
                    class="secondary-btn">
                Cancel
            </button>

            <button type="submit" class="primary-btn">
                Save Changes
            </button>

        </div>

    </form>

`;

document.body.appendChild(editDialog);


// Delete Dialog

const deleteDialog = document.createElement("dialog");

deleteDialog.className = "user-dialog";

deleteDialog.innerHTML = `

    <h2>Delete User</h2>

    <p id="deleteText"></p>

    <p id="deleteMessage"
       class="dialog-message"
       role="status"></p>

    <div class="form-actions">

        <button type="button"
                id="cancelDelete"
                class="secondary-btn">
            Cancel
        </button>

        <button type="button"
                id="confirmDelete"
                class="delete-btn">
            Delete User
        </button>

    </div>

`;

document.body.appendChild(deleteDialog);


// Close Dialogs

document.getElementById("cancelEdit").onclick = function() {

    editDialog.close();

};

document.getElementById("cancelDelete").onclick = function() {

    deleteDialog.close();

};


// User Actions

function addUserActions(table, users) {

    const header = table.tHead.rows[0];

    const th = document.createElement("th");

    th.textContent = "Actions";

    header.appendChild(th);

    users.forEach((user, index) => {

        const row = table.tBodies[0].rows[index];

        const cell = row.insertCell();

        const isAdmin = currentUser.role === "admin";

        const isOwner = currentUser.id === user.id;


        // Edit Button

        if (isAdmin || isOwner) {

            const editBtn = document.createElement("button");

            editBtn.textContent = isAdmin
                ? "Edit"
                : "Edit Profile";

            editBtn.className = "edit-btn";

            editBtn.onclick = () => editUser(user);

            cell.appendChild(editBtn);

        }


        // Delete Button - Admin Only

        if (isAdmin && user.role !== "admin") {

            const deleteBtn = document.createElement("button");

            deleteBtn.textContent = "Delete";

            deleteBtn.className = "delete-btn";

            deleteBtn.onclick = () => deleteUser(user);

            cell.appendChild(deleteBtn);

        }

    });

}


// Edit User

function editUser(user) {

    const isAdmin = currentUser.role === "admin";

    const isOwner = currentUser.id === user.id;

    if (!isAdmin && !isOwner) {

        return;

    }


    document.getElementById("editUserTitle").textContent =
        isAdmin ? "Edit User" : "Edit My Profile";


    document.getElementById("editFullName").value =
        user.full_name;

    document.getElementById("editUsername").value =
        user.username;

    document.getElementById("editEmail").value =
        user.email;


    const message =
        document.getElementById("editMessage");

    message.textContent = "";

    editDialog.showModal();


    document.getElementById("editUserForm").onsubmit =
        async function(event) {

        event.preventDefault();

        const submitButton =
            this.querySelector('button[type="submit"]');

        const data = {

            full_name:
                document.getElementById("editFullName")
                    .value.trim(),

            username:
                document.getElementById("editUsername")
                    .value.trim(),

            email:
                document.getElementById("editEmail")
                    .value.trim()

        };

        const usernameChanged =
            isOwner && data.username !== currentUser.username;

        submitButton.disabled = true;

        message.textContent = "";

        try {

            const response = await fetch(

                "/users/" + user.id, {

                method: "PUT",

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

                editDialog.close();


                // Login again if username changed

                if (usernameChanged) {

                    logout();

                    return;

                }


                // Update Current User Information

                if (isOwner) {

                    currentUser = result;

                    document.getElementById("currentUser")
                        .textContent =

                        currentUser.username + " | " +
                        currentUser.role.toUpperCase();

                    document.getElementById("welcome")
                        .textContent =

                        "Welcome back, " +
                        currentUser.full_name;

                }


                const loaded = await loadPage("users");

                pageMessage.textContent = loaded

                    ? (isOwner
                        ? "Profile updated successfully!"
                        : "User updated successfully!")

                    : "Changes saved, but unable to refresh the table.";


            } else {

                message.textContent =

                    typeof result.detail === "string"

                    ? result.detail

                    : "Please check the entered information";

            }

        } catch (error) {

            message.textContent = "Connection error";

        } finally {

            submitButton.disabled = false;

        }

    };

}


// Delete User

function deleteUser(user) {

    if (currentUser?.role !== "admin" ||
        user.role === "admin") {

        return;

    }

    document.getElementById("deleteText").textContent =

        "Are you sure you want to delete " +
        user.username +
        "? This action cannot be undone.";


    const message =
        document.getElementById("deleteMessage");

    const confirmButton =
        document.getElementById("confirmDelete");

    message.textContent = "";

    deleteDialog.showModal();


    confirmButton.onclick = async function() {

        confirmButton.disabled = true;

        message.textContent = "";

        try {

            const response = await fetch(

                "/users/" + user.id, {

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

                const loaded = await loadPage("users");

                pageMessage.textContent = loaded

                    ? "User deleted successfully!"

                    : "User deleted, but unable to refresh the table.";

            } else {

                const result = await response.json();

                message.textContent =

                    typeof result.detail === "string"

                    ? result.detail

                    : "Unable to delete user";

            }

        } catch (error) {

            message.textContent = "Connection error";

        } finally {

            confirmButton.disabled = false;

        }

    };

}