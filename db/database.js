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

export async function getBooks() {
    const [rows] = await pool.query('SELECT * FROM book');
    return rows;
}

export async function getBook(id) {
    const [rows] = await pool.query(`
        SELECT *
        FROM book
        WHERE book_id = ?
    `, [id]);
    return rows[0];
}

export async function addBook(title, author, genre, media_type, copy_num, publication_date, is_rented, series, description, image_name) {
    const [result] = await pool.query(`
        INSERT INTO book (title, author, genre, media_type, copy_num, publication_date, is_rented, series, description, image_name)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [title, author, genre, media_type, copy_num, publication_date, is_rented, series, description, image_name])
    const id = result.insertId;
    return getBook(id);
    ;
}

export async function getPatronByEmail(email) {
    const [rows] = await pool.query(
        "SELECT * FROM patron WHERE email = ?",
        [email]
    );

    return rows[0];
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

export async function createPatron(firstName, lastName, email, username, passwordHash) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [accountResult] = await connection.query(
            `INSERT INTO accounts (email, username, password_hash, account_type)
             VALUES (?, ?, ?, 'patron')`,
            [email, username, passwordHash]
        );
        await connection.query(
            `INSERT INTO patron (account_id, first_name, last_name)
             VALUES (?, ?, ?)`,
            [accountResult.insertId, firstName, lastName]
        );
        await connection.commit();
        return accountResult.insertId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function createLibrarian(firstName, lastName, email, username, passwordHash) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const [accountResult] = await connection.query(
            `INSERT INTO accounts (email, username, password_hash, account_type)
             VALUES (?, ?, ?, 'librarian')`,
            [email, username, passwordHash]
        );
        await connection.query(
            `INSERT INTO librarian (account_id, first_name, last_name)
             VALUES (?, ?, ?)`,
            [accountResult.insertId, firstName, lastName]
        );
        await connection.commit();
        return accountResult.insertId;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

export async function getAccountForLogin(email) {
    const [rows] = await pool.query(
        `SELECT a.account_id, a.email, a.username, a.password_hash,
                a.account_type, COALESCE(p.first_name, l.first_name) AS first_name
         FROM accounts a
         LEFT JOIN patron p ON p.account_id = a.account_id
         LEFT JOIN librarian l ON l.account_id = a.account_id
         WHERE a.email = ?`,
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
        `SELECT a.account_id, a.email, a.username, a.account_type,
                COALESCE(p.first_name, l.first_name) AS first_name
         FROM sessions s
         JOIN accounts a ON a.account_id = s.account_id
         LEFT JOIN patron p ON p.account_id = a.account_id
         LEFT JOIN librarian l ON l.account_id = a.account_id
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