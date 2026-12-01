import express from "express";
import session from "express-session";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import addRecordRouter from "./add-record.js";
import signupRouter from "./signup.js";
import loginRouter from "./login.js";
import loansRouter from "./loans.js";
import miniLibraryRouter from "./mini-library-api.js";

const app = express();

// Security headers (fixes OWASP ZAP alerts)
app.disable("x-powered-by");
app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader(
        "Content-Security-Policy",
        "default-src 'self'; frame-ancestors 'none'; form-action 'self'; " +
        "base-uri 'self'; object-src 'none'"
    );
    next();
});

const PORT = Number(process.env.PORT || 3000);
const sessionSecret = process.env.SESSION_SECRET ||
    randomBytes(32).toString("hex");
const secureSessionCookie = process.env.SESSION_COOKIE_SECURE === "true" ||
    (process.env.SESSION_COOKIE_SECURE !== "false" &&
        process.env.NODE_ENV === "production");
const backendDirectory = fileURLToPath(new URL("./", import.meta.url));
const publicDirectory = fileURLToPath(new URL("./public/", import.meta.url));
const frontendDirectory = fileURLToPath(new URL("../frontend/", import.meta.url));

if (process.env.NODE_ENV === "production" && !process.env.SESSION_SECRET) {
    throw new Error("SESSION_SECRET must be set in production.");
}

function catalogRedirect(req, res, next) {
    const isLibrarian = req.session.account?.role === "librarian";
    const expectedPage = isLibrarian
        ? "Librarian_index.html"
        : "Patron_index.html";
    const requestedPage = req.path.endsWith("/Librarian_index.html")
        ? "Librarian_index.html"
        : "Patron_index.html";

    if (requestedPage === expectedPage) {
        next();
        return;
    }

    const queryIndex = req.originalUrl.indexOf("?");
    const query = queryIndex === -1
        ? ""
        : req.originalUrl.slice(queryIndex);
    res.redirect(302, `/catalog/${expectedPage}${query}`);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
    name: "libbit.sid",
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: secureSessionCookie
    }
}));
app.get("/backend/auth.js", (req, res, next) => {
    res.sendFile(path.join(backendDirectory, "auth.js"), next);
});
app.get("/backend/search.js", (req, res, next) => {
    res.sendFile(path.join(backendDirectory, "search.js"), next);
});
app.get("/backend/edit-record.js", (req, res, next) => {
    res.sendFile(path.join(backendDirectory, "edit-record.js"), next);
});
app.get("/backend/dashboard.js", (req, res, next) => {
    res.sendFile(path.join(backendDirectory, "dashboard.js"), next);
});

app.get("/catalog", (req, res) => {
    const catalogPage = req.session.account?.role === "librarian"
        ? "Librarian_index.html"
        : "Patron_index.html";
    const queryIndex = req.originalUrl.indexOf("?");
    const query = queryIndex === -1
        ? ""
        : req.originalUrl.slice(queryIndex);

    res.redirect(302, `/catalog/${catalogPage}${query}`);
});
app.get(
    ["/catalog/Patron_index.html", "/catalog/Librarian_index.html"],
    catalogRedirect
);
app.use(express.static(frontendDirectory));
app.use(express.static(publicDirectory));

app.get("/", (req, res) => {
    res.sendFile(path.join(frontendDirectory, "index.html"));
});

app.use("/api/items", addRecordRouter);
app.use("/api/signup", signupRouter);
app.use("/api/login", loginRouter);
app.use("/api/loans", loansRouter);
app.use("/api/mini-libraries", miniLibraryRouter);
app.use("/api/mini-library", miniLibraryRouter);

// Custom 404 so Express's default page doesn't override our CSP
app.use((req, res) => {
    res.status(404).send("Not found");
});

app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({
        success: false,
        message: "An error occurred while accessing the catalog."
    });
});

app.listen(PORT, () => {
    console.log(`Libbit server is running on port ${PORT}`);
});