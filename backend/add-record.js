import express from "express";
import {
    addBook,
    checkExistingImg,
    deleteBook,
    getBook,
    getBooks,
    getHomeTitles,
    updateBook
} from "../db/database.js";

const router = express.Router();

function toItem(book) {
    const publicationDate = formatPublicationDate(book.publication_date);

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

function formatPublicationDate(value) {
    return value instanceof Date
        ? [
            value.getUTCFullYear(),
            String(value.getUTCMonth() + 1).padStart(2, "0"),
            String(value.getUTCDate()).padStart(2, "0")
        ].join("-")
        : value?.toString().slice(0, 10) ?? "";
}

function toHomeTitle(book) {
    return {
        id: book.book_id,
        title: book.title,
        author: book.author,
        publicationDate: formatPublicationDate(book.publication_date),
        imageName: book.image_name,
        checkoutCount: book.checkout_count === undefined
            ? undefined
            : Number(book.checkout_count)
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

// Labels used in edit messages, in the order they appear on the form.
const EDIT_FIELDS = [
    ["title", "title"],
    ["mediaType", "media type"],
    ["genre", "genre"],
    ["series", "series"],
    ["copyNumber", "copy"],
    ["author", "author"],
    ["publicationDate", "publication date"],
    ["description", "description"],
    ["imageName", "image name"]
];
const REQUIRED_EDIT_FIELDS = [
    "title", "mediaType", "genre", "series", "copyNumber", "author",
    "publicationDate"
];

function clean(value) {
    if (value === undefined || value === null) return "";
    return String(value).trim();
}

function isRealDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) &&
        date.toISOString().slice(0, 10) === value;
}

router.put("/:id", requireLibrarian, async (req, res, next) => {
    const recordId = getRecordId(req, res);
    if (recordId === null) return;

    const body = req.body || {};
    const record = {};
    for (const [field] of EDIT_FIELDS) {
        record[field] = clean(body[field]);
    }

    // Scenario 2: say exactly which required fields are blank.
    const missingFields = EDIT_FIELDS
        .filter(([field]) =>
            REQUIRED_EDIT_FIELDS.includes(field) && record[field] === "")
        .map(([, label]) => label);

    if (missingFields.length > 0) {
        return res.status(400).json({
            success: false,
            message: `Missing required field(s): ${missingFields.join(", ")}.`
        });
    }

    // Scenario 3: the copy count must be a non-negative whole number.
    if (!/^\d+$/.test(record.copyNumber) ||
        !Number.isSafeInteger(Number(record.copyNumber))) {
        return res.status(400).json({
            success: false,
            message: "Copy count must be a non-negative whole number. " +
                `"${record.copyNumber}" is not valid - enter digits only ` +
                "(for example 0, 1, or 12) and correct the entry before " +
                "saving again."
        });
    }
    record.copyNumber = Number(record.copyNumber);

    if (!isRealDate(record.publicationDate)) {
        return res.status(400).json({
            success: false,
            message: "Publication date must be a real date in the format " +
                "YYYY-MM-DD. Correct the entry before saving again."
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

        const before = toItem(existingBook);
        const changes = EDIT_FIELDS
            .filter(([field]) =>
                String(before[field] ?? "") !== String(record[field]))
            .map(([, label]) => label);

        const book = await updateBook(
            recordId,
            record.title,
            record.author,
            record.genre,
            record.mediaType,
            record.copyNumber,
            record.publicationDate,
            record.series,
            record.description,
            record.imageName
        );

        return res.json({
            success: true,
            message: changes.length > 0
                ? `Record updated successfully. "${book.title}" - ` +
                  `updated: ${changes.join(", ")}.`
                : `Record saved. No changes were made to "${book.title}".`,
            changes,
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
        // The item is checked out to a patron, so it was not deleted.
        if (error.status) {
            return res.status(error.status).json({
                success: false,
                message: error.message
            });
        }

        next(error);
    }
});

router.get("/home-titles", async (req, res, next) => {
    try {
        const titles = await getHomeTitles();
        return res.json({
            success: true,
            popular: titles.popular.map(toHomeTitle),
            newest: titles.newest.map(toHomeTitle)
        });
    } catch (error) {
        next(error);
    }
});

router.get("/", async (req, res) => {
    const books = await getBooks();
    res.json(books.map(toItem));
});

export default router;
