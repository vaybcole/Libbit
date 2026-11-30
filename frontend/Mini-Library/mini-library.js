/* Mini-Library pages: list, create, edit, view, and add books.
   Mini-libraries are saved to the logged-in patron's account through
   the /api/mini-libraries routes (backend/mini-library-api.js). */

(function () {

    const API = "/api/mini-libraries";
    const MAX_NAME_LENGTH = 100;
    const MAX_DESCRIPTION_LENGTH = 500;
    const urlParameters = new URLSearchParams(window.location.search);


    /* Send a request and return the JSON answer, or throw its message */
    async function request(url, method, body) {
        const options = { method: method || "GET" };

        if (body !== undefined) {
            options.headers = { "Content-Type": "application/json" };
            options.body = JSON.stringify(body);
        }

        const response = await fetch(url, options);
        let result = {};

        try {
            result = await response.json();
        } catch (error) {
            result = {};
        }

        if (!response.ok) {
            throw new Error(
                result.message || "Something went wrong. Please try again."
            );
        }

        return result;
    }


    /* Show a success or error message on the page */
    function showMessage(text, isSuccess) {
        const message = document.querySelector("#library-message");

        if (!message) {
            return;
        }

        message.textContent = text;
        message.style.color = isSuccess ? "#2e6b2e" : "#b00020";
    }


    function createElement(tagName, className, text) {
        const element = document.createElement(tagName);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    }


    /* Verify the name and description before saving.
       Returns the cleaned values, or null after showing the problem. */
    function readLibraryForm() {
        const name = document.querySelector("#library-name").value.trim();
        const description =
            document.querySelector("#library-description").value.trim();

        if (name === "") {
            showMessage("Missing required field(s): name.", false);
            return null;
        }

        if (name.length > MAX_NAME_LENGTH) {
            showMessage(
                `Name must be ${MAX_NAME_LENGTH} characters or fewer.`,
                false
            );
            return null;
        }

        if (description.length > MAX_DESCRIPTION_LENGTH) {
            showMessage(
                "Description must be " +
                `${MAX_DESCRIPTION_LENGTH} characters or fewer.`,
                false
            );
            return null;
        }

        return { name: name, description: description };
    }


    /* Show the message, then return to the Mini Library page */
    function finishAndReturn(text, button) {
        showMessage(text, true);
        button.disabled = true;

        setTimeout(function () {
            window.location.href = "index.html";
        }, 2000);
    }


    /* ---------- Mini Library main page ---------- */

    async function displayLibraries() {
        const container = document.querySelector("#libraries-container");

        container.replaceChildren(createElement("p", "", "Loading..."));

        let libraries;

        try {
            libraries = (await request(API)).libraries;
        } catch (error) {
            container.replaceChildren(createElement("p", "", error.message));
            return;
        }

        container.replaceChildren();

        if (libraries.length === 0) {
            container.append(
                createElement("p", "", "No Mini Libraries created yet.")
            );
            return;
        }

        for (const library of libraries) {
            const libraryCard = createElement("div", "library-card");

            const openButton = createElement(
                "a", "record-button", "Open Library"
            );
            openButton.href = "library-view.html?id=" + library.id;

            const editButton = createElement("a", "record-button", "Edit");
            editButton.href = "edit-library.html?id=" + library.id;

            const deleteButton = createElement(
                "button", "record-button", "Delete"
            );
            deleteButton.type = "button";

            deleteButton.addEventListener("click", async function () {
                const confirmDelete = confirm(
                    `Are you sure you want to delete "${library.name}"?`
                );

                if (!confirmDelete) {
                    return;
                }

                try {
                    const result = await request(
                        API + "/" + library.id, "DELETE"
                    );

                    await displayLibraries();
                    showMessage(result.message, true);
                } catch (error) {
                    showMessage(error.message, false);
                }
            });

            const bookTotal = library.books.length;

            libraryCard.append(
                createElement("h3", "", library.name),
                createElement(
                    "p", "library-description",
                    library.description || "No description yet."
                ),
                createElement(
                    "p", "",
                    bookTotal + (bookTotal === 1 ? " book" : " books")
                ),
                openButton,
                editButton,
                deleteButton
            );

            container.append(libraryCard);
        }
    }


    /* ---------- Create a Mini Library ---------- */

    function setUpCreateForm(createForm) {
        createForm.addEventListener("submit", async function (event) {

            // Stop the page from refreshing
            event.preventDefault();

            const library = readLibraryForm();

            if (library === null) {
                return;
            }

            try {
                const result = await request(API, "POST", library);

                finishAndReturn(
                    result.message,
                    createForm.querySelector("button[type='submit']")
                );
            } catch (error) {
                showMessage(error.message, false);
            }
        });
    }


    /* ---------- Edit a Mini Library ---------- */

    async function setUpEditForm(editForm) {
        const saveButton = editForm.querySelector("button[type='submit']");
        const pickerGroup = document.querySelector("#library-picker-group");
        const picker = document.querySelector("#library-picker");
        let libraries = [];
        let selectedLibrary = null;

        function selectLibrary(libraryId) {
            selectedLibrary = libraries.find(function (library) {
                return String(library.id) === String(libraryId);
            }) || null;

            document.querySelector("#library-name").value =
                selectedLibrary ? selectedLibrary.name : "";
            document.querySelector("#library-description").value =
                selectedLibrary ? selectedLibrary.description : "";
            saveButton.disabled = selectedLibrary === null;
        }

        saveButton.disabled = true;

        try {
            libraries = (await request(API)).libraries;
        } catch (error) {
            showMessage(error.message, false);
            return;
        }

        if (libraries.length === 0) {
            showMessage(
                "You have no Mini Libraries to edit yet. Create one first!",
                false
            );
            return;
        }

        const requestedId = urlParameters.get("id");

        if (requestedId === null) {
            // Opened from "Edit a Mini Library": let the patron choose.
            for (const library of libraries) {
                const option = createElement("option", "", library.name);
                option.value = library.id;
                picker.append(option);
            }

            pickerGroup.hidden = false;
            picker.addEventListener("change", function () {
                showMessage("", true);
                selectLibrary(picker.value);
            });
            selectLibrary(picker.value);
        } else {
            selectLibrary(requestedId);

            if (selectedLibrary === null) {
                showMessage("Mini Library could not be found.", false);
                return;
            }
        }

        editForm.addEventListener("submit", async function (event) {
            event.preventDefault();

            if (selectedLibrary === null) {
                return;
            }

            const library = readLibraryForm();

            if (library === null) {
                return;
            }

            try {
                const result = await request(
                    API + "/" + selectedLibrary.id, "PUT", library
                );

                finishAndReturn(result.message, saveButton);
            } catch (error) {
                showMessage(error.message, false);
            }
        });
    }


    /* ---------- Books inside a Mini Library ---------- */

    async function displayLibraryBooks() {
        const libraryId = urlParameters.get("id");
        const libraryName = document.querySelector("#library-name");
        const libraryDescription =
            document.querySelector("#library-description");
        const booksContainer = document.querySelector("#books-container");
        const addBookLink = document.querySelector("#add-book-link");
        let library;

        try {
            if (libraryId === null) {
                throw new Error("This Mini Library could not be found.");
            }

            library = (await request(
                API + "/" + encodeURIComponent(libraryId)
            )).library;
        } catch (error) {
            libraryName.textContent = "Mini Library Not Found";
            libraryDescription.textContent = "";
            booksContainer.replaceChildren(
                createElement("p", "", error.message)
            );
            addBookLink.style.display = "none";
            return;
        }

        libraryName.textContent = library.name;
        libraryDescription.textContent = library.description ||
            "Here are the books in your collection!";
        addBookLink.href = "add-book.html?libraryId=" + library.id;

        booksContainer.replaceChildren();

        if (library.books.length === 0) {
            booksContainer.append(
                createElement("p", "", "No books added yet.")
            );
            return;
        }

        for (const book of library.books) {
            const bookCard = createElement("div", "book-card");
            const bookInfo = createElement("div");
            const bookActions = createElement("div", "book-actions");
            const readingStatus = book.readingStatus === "read"
                ? "read"
                : "to_be_read";
            const statusButton = createElement(
                "button",
                "",
                readingStatus === "read"
                    ? "Mark as to-be-read"
                    : "Mark as read"
            );
            const removeButton = createElement("button", "", "Remove");

            statusButton.type = "button";
            removeButton.type = "button";

            statusButton.addEventListener("click", async function () {
                statusButton.disabled = true;

                try {
                    await request(
                        API + "/" + library.id + "/books/" + book.id +
                            "/status",
                        "PUT",
                        {
                            readingStatus: readingStatus === "read"
                                ? "to_be_read"
                                : "read"
                        }
                    );
                    await displayLibraryBooks();
                } catch (error) {
                    alert(error.message);
                    statusButton.disabled = false;
                }
            });

            removeButton.addEventListener("click", async function () {
                const confirmDelete = confirm(
                    `Remove "${book.title}" from this Mini Library?`
                );

                if (!confirmDelete) {
                    return;
                }

                try {
                    await request(
                        API + "/" + library.id + "/books/" + book.id,
                        "DELETE"
                    );
                    await displayLibraryBooks();
                } catch (error) {
                    alert(error.message);
                }
            });

            bookInfo.append(
                createElement("h3", "", book.title),
                createElement("p", "", "By " + book.author),
                createElement(
                    "p",
                    "reading-status",
                    "Status: " +
                        (readingStatus === "read" ? "Read" : "To be read")
                )
            );
            bookActions.append(statusButton, removeButton);
            bookCard.append(bookInfo, bookActions);
            booksContainer.append(bookCard);
        }
    }


    /* ---------- Add catalog books to a Mini Library ---------- */

    async function setUpAddBook(results) {
        const libraryId = urlParameters.get("libraryId");
        const searchInput = document.querySelector("#book-search");
        const backLink = document.querySelector(".back-link");
        let library;
        let catalog;

        try {
            if (libraryId === null) {
                throw new Error(
                    "Open one of your Mini Libraries first, then choose " +
                    "Add a Book."
                );
            }

            library = (await request(
                API + "/" + encodeURIComponent(libraryId)
            )).library;
            catalog = await request("/api/items");
        } catch (error) {
            results.replaceChildren(createElement("p", "", error.message));
            searchInput.disabled = true;
            return;
        }

        backLink.href = "library-view.html?id=" + library.id;
        document.querySelector("#add-book-heading").textContent =
            `Add Books to "${library.name}"`;

        function renderResults() {
            const query = searchInput.value.trim().toLowerCase();
            const matches = catalog.filter(function (book) {
                return (book.title + " " + book.author)
                    .toLowerCase()
                    .includes(query);
            });

            results.replaceChildren();

            if (matches.length === 0) {
                results.append(
                    createElement("p", "", "No matching books found.")
                );
                return;
            }

            for (const book of matches) {
                const row = createElement("div", "book-result");
                const info = createElement("div");
                const alreadyAdded = library.books.some(function (added) {
                    return added.id === book.id;
                });
                const addButton = createElement(
                    "button", "", alreadyAdded ? "Added" : "Add"
                );

                addButton.type = "button";
                addButton.disabled = alreadyAdded;

                addButton.addEventListener("click", async function () {
                    addButton.disabled = true;

                    try {
                        library = (await request(
                            API + "/" + library.id + "/books",
                            "POST",
                            { bookId: book.id }
                        )).library;
                        renderResults();
                    } catch (error) {
                        alert(error.message);
                        addButton.disabled = false;
                    }
                });

                info.append(
                    createElement("h3", "", book.title),
                    createElement("p", "", "By " + book.author)
                );
                row.append(info, addButton);
                results.append(row);
            }
        }

        searchInput.addEventListener("input", renderResults);
        renderResults();
    }


    /* ---------- Run the part that matches the current page ---------- */

    const createForm = document.querySelector("#create-library-form");
    const editForm = document.querySelector("#edit-library-form");
    const bookResults = document.querySelector("#book-results");

    if (document.querySelector("#libraries-container")) {
        displayLibraries();
    }

    if (createForm) {
        setUpCreateForm(createForm);
    }

    if (editForm) {
        setUpEditForm(editForm);
    }

    if (document.querySelector("#books-container")) {
        displayLibraryBooks();
    }

    if (bookResults) {
        setUpAddBook(bookResults);
    }

})();