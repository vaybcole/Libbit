import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import addRecordRouter from "./add-record.js";
import signupRouter from "./signup.js";
import loginRouter from "./login.js";

const app = express();
const PORT = Number(process.env.PORT || 3000);
const publicDirectory = fileURLToPath(new URL("./public/", import.meta.url));
const frontendDirectory = fileURLToPath(new URL("../frontend/", import.meta.url));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(frontendDirectory));
app.use(express.static(publicDirectory));

app.get("/", (req, res) => {
    res.sendFile(path.join(frontendDirectory, "index.html"));
});

app.use("/api/items", addRecordRouter);
app.use("/api/signup", signupRouter);
app.use("/api/login", loginRouter);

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