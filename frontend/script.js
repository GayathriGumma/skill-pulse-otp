const signupForm = document.getElementById("signupForm");
const message = document.getElementById("message");
const signupBtn = document.getElementById("signupBtn");

signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    if (!name || !email || !password) {
        message.textContent = "Please fill in all fields.";
        message.style.color = "red";
        return;
    }

    signupBtn.disabled = true;
    signupBtn.textContent = "Sending OTP...";
    message.textContent = "";

    try {
        const response = await fetch(
            "http://localhost:3000/api/otp/register",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    name,
                    email,
                    password
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Registration failed");
        }

        // Store only the email, never the password
        sessionStorage.setItem("signupEmail", email);

        message.style.color = "green";
        message.textContent = data.message;

        window.location.href = "verify.html";

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message;
    } finally {
        signupBtn.disabled = false;
        signupBtn.textContent = "Create Account";
    }
});