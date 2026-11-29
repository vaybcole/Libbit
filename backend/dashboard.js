(function () {
    const dashboardMessage = document.querySelector("#dashboard-message");
    const customizeButton = document.querySelector("#customize-profile");
    const profileOptions = document.querySelector("#profile-options");
    const profileImages = document.querySelector("#profile-images");
    const profileMessage = document.querySelector("#profile-message");
    const logoutButton = document.querySelector("#logout-button");
    let account;

    function renderProfileChoices() {
        const currentImage = window.LibbitProfile.getImage(account.id).image;

        profileImages.replaceChildren(...window.LibbitProfile.images.map(
            (option) => {
                const button = document.createElement("button");
                button.type = "button";
                button.className = "profile-image-choice";
                button.setAttribute(
                    "aria-pressed",
                    String(option.image === currentImage)
                );
                button.setAttribute("aria-label", `Choose ${option.name}`);

                const image = document.createElement("img");
                image.src = `../Photos/${encodeURIComponent(option.image)}`;
                image.alt = "";

                const label = document.createElement("span");
                label.textContent = option.name;
                button.append(image, label);

                button.addEventListener("click", () => {
                    try {
                        window.LibbitProfile.setImage(account.id, option.image);
                        profileMessage.textContent = "Profile image updated.";
                        renderProfileChoices();
                    } catch (error) {
                        profileMessage.textContent = error.message;
                    }
                });

                return button;
            }
        ));
    }

    async function loadDashboard() {
        const response = await fetch("/api/login/session");
        const session = await response.json();

        if (!response.ok) {
            throw new Error("Unable to check the login session.");
        }

        if (!session.authenticated || session.account?.role !== "patron") {
            dashboardMessage.textContent =
                "Log in with a patron account to view your dashboard.";
            document.querySelector("#loans-container").textContent =
                "Your checkout information is available to patrons only.";
            document.querySelector("#loan-count").textContent = "";
            customizeButton.disabled = true;
            logoutButton.disabled = true;
            return;
        }

        account = session.account;
        dashboardMessage.textContent =
            `Welcome, ${account.firstName || account.username}.`;
        renderProfileChoices();
        await window.loadPatronLoans();
    }

    customizeButton.addEventListener("click", () => {
        profileOptions.hidden = !profileOptions.hidden;
        customizeButton.setAttribute(
            "aria-expanded",
            String(!profileOptions.hidden)
        );
    });

    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;

        try {
            const response = await fetch("/api/login/logout", {
                method: "POST"
            });

            if (!response.ok) {
                throw new Error("Unable to log out.");
            }

            window.location.assign("../index.html");
        } catch (error) {
            dashboardMessage.textContent = error.message;
            logoutButton.disabled = false;
        }
    });

    loadDashboard().catch((error) => {
        dashboardMessage.textContent = error.message;
    });
})();
