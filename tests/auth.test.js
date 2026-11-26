import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import express from "express";
import session from "express-session";
import loginRouter from "../backend/login.js";
import signupRouter from "../backend/signup.js";

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
    secret: "test-session-secret",
    resave: false,
    saveUninitialized: false
}));
app.use("/api/login", loginRouter);
app.use("/api/signup", signupRouter);

let server;
let baseUrl;

before(async () => {
    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

test("login session starts unauthenticated", async () => {
    const response = await fetch(`${baseUrl}/api/login/session`);

    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), {
        authenticated: false,
        account: null
    });
});

test("login rejects missing credentials without querying the database", async () => {
    const response = await fetch(`${baseUrl}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ email: "", password: "" })
    });

    assert.equal(response.status, 400);
    assert.equal(await response.text(), "Please enter your email and password.");
});

test("login rejects an invalid account role", async () => {
    const response = await fetch(`${baseUrl}/api/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            email: "reader@example.com",
            password: "password",
            accountRole: "admin"
        })
    });

    assert.equal(response.status, 400);
    assert.equal(await response.text(), "Please choose a valid account type.");
});

test("signup rejects incomplete account details without querying the database", async () => {
    const response = await fetch(`${baseUrl}/api/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: "reader@example.com" })
    });

    assert.equal(response.status, 400);
    assert.equal(await response.text(), "Please complete all fields.");
});

test("signup rejects mismatched passwords", async () => {
    const response = await fetch(`${baseUrl}/api/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            name: "Reader Person",
            username: "reader",
            email: "reader@example.com",
            password: "correct-horse",
            "confirm-password": "different-password"
        })
    });

    assert.equal(response.status, 400);
    assert.equal(await response.text(), "Passwords do not match.");
});
