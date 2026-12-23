function displayMemberProfile(user) {

    content.innerHTML = `

        <div class="profile-wrapper">

            <div class="profile-banner">

                <div class="profile-avatar"
                     id="profileAvatar"></div>

                <div>

                    <h2 id="profileName"></h2>

                    <p>Library Member</p>

                </div>

            </div>


            <div class="profile-info">

                <h3>Personal Information</h3>

                <form id="profileForm">

                    <div class="profile-grid">

                        <div>

                            <label for="profileFullName">
                                Full name
                            </label>

                            <input type="text"
                                   id="profileFullName"
                                   minlength="3"
                                   maxlength="100"
                                   required>

                        </div>

                        <div>

                            <label for="profileUsername">
                                Username
                            </label>

                            <input type="text"
                                   id="profileUsername"
                                   minlength="3"
                                   maxlength="50"
                                   required>

                        </div>

                    </div>

                    <label for="profileEmail">
                        Email address
                    </label>

                    <input type="email"
                           id="profileEmail"
                           maxlength="120"
                           required>

                    <p id="profileMessage"
                       class="profile-message"
                       role="status"></p>

                    <div class="profile-actions">

                        <button type="button"
                                id="resetProfile"
                                class="secondary-btn">

                            Cancel

                        </button>

                        <button type="submit"
                                class="primary-btn">

                            Save Changes

                        </button>

                    </div>

                </form>

            </div>

        </div>

    `;


    // Display User Information

    function fillProfile(userData) {

        document.getElementById("profileName").textContent =
            userData.full_name;

        document.getElementById("profileFullName").value =
            userData.full_name;

        document.getElementById("profileUsername").value =
            userData.username;

        document.getElementById("profileEmail").value =
            userData.email;


        const initials = userData.full_name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map(name => name.charAt(0))
            .join("")
            .toUpperCase();

        document.getElementById("profileAvatar").textContent =
            initials;

    }


    fillProfile(user);


    // Cancel Changes

    document.getElementById("resetProfile").onclick =
        function() {

            fillProfile(user);

            document.getElementById("profileMessage")
                .textContent = "";

        };


    // Save Profile

    document.getElementById("profileForm").onsubmit =
        async function(event) {

        event.preventDefault();

        if (currentUser.id !== user.id) {

            return;

        }

        const message =
            document.getElementById("profileMessage");

        const button =
            this.querySelector('button[type="submit"]');


        const data = {

            full_name:
                document.getElementById("profileFullName")
                    .value.trim(),

            username:
                document.getElementById("profileUsername")
                    .value.trim(),

            email:
                document.getElementById("profileEmail")
                    .value.trim()

        };


        const usernameChanged =
            data.username !== currentUser.username;


        button.disabled = true;

        message.textContent = "";

        message.classList.remove("error");


        try {

            const response = await fetch(

                "/users/" + currentUser.id, {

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

                if (usernameChanged) {

                    logout();

                    return;

                }


                currentUser = result;

                user = result;


                document.getElementById("currentUser")
                    .textContent =

                    result.username + " | " +
                    result.role.toUpperCase();


                document.getElementById("welcome")
                    .textContent =

                    "Welcome back, " + result.full_name;


                if (currentPage === "users") {

                    fillProfile(result);

                    message.textContent =
                        "Profile updated successfully!";

                }

            } else {

                message.classList.add("error");

                message.textContent =

                    typeof result.detail === "string"

                    ? result.detail

                    : "Please check your information.";

            }


        } catch (error) {

            message.classList.add("error");

            message.textContent = "Connection error";

        } finally {

            button.disabled = false;

        }

    };

}