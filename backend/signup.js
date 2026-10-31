import express from "express";
import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { createAccount } from "../db/database.js";

const router = express.Router();
const scryptAsync = promisify(scrypt);

router.post("/", async (req, res, next) => {
    try {
        const {
            name,
            username,
            email,
            password,
            "confirm-password": confirmPassword
        } = req.body;

        if (!name?.trim() || !username?.trim() ||
            !email?.trim() || !password || !confirmPassword) {
            return res.status(400).send("Please complete all fields.");
        }

        if (password !== confirmPassword) {
            return res.status(400).send("Passwords do not match.");
        }

        if (password.length < 8) {
            return res.status(400).send(
                "Password must be at least 8 characters."
            );
        }

        const nameParts = name.trim().split(/\s+/);

        if (nameParts.length < 2) {
            return res.status(400).send(
                "Please enter your first and last name."
            );
        }

        const firstName = nameParts.shift();
        const lastName = nameParts.join(" ");

        // Store a salted password hash, never the plain password.
        const salt = randomBytes(16).toString("hex");
        const derivedKey = await scryptAsync(password, salt, 64);
        const passwordHash = `${salt}:${derivedKey.toString("hex")}`;

        const { accountId, accountRole } = await createAccount(
            firstName,
            lastName,
            email.trim().toLowerCase(),
            username.trim(),
            passwordHash
        );

        return res.status(201).send(
            `${accountRole === "librarian" ? "Librarian" : "Patron"} ` +
            `account created successfully! Redirecting you to the login page...`
        );
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).send(
                "That email or username is already registered."
            );
        }

        next(error);
    }
});

export default router;