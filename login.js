const authCard = document.getElementById("authCard");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const forgotLink = document.getElementById("forgotLink");
const submitBtn = document.getElementById("submitBtn");
const messageBox = document.getElementById("messageBox");
const successOverlay = document.getElementById("successOverlay");
const welcomeText = document.getElementById("welcomeText");


if (togglePassword && passwordInput) {
    togglePassword.addEventListener("click", function () {
        if (passwordInput.type === "password") {
            passwordInput.type = "text";
            togglePassword.textContent = "Hide";
        } else {
            passwordInput.type = "password";
            togglePassword.textContent = "Show";
        }
    });
}


if (forgotLink) {
    forgotLink.addEventListener("click", function (e) {
        e.preventDefault();
        showMessage("Password reset is not set up yet. Please contact the administrator.", "error");
    });
}

if (loginForm && passwordInput) {
    loginForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const usernameField = document.getElementById("username");
        const enteredUser = usernameField ? usernameField.value.trim() : "";
        const enteredPass = passwordInput.value;

        if (!enteredUser) {
            triggerError("Please enter your username or email.");
            return;
        }

        if (enteredPass.length < 4) {
            triggerError("Password must be at least 4 characters.");
            return;
        }

        setSubmitting("Logging in...");
        try {
            const result = await sendAuthRequest("login", {
                identity: enteredUser,
                password: enteredPass
            });
            const displayName = result.user.full_name || result.user.username;
            localStorage.setItem("rentalUser", displayName);
            showMessage("Welcome back, " + displayName + "! Going to Home...", "success");
            setTimeout(function () {
                window.location.href = "home.html";
            }, 700);
        } catch (error) {
            triggerError(error.message);
            resetSubmitButton("Log In");
        }
    });
}

if (signupForm && passwordInput) {
    signupForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        const fullNameField = document.getElementById("fullName");
        const emailField = document.getElementById("email");
        const usernameField = document.getElementById("username");

        const fullName = fullNameField ? fullNameField.value.trim() : "";
        const email = emailField ? emailField.value.trim() : "";
        const username = usernameField ? usernameField.value.trim() : "";
        const password = passwordInput.value;

        if (!fullName) {
            triggerError("Please enter your full name.");
            return;
        }

        if (username.length < 3) {
            triggerError("Username must be at least 3 characters.");
            return;
        }

        if (password.length < 4) {
            triggerError("Password must be at least 4 characters.");
            return;
        }

        setSubmitting("Creating account...");
        try {
            await sendAuthRequest("register", {
                fullName: fullName,
                email: email,
                username: username,
                password: password
            });
            showMessage("Account created for " + fullName + "!", "success");
            if (successOverlay && welcomeText) {
                welcomeText.textContent = "Welcome, " + fullName + "! Redirecting to Log In...";
                successOverlay.classList.add("active");
            }
            setTimeout(function () {
                window.location.href = "login.html";
            }, 2000);
        } catch (error) {
            triggerError(error.message);
            resetSubmitButton("Sign Up");
        }
    });
}

async function sendAuthRequest(action, data) {
    let response;
    try {
        response = await fetch("api.php?action=" + encodeURIComponent(action), {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "same-origin",
            body: JSON.stringify(data)
        });
    } catch (error) {
        throw new Error("Cannot reach the server. Open this site through XAMPP (localhost), not as a file.");
    }

    let result;
    try {
        result = await response.json();
    } catch (error) {
        throw new Error("The server returned an invalid response. Check that PHP is enabled in XAMPP.");
    }
    if (!response.ok) {
        throw new Error(result.error || "The request could not be completed.");
    }
    return result;
}

function setSubmitting(label) {
    if (submitBtn) {
        submitBtn.textContent = label;
        submitBtn.disabled = true;
    }
}

function resetSubmitButton(label) {
    if (submitBtn) {
        submitBtn.textContent = label;
        submitBtn.disabled = false;
    }
}

// Helper: Shake card + show error message
function triggerError(text) {
    showMessage(text, "error");
    if (authCard) {
        authCard.classList.remove("shake");
        void authCard.offsetWidth;
        authCard.classList.add("shake");
    }
}

function showMessage(text, type) {
    if (!messageBox) return;
    messageBox.textContent = text;
    messageBox.className = "message " + type;
}