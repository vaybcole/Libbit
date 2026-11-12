const form = document.getElementById("itemForm");
const message = document.getElementById("message");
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

    message.textContent = "Saving record...";
    message.removeAttribute("data-success");

    const item = {
        title: form.elements.namedItem("title").value,
        mediaType: form.elements.namedItem("mediaType").value,
        genre: form.elements.namedItem("genre").value,
        series: form.elements.namedItem("series").value,
        copyNumber: Number(form.elements.namedItem("copyNumber").value),
        author: form.elements.namedItem("author").value,
        publicationDate: form.elements.namedItem("publicationDate").value,
        description: form.elements.namedItem("description").value,
        imageName: form.elements.namedItem("imageName").value
    };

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
