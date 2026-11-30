import express from "express";

import {
    addBookToMiniLibrary,
    createMiniLibrary,
    deleteMiniLibrary,
    getMiniLibraries,
    getMiniLibrary,
    removeBookFromMiniLibrary,
    updateMiniLibrary,
    updateMiniLibraryBookStatus
} from "../db/database.js";

const router = express.Router();
const MAX_NAME_LENGTH = 100;
const MAX_DESCRIPTION_LENGTH = 500;
const READING_STATUSES = new Set(["to_be_read", "read"]);

// Mini-libraries belong to a logged-in patron.
router.use((req, res, next) => {
    if (!req.session.account) {
        return res.status(401).json({
            success: false,
            message: "Please log in as a patron to use mini-libraries."
        });
    }

    if (req.session.account.role !== "patron") {
        return res.status(403).json({
            success: false,
            message: "Only patrons can have mini-libraries."
        });
    }

    next();
});

// Read a positive whole-number ID, or answer 400 and return null.
function readId(value, label, res) {
    const id = Number(value);

    if (!Number.isSafeInteger(id) || id < 1) {
        res.status(400).json({
            success: false,
            message: `A valid ${label} ID is required.`
        });
        return null;
    }

    return id;
}

// Verify the name and description. Returns the cleaned values, or
// answers 400 and returns null.
function readLibraryInput(req, res) {
    const body = req.body || {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const description = typeof body.description === "string"
        ? body.description.trim()
        : "";
    let message = "";

    if (!name) {
        message = "Missing required field(s): name.";
    } else if (name.length > MAX_NAME_LENGTH) {
        message = `Name must be ${MAX_NAME_LENGTH} characters or fewer.`;
    } else if (description.length > MAX_DESCRIPTION_LENGTH) {
        message = "Description must be " +
            `${MAX_DESCRIPTION_LENGTH} characters or fewer.`;
    }

    if (message) {
        res.status(400).json({ success: false, message });
        return null;
    }

    return { name, description };
}

// Send expected errors back to the browser.
function respondToError(error, res, next) {
    if (error.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
            success: false,
            message: "You already have a mini-library with that name."
        });
    }

    if (error.status) {
        return res.status(error.status).json({
            success: false,
            message: error.message
        });
    }

    next(error);
}

function notFound(res) {
    return res.status(404).json({
        success: false,
        message: "Mini-Library could not be found."
    });
}

// List the logged-in patron's mini-libraries.
router.get("/", async (req, res, next) => {
    try {
        const libraries = await getMiniLibraries(req.session.account.id);
        res.json({ success: true, libraries });
    } catch (error) {
        next(error);
    }
});

// Create a mini-library.
router.post("/", async (req, res, next) => {
    const input = readLibraryInput(req, res);
    if (input === null) return;

    try {
        const library = await createMiniLibrary(
            req.session.account.id,
            input.name,
            input.description
        );

        res.status(201).json({
            success: true,
            message: "Mini-Library created successfully. Show off your tastes!",
            library
        });
    } catch (error) {
        respondToError(error, res, next);
    }
});

// Get one mini-library and its books.
router.get("/:id", async (req, res, next) => {
    const libraryId = readId(req.params.id, "mini-library", res);
    if (libraryId === null) return;

    try {
        const library = await getMiniLibrary(
            req.session.account.id,
            libraryId
        );
        if (!library) return notFound(res);

        res.json({ success: true, library });
    } catch (error) {
        next(error);
    }
});

// Edit a mini-library's name and description.
router.put("/:id", async (req, res, next) => {
    const libraryId = readId(req.params.id, "mini-library", res);
    if (libraryId === null) return;

    const input = readLibraryInput(req, res);
    if (input === null) return;

    try {
        const library = await updateMiniLibrary(
            req.session.account.id,
            libraryId,
            input.name,
            input.description
        );
        if (!library) return notFound(res);

        res.json({
            success: true,
            message: "Mini-Library updated successfully.",
            library
        });
    } catch (error) {
        respondToError(error, res, next);
    }
});

// Delete a mini-library.
router.delete("/:id", async (req, res, next) => {
    const libraryId = readId(req.params.id, "mini-library", res);
    if (libraryId === null) return;

    try {
        const deleted = await deleteMiniLibrary(
            req.session.account.id,
            libraryId
        );
        if (!deleted) return notFound(res);

        res.json({
            success: true,
            message: "Mini-Library deleted successfully."
        });
    } catch (error) {
        next(error);
    }
});

// Add a catalog book to a mini-library.
router.post("/:id/books", async (req, res, next) => {
    const libraryId = readId(req.params.id, "mini-library", res);
    if (libraryId === null) return;

    const bookId = readId(req.body?.bookId, "book", res);
    if (bookId === null) return;

    try {
        const library = await addBookToMiniLibrary(
            req.session.account.id,
            libraryId,
            bookId
        );

        res.status(201).json({
            success: true,
            message: "Book added to your mini-library.",
            library
        });
    } catch (error) {
        respondToError(error, res, next);
    }
});

// Remove a book from a mini-library.
router.delete("/:id/books/:bookId", async (req, res, next) => {
    const libraryId = readId(req.params.id, "mini-library", res);
    if (libraryId === null) return;

    const bookId = readId(req.params.bookId, "book", res);
    if (bookId === null) return;

    try {
        const removed = await removeBookFromMiniLibrary(
            req.session.account.id,
            libraryId,
            bookId
        );
        if (!removed) {
            return res.status(404).json({
                success: false,
                message: "That book is not in this mini-library."
            });
        }

        res.json({
            success: true,
            message: "Book removed from your mini-library."
        });
    } catch (error) {
        respondToError(error, res, next);
    }
});

// Update a book's reading status in a patron's mini-library.
router.put("/:id/books/:bookId/status", async (req, res, next) => {
    const libraryId = readId(req.params.id, "mini-library", res);
    if (libraryId === null) return;

    const bookId = readId(req.params.bookId, "book", res);
    if (bookId === null) return;

    const readingStatus = req.body?.readingStatus;
    if (!READING_STATUSES.has(readingStatus)) {
        return res.status(400).json({
            success: false,
            message: "Reading status must be 'read' or 'to_be_read'."
        });
    }

    try {
        const updatedStatus = await updateMiniLibraryBookStatus(
            req.session.account.id,
            libraryId,
            bookId,
            readingStatus
        );
        if (updatedStatus === null) {
            return res.status(404).json({
                success: false,
                message: "That book is not in this mini-library."
            });
        }

        res.json({
            success: true,
            message: "Reading status updated.",
            readingStatus: updatedStatus
        });
    } catch (error) {
        respondToError(error, res, next);
    }
});

export default router;