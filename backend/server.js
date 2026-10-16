const express = require("express");

import {getBooks, getBook, addBook} from './db/database.js';

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

// Temporary catalog for the Sprint 0 prototype
const catalog = [];

// Home route
app.get("/", (req, res) => {
    res.send("Libbit backend is running!");
});

// Librarian adds a new catalog record
app.post("/api/items", (req, res) => {
    const {
        title,
        mediaType,
        genre,
        series,
        copyCount,
        author,
        publicationDate,
        rentalStatus
    } = req.body;

    // Check for missing required fields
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

    if (missingFields.length > 0) {
        return res.status(400).json({
            success: false,
            message: `Missing required field(s): ${missingFields.join(", ")}`
        });
    }

    // Validate copy count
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

    // Create the catalog record
    const newItem = {
        id: catalog.length + 1,
        title,
        mediaType,
        genre,
        series,
        copyCount,
        author,
        publicationDate,
        rentalStatus
    };

    catalog.push(newItem);

    return res.status(201).json({
        success: true,
        message: "Record added successfully.",
        item: newItem
    });
});

// View records added during this session
app.get("/api/items", (req, res) => {
    res.json(catalog);
});

app.listen(PORT, () => {
    console.log(`Libbit server is running on port ${PORT}`);
});