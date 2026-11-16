/* Home page: show the logged-in patron's mini-libraries on the shelf. */

(function () {

    const shelves = document.getElementById("home-mini-libraries");

    if (!shelves) {
        return;
    }

    function note(text, linkText, linkHref) {
        const paragraph = document.createElement("p");
        paragraph.className = "mini-library-note";
        paragraph.textContent = text + " ";

        if (linkText) {
            const link = document.createElement("a");
            link.href = linkHref;
            link.textContent = linkText;
            paragraph.append(link);
        }

        return paragraph;
    }

    function shelf(library) {
        const section = document.createElement("div");
        section.className = "home-mini-library";

        const name = document.createElement("a");
        name.className = "mini-library-name";
        name.href = "mini-library/library-view.html?id=" + library.id;
        name.textContent = library.name;

        const books = document.createElement("div");
        books.className = "mini-books";

        for (const book of library.books) {
            const cover = document.createElement("div");
            cover.className = "mini-book";
            cover.title = book.title;

            if (book.imageName) {
                const image = document.createElement("img");
                image.src = "Photos/" + encodeURIComponent(book.imageName);
                image.alt = "Cover of " + book.title;
                image.addEventListener("load", function () {
                    cover.classList.add("has-cover");
                });
                image.addEventListener("error", function () {
                    image.remove();
                });
                cover.append(image);
            }

            books.append(cover);
        }

        const board = document.createElement("div");
        board.className = "shelf";

        section.append(name);

        if (library.description) {
            const description = document.createElement("p");
            description.className = "mini-library-note";
            description.textContent = library.description;
            section.append(description);
        }

        if (library.books.length === 0) {
            section.append(note("No books on this shelf yet."));
        }

        section.append(books, board);
        return section;
    }

    async function loadMiniLibraries() {
        const response = await fetch("/api/mini-libraries");

        // Not logged in as a patron: keep the empty shelf and invite them.
        if (response.status === 401 || response.status === 403) {
            shelves.before(note(
                "Log in as a patron to see your mini-libraries here.",
                "Log in",
                "login/index.html"
            ));
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        if (result.libraries.length === 0) {
            shelves.before(note(
                "You have not created a mini-library yet.",
                "Create one",
                "mini-library/create-library.html"
            ));
            return;
        }

        shelves.replaceChildren(...result.libraries.map(shelf));
    }

    loadMiniLibraries().catch(function (error) {
        console.error(error);
    });

})();