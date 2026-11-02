import express from "express";

import {
    checkoutBook,
    checkInBook,
    getPatronCheckouts
} from "../db/database.js";

const router = express.Router();

// Require the user to be logged in as a patron.
router.use((req, res, next) => {
    if (!req.session.account) {
        return res.status(401).json({
            success: false,
            message: "Please log in as a patron."
        });
    }

    if (req.session.account.role !== "patron") {
        return res.status(403).json({
            success: false,
            message: "Only patrons can borrow books."
        });
    }

    next();
});

// Validate the book ID.
function validBookId(req, res, next) {
    const bookId = req.body?.bookId;

    if (!Number.isSafeInteger(bookId) || bookId < 1) {
        return res.status(400).json({
            success: false,
            message: "A valid book ID is required."
        });
    }

    req.bookId = bookId;
    next();
}

// Send expected errors back to the browser.
function respondToError(error, res, next) {
    if (error.status) {
        return res.status(error.status).json({
            success: false,
            message: error.message
        });
    }

    next(error);
}

// Get the logged-in patron's borrowed books.
router.get("/", async (req, res, next) => {
    try {
        const loans = await getPatronCheckouts(
            req.session.account.id
        );

        res.json({
            success: true,
            count: loans.length,
            loans
        });

    } catch (error) {
        next(error);
    }
});

// Check out a book.
router.post("/checkout", validBookId, async (req, res, next) => {
    try {
        const result = await checkoutBook(
            req.session.account.id,
            req.bookId
        );

        res.json(result);

    } catch (error) {
        respondToError(error, res, next);
    }
});

// Return a book.
router.post("/checkin", validBookId, async (req, res, next) => {
    try {
        const result = await checkInBook(
            req.session.account.id,
            req.bookId
        );

        res.json(result);

    } catch (error) {
        respondToError(error, res, next);
    }
});

export default router;