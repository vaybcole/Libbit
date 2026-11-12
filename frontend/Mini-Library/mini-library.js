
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

        libraryCard.innerHTML = `
            <h3>${library.name}</h3>

            <p>${library.books.length} books</p>

            <a href="library-view.html?id=${i}" class="record-button">
                Open Library
            </a>

            <a href="edit-library.html?id=${i}" class="record-button">
                Edit
            </a>

            <button onclick="deleteLibrary(${i})">
                Delete
            </button>
        `;

        container.appendChild(libraryCard);
    }
}



/* Delete a Mini Library */
function deleteLibrary(index) {
    let libraries = getLibraries();

    let confirmDelete = confirm("Are you sure you want to delete this Mini Library?");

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
        let libraryName = document.getElementById("library-name").value;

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



/* Display libraries when the page loads */
if (document.getElementById("libraries-container")) {
    displayLibraries();
}
