import express from "express";
import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getPatronByEmail } from "../db/database.js";

const router = express.Router();
const scryptAsync = promisify(scrypt);

router.get("/session", (req, res) => {
    const user = req.session.user;

    res.json({
        authenticated: Boolean(user),
        user: user || null
    });
});

router.post("/", async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).send(
                "Please enter your email and password."
            );
        }

        const patron = await getPatronByEmail(email.trim());

        if (!patron) {
            return res.status(401).send(
                "Invalid email or password."
            );
        }

        // Signup stores passwords as salt:hash.
        const [salt, storedHash] =
            patron.password_hash.split(":");

        if (!salt || !storedHash) {
            return res.status(401).send(
                "Invalid email or password."
            );
        }

        const calculatedHash = await scryptAsync(
            password,
            salt,
            64
        );

        const savedHash = Buffer.from(storedHash, "hex");

        if (
            savedHash.length !== calculatedHash.length ||
            !timingSafeEqual(savedHash, calculatedHash)
        ) {
            return res.status(401).send(
                "Invalid email or password."
            );
        }

        await new Promise((resolve, reject) => {
            req.session.regenerate((error) => {
                if (error) {
                    reject(error);
                    return;
                }

                resolve();
            });
        });

        req.session.user = {
            id: patron.patron_id,
            firstName: patron.first_name,
            username: patron.username
        };

        await new Promise((resolve, reject) => {
            req.session.save((error) => {
                if (error) {
                    reject(error);
                    return;
                }

                resolve();
            });
        });

        return res.status(200).json({
            success: true,
            user: req.session.user
        });
    } catch (error) {
        next(error);
    }
});

router.post("/logout", (req, res, next) => {
    req.session.destroy((error) => {
        if (error) {
            next(error);
            return;
        }

        res.clearCookie("libbit.sid", { httpOnly: true, sameSite: "lax" });
        res.sendStatus(204);
    });
});

export default router;