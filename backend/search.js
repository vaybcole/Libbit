const searchInput = document.querySelector("#book-search");
const filterSelect = document.querySelector("#book-filter");
const results = document.querySelector("#catalog-results");
const searchParams = new URLSearchParams(window.location.search);
const isPatronCatalog = window.location.pathname
    .toLowerCase()
    .endsWith("/patron_index.html");
const isLibrarianCatalog = window.location.pathname
    .toLowerCase()
    .endsWith("/librarian_index.html");
let books = [];

searchInput.value = searchParams.get("q") || "";

function createTextElement(tagName, className, text) {
    const element = document.createElement(tagName);
    element.className = className;
    element.textContent = text || "";
    return element;
}

function renderBooks() {
    const query = searchInput.value.trim().toLowerCase();
    const availability = filterSelect.value;
    let matchingBooks = books.filter((book) => {
        const searchableText = [
            book.title,
            book.author,
            book.genre,
            book.series,
            book.mediaType,
            book.description
        ].filter(Boolean).join(" ").toLowerCase();
        const matchesQuery = searchableText.includes(query);
        const matchesAvailability =
            availability === "all" ||
            availability === "title" ||
            (availability === "available" &&
                book.rentalStatus === "Available") ||
            (availability === "unavailable" &&
                book.rentalStatus === "Checked Out");

        return matchesQuery && matchesAvailability;
    });

    if (availability === "title") {
        matchingBooks.sort((first, second) =>
            first.title.localeCompare(second.title)
        );
    }

    results.replaceChildren();

    if (matchingBooks.length === 0) {
        results.append(createTextElement("p", "", "No matching books found."));
        return;
    }

    for (const book of matchingBooks) {
        const row = document.createElement("article");
        row.className = "catalog-book";

        const cover = document.createElement("div");
        cover.className = "catalog-cover";
        if (book.imageName) {
            const image = document.createElement("img");
            image.className = "real-book-cover";
            image.src = `../Photos/${encodeURIComponent(book.imageName)}`;
            image.alt = `Cover of ${book.title}`;
            image.addEventListener("error", () => image.remove(), {
                once: true
            });
            cover.append(image);
        }

        const information = document.createElement("div");
        information.className = "book-information";
        information.append(
            createTextElement("h2", "", book.title),
            createTextElement("p", "", `Author: ${book.author}`),
            createTextElement("p", "", `Genre: ${book.genre || "Not specified"}`),
            createTextElement("p", "", `Media: ${book.mediaType}`)
        );

        const description = document.createElement("div");
        description.className = "book-description";
        description.append(
            createTextElement("h3", "", "Description"),
            createTextElement(
                "p",
                "",
                book.description || "No description available."
            )
        );

        const availabilityInfo = document.createElement("div");
        availabilityInfo.className = "book-availability";
        const isAvailable = book.rentalStatus === "Available";
        availabilityInfo.append(
            createTextElement("p", "", book.rentalStatus),
            createTextElement(
                "span",
                `status ${isAvailable ? "available" : "unavailable"}`,
                ""
            )
        );

                // Librarians can edit or delete any record. The server refuses
        // to delete an item that is checked out to a patron.
        if (isLibrarianCatalog) {
            const editButton = createTextElement(
                "button",
                "record-button",
                "Edit Record"
            );

            editButton.type = "button";

            editButton.addEventListener("click", () => {
                // Redirect to the edit page for the selected book.
                window.location.href = `../edit-record/index.html?id=${encodeURIComponent(book.id)}`;
            });

            const deleteButton = createTextElement(
                "button",
                "record-button",
                "Delete Record"
            );

            deleteButton.type = "button";

            deleteButton.addEventListener("click", async () => {
                // Ask the librarian to confirm the deletion.
                const confirmed = window.confirm(
                    `Are you sure you want to permanently delete "${book.title}"?`
                );

                if (!confirmed) {
                    return;
                }

                deleteButton.disabled = true;

                try {
                    const response = await fetch(
                        `/api/items/${encodeURIComponent(book.id)}`,
                        { method: "DELETE" }
                    );
                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            result.message || "Unable to delete record."
                        );
                    }

                    window.alert(result.message);

                    // Remove the deleted record from the catalog.
                    books = books.filter((item) => item.id !== book.id);
                    renderBooks();

                } catch (error) {
                    window.alert(error.message);
                    deleteButton.disabled = false;
                }
            });

            availabilityInfo.append(editButton, deleteButton);
        }

        if (isPatronCatalog && isAvailable) {
            const checkoutButton = createTextElement(
                "button",
                "record-button",
                "Check Out"
            );


            checkoutButton.type = "button";

            checkoutButton.addEventListener("click", async () => {

                // Ask the patron to confirm checkout.
                const confirmed = window.confirm(
                    `Check out "${book.title}"?`
                );

                if (!confirmed) {
                    return;
                }

                checkoutButton.disabled = true;
                checkoutButton.textContent = "Checking out...";

                try {
                    // Send the checkout request to the backend.
                    const response = await fetch("/api/loans/checkout", {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                        bookId: book.id
                        })
                    });

                    const result = await response.json();

                    if (!response.ok) {
                        throw new Error(
                            result.message || "Checkout failed."
                        );
                    }

                    // Show the successful checkout message.
                    window.alert(
                        `${result.message} Return within ${result.loanDays} days.`
                    );

                    // Refresh the catalog availability.
                    window.location.reload();

                } catch (error) {
                    window.alert(error.message);

                    checkoutButton.disabled = false;
                    checkoutButton.textContent = "Check Out";
                }
            });

            availabilityInfo.append(checkoutButton);
        }

        row.append(cover, information, description, availabilityInfo);
        results.append(row);
    }
}

searchInput.addEventListener("input", renderBooks);
filterSelect.addEventListener("change", renderBooks);

fetch("/api/items")
    .then((response) => {
        if (!response.ok) {
            throw new Error("Unable to load catalog books.");
        }

        return response.json();
    })
    .then((items) => {
        books = items;
        renderBooks();
    })
    .catch((error) => {
        console.error(error);
        results.replaceChildren(
            createTextElement(
                "p",
                "",
                "Unable to load books. Please try again later."
            )
        );
    });
