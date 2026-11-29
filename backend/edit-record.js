const form = document.querySelector("#itemForm");
const message = document.querySelector("#message");
const saveButton = form.querySelector(".save-button");
const deleteButton = document.querySelector(".delete-button");
const recordId = new URLSearchParams(window.location.search).get("id");
let recordLoaded = false;

function showError(error, fallbackMessage) {
    message.dataset.success = "false";
    message.textContent = error.message || fallbackMessage;
}

async function loadRecord() {
    try {
        if (!recordId) {
            throw new Error(
                "No record was selected. Return to the catalog and choose a record to edit."
            );
        }

        message.textContent = "Loading record...";
        const response = await fetch("/api/items");
        const items = await response.json();
        if (!response.ok) {
            throw new Error(items.message || "Unable to load the selected record.");
        }

        const item = items.find(
            (candidate) => String(candidate.id) === recordId
        );
        if (!item) {
            throw new Error("The selected record could not be found.");
        }

        for (const field of [
            "title",
            "mediaType",
            "genre",
            "series",
            "copyNumber",
            "author",
            "publicationDate",
            "description",
            "imageName"
        ]) {
            form.elements.namedItem(field).value = item[field] ?? "";
        }

        recordLoaded = true;
        saveButton.disabled = false;
        deleteButton.disabled = false;
        message.textContent = `Loaded record: ${item.title}`;
    } catch (error) {
        showError(error, "Unable to load the selected record.");
    }
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!recordLoaded) {
        showError(
            new Error("The selected record has not loaded. Please reload the page and try again."),
            "Unable to save record."
        );
        return;
    }

        message.removeAttribute("data-success");

    const value = (field) => form.elements.namedItem(field).value.trim();
    const item = {
        title: value("title"),
        mediaType: value("mediaType"),
        genre: value("genre"),
        series: value("series"),
        // Sent as typed so the copy count can be checked properly.
        copyNumber: value("copyNumber"),
        author: value("author"),
        publicationDate: value("publicationDate"),
        description: value("description"),
        imageName: value("imageName")
    };

    // Stop the save and say which required field(s) are blank.
    const requiredFields = [
        ["title", "title"],
        ["mediaType", "media type"],
        ["genre", "genre"],
        ["series", "series"],
        ["copyNumber", "copy"],
        ["author", "author"],
        ["publicationDate", "publication date"]
    ];
    const missingFields = requiredFields
        .filter(([field]) => item[field] === "")
        .map(([, label]) => label);

    if (missingFields.length > 0) {
        showError(
            new Error(`Missing required field(s): ${missingFields.join(", ")}.`),
            "Unable to save record."
        );
        return;
    }

    // Stop the save when the copy count is negative or not a number.
    if (!/^\d+$/.test(item.copyNumber)) {
        showError(
            new Error(
                "Copy count must be a non-negative whole number. " +
                `"${item.copyNumber}" is not valid - enter digits only ` +
                "(for example 0, 1, or 12) and correct the entry before " +
                "saving again."
            ),
            "Unable to save record."
        );
        return;
    }

    message.textContent = "Saving record...";

    try {
        const response = await fetch(`/api/items/${encodeURIComponent(recordId)}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(item)
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.message || "Unable to save record.");
        }

        message.dataset.success = "true";
        message.textContent = result.message;
        setTimeout(() => {
            window.location.assign("/catalog");
        },1500)
    } catch (error) {
        showError(error, "Unable to reach the server.");
    }
});

deleteButton.addEventListener("click", async () => {
    if (!recordLoaded || !window.confirm(
        "Are you sure you want to permanently delete this record?"
    )) {
        return;
    }

    deleteButton.disabled = true;
    message.textContent = "Deleting record...";
    message.removeAttribute("data-success");

    try {
        const response = await fetch(`/api/items/${encodeURIComponent(recordId)}`, {
            method: "DELETE"
        });
        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.message || "Unable to delete record.");
        }

        window.alert(result.message);
        window.location.assign("../catalog/Librarian_index.html");
    } catch (error) {
        deleteButton.disabled = false;
        showError(error, "Unable to reach the server.");
    }
});

loadRecord();
