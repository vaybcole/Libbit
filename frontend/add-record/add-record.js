const form = document.getElementById("itemForm");
const message = document.getElementById("message");

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    message.textContent = "Saving record...";
    message.removeAttribute("data-success");

    const item = {
        title: document.getElementById("title").value,
        mediaType: document.getElementById("mediaType").value,
        genre: document.getElementById("genre").value,
        series: document.getElementById("series").value,
        copyNumber: Number(document.getElementById("copyNumber").value),
        author: document.getElementById("author").value,
        publicationDate:
            document.getElementById("publicationDate").value,
        description: document.getElementById("description").value,
        imageName: document.getElementById("imageName").value
    };

    try {
        const response = await fetch("/api/items", {
            method: "POST",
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
        message.textContent = `${result.message} Database record ID: ${result.item.id}.`;
        form.reset();
    } catch (error) {
        message.dataset.success = "false";
        message.textContent = error.message || "Unable to reach the server.";
    }
});