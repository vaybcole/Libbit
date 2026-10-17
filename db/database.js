import mysql from 'mysql2';

import dotenv from 'dotenv';
dotenv.config();

const pool = mysql.createPool({
    host: process.env.MYSQL_HOST,
    user: process.env.MYSQL_USER,
    password: process.env.MYSQL_PASSWORD,
    database: process.env.MYSQL_DATABASE
}).promise();

module.exports = pool;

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