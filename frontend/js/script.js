document.getElementById("loginForm")
    .addEventListener("submit", async function(event) {

    event.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;
    const message = document.getElementById("message");

    const data = new URLSearchParams();

    data.append("username", username);
    data.append("password", password);

    try {

        const response = await fetch("/token", {

            method: "POST",

            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },

            body: data

        });

        const result = await response.json();

        if (response.ok) {

    sessionStorage.setItem("token", result.access_token);

    window.location.href = "/frontend/dashboard.html";

} else {

            message.style.color = "red";

            message.textContent = "Invalid username or password";

        }

    } catch (error) {

        message.style.color = "red";

        message.textContent = "Connection error";

    }

});