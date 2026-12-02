const verifyForm = document.getElementById("verifyForm");
const otpInput = document.getElementById("otp");
const verifyBtn = document.getElementById("verifyBtn");
const resendBtn = document.getElementById("resendBtn");
const message = document.getElementById("message");

const email = sessionStorage.getItem("signupEmail");

if (!email) {
    message.style.color = "red";
    message.textContent = "No registration email found. Please register again.";
    verifyBtn.disabled = true;
    resendBtn.disabled = true;
}

verifyForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const otp = otpInput.value.trim();

    if (!/^\d{6}$/.test(otp)) {
        message.style.color = "red";
        message.textContent = "Please enter a valid 6-digit OTP.";
        return;
    }

    verifyBtn.disabled = true;
    verifyBtn.textContent = "Verifying...";

    try {
        const response = await fetch(
            "http://localhost:3000/api/otp/verify",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email, otp })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Verification failed");
        }

        message.style.color = "green";
        message.textContent = "Email verified successfully!";

        sessionStorage.removeItem("signupEmail");
        verifyForm.reset();
        resendBtn.disabled = true;

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message;
    } finally {
        verifyBtn.disabled = false;
        verifyBtn.textContent = "Verify Email";
    }
});

// Resend OTP
resendBtn.addEventListener("click", async () => {
    if (!email) return;

    resendBtn.disabled = true;
    resendBtn.textContent = "Sending...";

    try {
        const response = await fetch(
            "http://localhost:3000/api/otp/send",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ email })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Could not resend OTP");
        }

        message.style.color = "green";
        message.textContent = data.message;

    } catch (error) {
        message.style.color = "red";
        message.textContent = error.message;
    } finally {
        resendBtn.disabled = false;
        resendBtn.textContent = "Resend OTP";
    }
});