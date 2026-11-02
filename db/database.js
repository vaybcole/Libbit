import mysql from 'mysql2';

import dotenv from 'dotenv';
dotenv.config();

const pool = mysql.createPool({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE,
    timezone: "Z"
}).promise();

async function fetchPatronCheckouts(queryable, accountId) {
    const [rows] = await queryable.query(`
        SELECT c.checkout_id,
               c.book_id,
               b.title,
               b.copy_num,
               c.checked_out_at,
               c.due_date,
               GREATEST(DATEDIFF(UTC_DATE(), c.due_date), 0) AS overdue_days,
               GREATEST(DATEDIFF(UTC_DATE(), c.due_date), 0)
                   * ${OVERDUE_FEE_PER_DAY} AS overdue_fee
        FROM item_checkout AS c
        JOIN book AS b ON b.book_id = c.book_id
        WHERE c.account_id = ?
          AND c.returned_at IS NULL
        ORDER BY c.due_date, b.title
    `, [accountId]);

    return rows;
}

export async function getBooks() {
    const [rows] = await pool.query(`
        SELECT book.*,
               EXISTS (
                   SELECT 1
                   FROM item_checkout
                   WHERE item_checkout.book_id = book.book_id
                     AND item_checkout.returned_at IS NULL
               ) AS is_rented
        FROM book
    `);
    return rows;
}

export async function getBook(id) {
    const [rows] = await pool.query(`
        SELECT book.*,
               EXISTS (
                   SELECT 1
                   FROM item_checkout
                   WHERE item_checkout.book_id = book.book_id
                     AND item_checkout.returned_at IS NULL
               ) AS is_rented
        FROM book
        WHERE book.book_id = ?
    `, [id]);
    return rows[0];
}

export async function addBook(title, author, genre, media_type, copy_num, publication_date, series, description, image_name) {
    const [result] = await pool.query(`
        INSERT INTO book (title, author, genre, media_type, copy_num, publication_date, series, description, image_name)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [title, author, genre, media_type, copy_num, publication_date, series, description, image_name])
    const id = result.insertId;
    return getBook(id);
}

export async function checkInBook(bookId) {
    const [result] = await pool.query(`
        UPDATE item_checkout
        SET returned_at = UTC_TIMESTAMP()
        WHERE book_id = ?
          AND returned_at IS NULL
    `, [bookId]);

    return result.affectedRows === 1;
}

//use for patron checkouts once we implement an account page or dropdown from account frog pfp
//where the logout button currently is that can let the patron see how many items they have checked 
//out and item details
export async function getPatronCheckouts(accountId) {
    if (!Number.isSafeInteger(accountId) || accountId < 1) {
        throw new TypeError("Patron account ID must be a positive integer.");
    }

    return fetchPatronCheckouts(pool, accountId);
}

export async function checkExistingImg(imageName) {
    const [rows] = await pool.query(`
        SELECT *
        FROM book
        WHERE image_name = ?`,
        [imageName]);
    if (rows.length > 0) {
        return true;
    }
    return false;
    }

export async function createAccount(
    firstName,
    lastName,
    email,
    username,
    passwordHash
) {
    const [librarianRows] = await pool.query(
        `SELECT 1
         FROM librarian
         WHERE LOWER(TRIM(email)) = ?
         LIMIT 1`,
        [email]
    );
    const accountRole = librarianRows.length > 0
        ? "librarian"
        : "patron";

    const [result] = await pool.query(
        `INSERT INTO account
            (first_name, last_name, email, username, password_hash, account_role)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [firstName, lastName, email, username, passwordHash, accountRole]
    );

    return { accountId: result.insertId, accountRole };
}

export async function getAccountForLogin(email) {
    const [rows] = await pool.query(
        `SELECT account_id, email, username, password_hash, account_role,
                first_name
         FROM account
         WHERE email = ?`,
        [email]
    );

    return rows[0];
}

export async function createSession(sessionTokenHash, accountId, expiresAt) {
    await pool.query("DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP()");
    await pool.query(
        `INSERT INTO sessions (session_token_hash, account_id, expires_at)
         VALUES (?, ?, ?)`,
        [sessionTokenHash, accountId, expiresAt]
    );
}

export async function getAccountForSession(sessionTokenHash) {
    const [rows] = await pool.query(
        `SELECT a.account_id, a.email, a.username, a.account_role,
                a.first_name
         FROM sessions s
         JOIN account a ON a.account_id = s.account_id
         WHERE s.session_token_hash = ? AND s.expires_at > UTC_TIMESTAMP()`,
        [sessionTokenHash]
    );

    return rows[0];
}

export async function deleteSession(sessionTokenHash) {
    await pool.query(
        "DELETE FROM sessions WHERE session_token_hash = ?",
        [sessionTokenHash]
    );
}

export async function closeDatabase() {
    await pool.end();
}