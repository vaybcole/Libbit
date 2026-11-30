import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import express from "express";
import session from "express-session";
import miniLibraryRouter from "../backend/mini-library-api.js";

const app = express();
app.use(express.json());
app.use(session({
    secret: "test-session-secret",
    resave: false,
    saveUninitialized: false
}));
app.get("/test-session/:role", (req, res) => {
    req.session.account = { id: 1, role: req.params.role };
    res.sendStatus(204);
});
app.use("/api/mini-libraries", miniLibraryRouter);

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

async function getSessionCookie(role) {
    const response = await fetch(`${baseUrl}/test-session/${role}`);
    const cookie = response.headers.get("set-cookie");
    assert.ok(cookie);
    return cookie.split(";")[0];
}

test("mini-library routes reject unauthenticated requests", async () => {
    const response = await fetch(`${baseUrl}/api/mini-libraries/1`);

    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), {
        success: false,
        message: "Please log in as a patron to use mini-libraries."
    });
});

test("mini-library routes are only available to patrons", async () => {
    const cookie = await getSessionCookie("librarian");
    const response = await fetch(`${baseUrl}/api/mini-libraries/1`, {
        headers: { Cookie: cookie }
    });

    assert.equal(response.status, 403);
    assert.deepEqual(await response.json(), {
        success: false,
        message: "Only patrons can have mini-libraries."
    });
});

test("reading-status updates reject unsupported statuses", async () => {
    const cookie = await getSessionCookie("patron");
    const response = await fetch(
        `${baseUrl}/api/mini-libraries/1/books/2/status`,
        {
            method: "PUT",
            headers: {
                Cookie: cookie,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ readingStatus: "in_progress" })
        }
    );

    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), {
        success: false,
        message: "Reading status must be 'read' or 'to_be_read'."
    });
});
