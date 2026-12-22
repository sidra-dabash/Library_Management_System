document.getElementById("registerForm")
    .addEventListener("submit", async function(event) {

    event.preventDefault();

    const full_name = document.getElementById("full_name").value.trim();
    const username = document.getElementById("username").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    const message = document.getElementById("message");

    if (password !== confirmPassword) {

        message.style.color = "red";
        message.textContent = "Passwords do not match";

        return;
    }

    const user = {
        full_name: full_name,
        username: username,
        email: email,
        password: password
    };

    try {

        const response = await fetch("/users/", {

            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(user)

        });

        const result = await response.json();

        if (response.ok) {

            message.style.color = "green";
            message.textContent =
                "Account created successfully! Please sign in.";

            document.getElementById("registerForm").reset();

        } else {

            message.style.color = "red";

            message.textContent =
                typeof result.detail === "string"
                ? result.detail
                : "Unable to create account. Check your information.";

        }

    } catch (error) {

        message.style.color = "red";
        message.textContent = "Connection error";

    }

});