import express from "express";
import { addBook, getBooks, checkExistingImg } from "../db/database.js";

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
        copyCount: book.copy_num,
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
        copyCount,
        author,
        publicationDate,
        rentalStatus,
        description,
        imageName
    } = req.body;

    const missingFields = [];

    if (!title) missingFields.push("title");
    if (!mediaType) missingFields.push("media type");
    if (!genre) missingFields.push("genre");
    if (!series) missingFields.push("series");
    if (copyCount === undefined || copyCount === "") {
        missingFields.push("copy count");
    }
    if (!author) missingFields.push("author");
    if (!publicationDate) missingFields.push("publication date");
    if (!rentalStatus) missingFields.push("rental status");
    if (!description) missingFields.push("description");
    if (!imageName) missingFields.push("image name");

    if (missingFields.length > 0) {
        return res.status(400).json({
            success: false,
            message: `Missing required field(s): ${missingFields.join(", ")}`
        });
    }

    if (!["Available", "Checked Out"].includes(rentalStatus)) {
        return res.status(400).json({
            success: false,
            message: "Rental status must be Available or Checked Out."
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
        typeof copyCount !== "number" ||
        !Number.isInteger(copyCount) ||
        copyCount < 0
    ) {
        return res.status(400).json({
            success: false,
            message: "Copy count must be a non-negative whole number."
        });
    }

    const book = await addBook(
        title,
        author,
        genre,
        mediaType,
        copyCount,
        publicationDate,
        rentalStatus === "Checked Out",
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

router.get("/", async (req, res) => {
    const books = await getBooks();
    res.json(books.map(toItem));
});

export default router;
