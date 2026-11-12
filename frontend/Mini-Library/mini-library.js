
/* Get saved Mini Libraries */
function getLibraries() {
    let libraries = localStorage.getItem("miniLibraries");

    if (libraries === null) {
        return [];
    }

    return JSON.parse(libraries);
}


/* Display all Mini Libraries */
function displayLibraries() {
    let libraries = getLibraries();

    let container = document.getElementById("libraries-container");

    container.innerHTML = "";

    if (libraries.length === 0) {
        container.innerHTML = "<p>No Mini Libraries created yet.</p>";
        return;
    }

    for (let i = 0; i < libraries.length; i++) {
        let library = libraries[i];

        let libraryCard = document.createElement("div");
        libraryCard.className = "library-card";

        let libraryName = document.createElement("h3");
        libraryName.textContent = library.name;

        let bookCount = document.createElement("p");
        bookCount.textContent = (library.books || []).length + " books";

        let openButton = document.createElement("a");
        openButton.href = "library-view.html?id=" + i;
        openButton.className = "record-button";
        openButton.textContent = "Open Library";

        let editButton = document.createElement("a");
        editButton.href = "edit-library.html?id=" + i;
        editButton.className = "record-button";
        editButton.textContent = "Edit";

        let deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function() {
            deleteLibrary(i);
        });

        libraryCard.appendChild(libraryName);
        libraryCard.appendChild(bookCount);
        libraryCard.appendChild(openButton);
        libraryCard.appendChild(editButton);
        libraryCard.appendChild(deleteButton);

        container.appendChild(libraryCard);
    }
}


/* Delete a Mini Library */
function deleteLibrary(index) {
    let libraries = getLibraries();

    let confirmDelete = confirm(
        "Are you sure you want to delete this Mini Library?"
    );

    if (confirmDelete) {
        libraries.splice(index, 1);

        localStorage.setItem("miniLibraries", JSON.stringify(libraries));

        displayLibraries();
    }
}


/* Create a new Mini Library */
let createForm = document.getElementById("create-library-form");

if (createForm) {
    createForm.addEventListener("submit", function(event) {

        // Stop the page from refreshing
        event.preventDefault();

        // Get the library name
        let libraryName = document.getElementById("library-name").value.trim();

        // Check that the name is not empty
        if (libraryName === "") {
            document.getElementById("library-message").textContent =
                "Please enter a library name.";
            return;
        }

        // Get the saved libraries
        let libraries = getLibraries();

        // Create the new library
        let newLibrary = {
            name: libraryName,
            books: []
        };

        // Add the new library to the list
        libraries.push(newLibrary);

        // Save the updated list
        localStorage.setItem("miniLibraries", JSON.stringify(libraries));

        // Return to the Mini Library homepage
        window.location.href = "index.html";
    });
}


/* Edit an existing Mini Library */
let editForm = document.getElementById("edit-library-form");

if (editForm) {

    // Get the selected library number from the URL
    let urlParameters = new URLSearchParams(window.location.search);
    let libraryId = urlParameters.get("id");
    let libraryIndex = Number(libraryId);

    let libraries = getLibraries();

    // Check if the selected library exists
    if (libraryId === null ||
        !Number.isInteger(libraryIndex) ||
        libraryIndex < 0 ||
        libraryIndex >= libraries.length) {

        document.getElementById("library-message").textContent =
            "Mini Library could not be found.";

        editForm.querySelector("button").disabled = true;

    } else {

        // Display the current library name
        document.getElementById("library-name").value =
            libraries[libraryIndex].name;

        // Save the updated library name
        editForm.addEventListener("submit", function(event) {

            event.preventDefault();

            let newName = document.getElementById("library-name").value.trim();

            if (newName === "") {
                document.getElementById("library-message").textContent =
                    "Please enter a library name.";
                return;
            }

            libraries[libraryIndex].name = newName;

            localStorage.setItem("miniLibraries", JSON.stringify(libraries));

            window.location.href = "index.html";
        });
    }
}


/* Display books inside a Mini Library */
function displayLibraryBooks() {

    let urlParameters = new URLSearchParams(window.location.search);
    let libraryId = urlParameters.get("id");
    let libraryIndex = Number(libraryId);

    let libraries = getLibraries();

    let libraryName = document.getElementById("library-name");
    let booksContainer = document.getElementById("books-container");
    let addBookLink = document.getElementById("add-book-link");

    // Check if the selected library exists
    if (libraryId === null ||
        !Number.isInteger(libraryIndex) ||
        libraryIndex < 0 ||
        libraryIndex >= libraries.length) {

        libraryName.textContent = "Mini Library Not Found";
        booksContainer.innerHTML =
            "<p>This Mini Library could not be found.</p>";

        addBookLink.style.display = "none";
        return;
    }

    // Get the selected library
    let library = libraries[libraryIndex];

    // Display the library name
    libraryName.textContent = library.name;

    // Set the Add Book link
    addBookLink.href = "add-book.html?libraryId=" + libraryIndex;

    // Clear the books container
    booksContainer.innerHTML = "";

    // Display a message if there are no books
    if (!library.books || library.books.length === 0) {
        booksContainer.innerHTML = "<p>No books added yet.</p>";
        return;
    }

    // Display each book
    for (let i = 0; i < library.books.length; i++) {

        let book = library.books[i];

        let bookCard = document.createElement("div");
        bookCard.className = "book-card";

        let bookInfo = document.createElement("div");

        let bookTitle = document.createElement("h3");
        bookTitle.textContent = book.title;

        let bookAuthor = document.createElement("p");
        bookAuthor.textContent = "By " + book.author;

        let bookActions = document.createElement("div");
        bookActions.className = "book-actions";

        let editButton = document.createElement("a");
        editButton.href = "edit-book.html?libraryId=" +
            libraryIndex + "&bookId=" + i;
        editButton.textContent = "Edit";

        let deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";

        deleteButton.addEventListener("click", function() {
            deleteBook(libraryIndex, i);
        });

        // Add the book information
        bookInfo.appendChild(bookTitle);
        bookInfo.appendChild(bookAuthor);

        // Add the buttons
        bookActions.appendChild(editButton);
        bookActions.appendChild(deleteButton);

        bookCard.appendChild(bookInfo);
        bookCard.appendChild(bookActions);

        booksContainer.appendChild(bookCard);
    }
}


/* Delete a book from a Mini Library */
function deleteBook(libraryIndex, bookIndex) {

    let confirmDelete = confirm(
        "Are you sure you want to delete this book?"
    );

    if (confirmDelete) {

        let libraries = getLibraries();

        libraries[libraryIndex].books.splice(bookIndex, 1);

        localStorage.setItem("miniLibraries", JSON.stringify(libraries));

        displayLibraryBooks();
    }
}


/* Display libraries when the homepage loads */
if (document.getElementById("libraries-container")) {
    displayLibraries();
}


/* Display books when the Library View page loads */
if (document.getElementById("books-container")) {
    displayLibraryBooks();
}
