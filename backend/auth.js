const profileImages = [
    { name: "Libbit Frog", image: "Libbit_Frog.png" },
    { name: "Jumping Frog", image: "Frog_jumping.png" },
    { name: "Frog and Toad", image: "frog_and_toad_are_friends.jpg" },
    { name: "Spot", image: "wheres_spot.jpg" }
];

function profileImageKey(accountId) {
    return `libbit.profile-image.${accountId}`;
}

function getProfileImage(accountId) {
    const savedImage = localStorage.getItem(profileImageKey(accountId));
    const profileImage = profileImages.find(
        (option) => option.image === savedImage
    );

    return profileImage || profileImages[0];
}

function setProfileImage(accountId, image) {
    const profileImage = profileImages.find(
        (option) => option.image === image
    );

    if (!profileImage) {
        throw new Error("Choose one of the available profile images.");
    }

    localStorage.setItem(profileImageKey(accountId), image);

    const avatar = document.querySelector(
        `header .profile-avatar[data-account-id="${accountId}"] img`
    );
    if (avatar) {
        avatar.src = `/Photos/${encodeURIComponent(profileImage.image)}`;
    }
}

window.LibbitProfile = {
    images: profileImages,
    getImage: getProfileImage,
    setImage: setProfileImage
};

async function updateLoginControl() {
    const loginControl = document.querySelector("header .login");

    if (!loginControl) {
        return;
    }

    const response = await fetch("/api/login/session");

    if (!response.ok) {
        throw new Error("Unable to check the login session.");
    }

    const session = await response.json();

    if (!session.authenticated) {
        return;
    }

    if (session.account?.role === "patron") {
        const image = getProfileImage(session.account.id);
        const username = session.account.username || "Patron";
        const avatar = document.createElement("img");
        avatar.src = `/Photos/${encodeURIComponent(image.image)}`;
        avatar.alt = "";

        const dashboardName = document.createElement("span");
        dashboardName.className = "profile-avatar-name";
        dashboardName.textContent = `${username}`;

        loginControl.replaceChildren(avatar, dashboardName);
        loginControl.href = "/patron/index.html";
        loginControl.classList.add("profile-avatar");
        loginControl.dataset.accountId = String(session.account.id);
        loginControl.setAttribute(
            "aria-label",
            `Open ${username}'s dashboard`
        );
        loginControl.title = `${username}'s dashboard`;
        return;
    }

    loginControl.textContent = `Log out${session.account?.username
        ? ` (${session.account.username})`
        : ""}`;
    loginControl.href = "#logout";
    loginControl.setAttribute("aria-label", "Log out");
}

document.addEventListener("DOMContentLoaded", () => {
    updateLoginControl().catch((error) => {
        console.error(error);
    });

    document.querySelector("header .login")?.addEventListener(
        "click",
        async (event) => {
            if (event.currentTarget.getAttribute("href") !== "#logout") {
                return;
            }

            event.preventDefault();
            try {
                const response = await fetch("/api/login/logout", {
                    method: "POST"
                });

                if (!response.ok) {
                    throw new Error("Unable to log out.");
                }

                window.location.reload();
            } catch (error) {
                console.error(error);
                window.alert(error.message || "Unable to log out.");
            }
        }
    );

    const loginForm = document.querySelector('form[action="/api/login"]');

    loginForm?.addEventListener("submit", async (event) => {
        event.preventDefault();

        let status = loginForm.querySelector("[data-login-status]");
        if (!status) {
            status = document.createElement("p");
            status.dataset.loginStatus = "true";
            status.setAttribute("role", "status");
            loginForm.append(status);
        }

        status.textContent = "Logging in...";

        try {
            const response = await fetch(loginForm.action, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams(new FormData(loginForm))
            });
            const contentType = response.headers.get("content-type") || "";
            const result = contentType.includes("application/json")
                ? await response.json()
                : { message: await response.text() };

            if (!response.ok) {
                throw new Error(result.message || "Unable to log in.");
            }

            status.textContent =
                `Login successful! Welcome, ${result.account.firstName}.`;
            await updateLoginControl();
            setTimeout(() => {
                window.location.assign("../index.html")
            },1500)
        } catch (error) {
            status.textContent = error.message ||
                "Unable to reach the server.";
        }
    });

    const signupForm = document.querySelector('form[action="/api/signup"]');

    signupForm?.addEventListener("submit", async (event) => {
        event.preventDefault();

        let status = signupForm.querySelector("[data-signup-status]");
        if (!status) {
            status = document.createElement("p");
            status.dataset.signupStatus = "true";
            status.setAttribute("role", "status");
            signupForm.append(status);
        }

        status.textContent = "Creating your account...";

        try {
            const response = await fetch(signupForm.action, {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams(new FormData(signupForm))
            });
            const message = await response.text();

            if (!response.ok) {
                throw new Error(message || "Unable to create your account.");
            }

            window.alert(message);
            window.location.assign("../login/index.html");
        } catch (error) {
            status.textContent = error.message ||
                "Unable to reach the server.";
        }
    });
});
