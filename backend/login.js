import express from "express";
import { scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { getAccountForLogin } from "../db/database.js";

const router = express.Router();
const scryptAsync = promisify(scrypt);

router.get("/session", (req, res) => {
    const account = req.session.account;

    res.json({
        authenticated: Boolean(account),
        account: account || null
    });
});

router.post("/", async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const accountRole = req.body.accountRole || "patron";

        if (!email || !password) {
            return res.status(400).send(
                "Please enter your email and password."
            );
        }

        if (!["patron", "librarian"].includes(accountRole)) {
            return res.status(400).send(
                "Please choose a valid account type."
            );
        }

        const account = await getAccountForLogin(email.trim());

        if (!account || account.account_role !== accountRole) {
            return res.status(401).send(
                "Invalid email or password."
            );
        }

        // Signup stores passwords as salt:hash.
        const [salt, storedHash] =
            account.password_hash.split(":");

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

        req.session.account = {
            id: account.account_id,
            firstName: account.first_name,
            username: account.username,
            role: account.account_role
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
            account: req.session.account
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