import express from "express";
import {
    addBook,
    checkExistingImg,
    deleteBook,
    getBook,
    getBooks,
    updateBook
} from "../db/database.js";

const router = express.Router();

function toItem(book) {
    const publicationDate = book.publication_date instanceof Date
        ? [
            book.publication_date.getFullYear(),
            String(book.publication_date.getMonth() + 1).padStart(2, "0"),
            String(book.publication_date.getDate()).padStart(2, "0")
        ].join("-")
        : book.publication_date?.toString().slice(0, 10) ?? "";

    return {
        id: book.book_id,
        title: book.title,
        mediaType: book.media_type,
        genre: book.genre,
        series: book.series,
        copyNumber: book.copy_num,
        author: book.author,
        publicationDate,
        rentalStatus: book.is_rented ? "Checked Out" : "Available",
        description: book.description,
        imageName: book.image_name
    };
}

router.post("/", async (req, res) => {
    const {
        title,
        mediaType,
        genre,
        series,
        copyNumber,
        author,
        publicationDate,
        description = "",
        imageName = ""
    } = req.body || {};

    const missingFields = [];

    if (!title) missingFields.push("title");
    if (!mediaType) missingFields.push("media type");
    if (!genre) missingFields.push("genre");
    if (!series) missingFields.push("series");
    if (copyNumber === undefined || copyNumber === "") {
        missingFields.push("copy number");
    }
    if (!author) missingFields.push("author");
    if (!publicationDate) missingFields.push("publication date");
    if (!description) missingFields.push("description");
    if (!imageName) missingFields.push("image name");

    if (missingFields.length > 0) {
        return res.status(400).json({
            success: false,
            message: `Missing required field(s): ${missingFields.join(", ")}`
        });
    }

    const existingImg = await checkExistingImg(imageName);

    if (existingImg) {
        return res.status(400).json({
            success: false,
            message: "Image name already exists. Please choose a different image name."
        });
    }

    if (
        typeof copyNumber !== "number" ||
        !Number.isInteger(copyNumber) ||
        copyNumber < 1
    ) {
        return res.status(400).json({
            success: false,
            message: "Copy number must be a positive whole number."
        });
    }

    const book = await addBook(
        title,
        author,
        genre,
        mediaType,
        copyNumber,
        publicationDate,
        series,
        description,
        imageName
    );

    return res.status(201).json({
        success: true,
        message: "Record added successfully.",
        item: toItem(book)
    });
});

function requireLibrarian(req, res, next) {
    if (req.session.account?.role !== "librarian") {
        return res.status(403).json({
            success: false,
            message: "Only librarians can edit or delete records."
        });
    }

    next();
}

function getRecordId(req, res) {
    const recordId = Number(req.params.id);
    if (!Number.isSafeInteger(recordId) || recordId < 1) {
        res.status(400).json({
            success: false,
            message: "A valid record ID is required."
        });
        return null;
    }

    return recordId;
}

router.put("/:id", requireLibrarian, async (req, res, next) => {
    const recordId = getRecordId(req, res);
    if (recordId === null) return;

    const {
        title,
        mediaType,
        genre,
        series,
        copyNumber,
        author,
        publicationDate,
        description = "",
        imageName = ""
    } = req.body || {};

    if (
        !title || !mediaType || !genre || !series || !author ||
        !publicationDate
    ) {
        return res.status(400).json({
            success: false,
            message: "Please complete all required record fields."
        });
    }

    if (
        typeof copyNumber !== "number" ||
        !Number.isInteger(copyNumber) ||
        copyNumber < 1
    ) {
        return res.status(400).json({
            success: false,
            message: "Copy number must be a positive whole number."
        });
    }

    try {
        const existingBook = await getBook(recordId);
        if (!existingBook) {
            return res.status(404).json({
                success: false,
                message: "The selected record could not be found."
            });
        }

        const book = await updateBook(
            recordId,
            title,
            author,
            genre,
            mediaType,
            copyNumber,
            publicationDate,
            series,
            description,
            imageName
        );

        return res.json({
            success: true,
            message: "Record updated successfully.",
            item: toItem(book)
        });
    } catch (error) {
        next(error);
    }
});

router.delete("/:id", requireLibrarian, async (req, res, next) => {
    const recordId = getRecordId(req, res);
    if (recordId === null) return;

    try {
        const deleted = await deleteBook(recordId);
        if (!deleted) {
            return res.status(404).json({
                success: false,
                message: "The selected record could not be found."
            });
        }

        return res.json({
            success: true,
            message: "Record deleted successfully."
        });
    } catch (error) {
        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            return res.status(409).json({
                success: false,
                message: "This record cannot be deleted because it has checkout history."
            });
        }

        next(error);
    }
});

router.get("/", async (req, res) => {
    const books = await getBooks();
    res.json(books.map(toItem));
});

export default router;
