import mysql from 'mysql2';

import dotenv from 'dotenv';
dotenv.config();

// TEMPORARY borrowing rules
const MAX_CHECKOUTS = 5;
const LOAN_DAYS = 14;
const OVERDUE_FEE_PER_DAY = 0.25;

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

export async function getHomeTitles() {
    const [popularResult, newResult] = await Promise.all([
        pool.query(`
            SELECT b.book_id, b.title, b.author, b.image_name,
                   COUNT(c.checkout_id) AS checkout_count
            FROM book AS b
            LEFT JOIN item_checkout AS c ON c.book_id = b.book_id
            GROUP BY b.book_id, b.title, b.author, b.image_name
            HAVING COUNT(c.checkout_id) > 0
            ORDER BY checkout_count DESC, b.title, b.book_id
            LIMIT 4
        `),
        pool.query(`
            SELECT book_id, title, author, publication_date, image_name
            FROM book
            WHERE publication_date IS NOT NULL
            ORDER BY publication_date DESC, book_id DESC
            LIMIT 4
        `)
    ]);

    return {
        popular: popularResult[0],
        newest: newResult[0]
    };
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

export async function updateBook(id, title, author, genre, media_type, copy_num, publication_date, series, description, image_name) {
    const [result] = await pool.query(`
        UPDATE book
        SET title = ?, author = ?, genre = ?, media_type = ?, copy_num = ?, publication_date = ?, series = ?, description = ?, image_name = ?
        WHERE book_id = ?
    `, [title, author, genre, media_type, copy_num, publication_date, series, description, image_name, id]);
    return getBook(id);
}

// Delete a record. A record that is currently checked out is never
// deleted; old (returned) checkout history is removed with the record.
export async function deleteBook(id) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // Lock the book so it cannot be checked out mid-delete.
        const [books] = await connection.query(
            "SELECT book_id FROM book WHERE book_id = ? FOR UPDATE",
            [id]
        );

        if (books.length === 0) {
            await connection.rollback();
            return false;
        }

        const [active] = await connection.query(`
            SELECT checkout_id
            FROM item_checkout
            WHERE book_id = ?
              AND returned_at IS NULL
        `, [id]);

        if (active.length > 0) {
            const error = new Error(
                "This item is currently checked out to a patron and " +
                "cannot be deleted. It can be deleted once it is returned."
            );
            error.status = 409;
            throw error;
        }

        // Returned loans still reference the book, so clear them first.
        await connection.query(
            "DELETE FROM item_checkout WHERE book_id = ?",
            [id]
        );
        await connection.query(
            "DELETE FROM book WHERE book_id = ?",
            [id]
        );

        await connection.commit();
        return true;

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}

export async function checkInBook(accountId, bookId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        const [loans] = await connection.query(`
            SELECT checkout_id,
                   GREATEST(DATEDIFF(UTC_DATE(), due_date), 0) AS overdue_days
            FROM item_checkout
            WHERE account_id = ?
              AND book_id = ?
              AND returned_at IS NULL
            FOR UPDATE
        `, [accountId, bookId]);

        if (loans.length === 0) {
            const error = new Error(
                "You do not have this book checked out."
            );
            error.status = 409;
            throw error;
        }

        const overdueDays = Number(loans[0].overdue_days);

        await connection.query(`
            UPDATE item_checkout
            SET returned_at = UTC_TIMESTAMP()
            WHERE checkout_id = ?
              AND returned_at IS NULL
        `, [loans[0].checkout_id]);

        await connection.commit();

        return {
            success: true,
            message: "Book returned successfully!",
            overdueDays,
            overdueFee: (
                overdueDays * OVERDUE_FEE_PER_DAY
            ).toFixed(2)
        };

    } catch (error) {
        await connection.rollback();
        throw error;

    } finally {
        connection.release();
    }
}

export async function checkoutBook(accountId, bookId) {
    const connection = await pool.getConnection();

    try {
        await connection.beginTransaction();

        // Lock the book while processing checkout.
        const [books] = await connection.query(
            "SELECT book_id FROM book WHERE book_id = ? FOR UPDATE",
            [bookId]
        );

        if (books.length === 0) {
            const error = new Error("Book not found.");
            error.status = 404;
            throw error;
        }

        // Prevent simultaneous checkouts from bypassing
        // the patron's borrowing limit.
        const [accounts] = await connection.query(
            "SELECT account_id FROM account WHERE account_id = ? FOR UPDATE",
            [accountId]
        );

        if (accounts.length === 0) {
            const error = new Error("Patron account not found.");
            error.status = 404;
            throw error;
        }

        // Check whether the book is already borrowed.
        const [active] = await connection.query(`
            SELECT checkout_id
            FROM item_checkout
            WHERE book_id = ?
              AND returned_at IS NULL
        `, [bookId]);

        if (active.length > 0) {
            const error = new Error(
                "This book is already checked out."
            );
            error.status = 409;
            throw error;
        }

        // Retrieve the patron's current borrowed books.
        const patronLoans = await fetchPatronCheckouts(
            connection,
            accountId
        );

        // Prevent checkout when the patron has overdue books.
        const overdue = patronLoans.filter(
            loan => Number(loan.overdue_days) > 0
        );

        if (overdue.length > 0) {
            const fee = overdue.reduce(
                (total, loan) =>
                    total + Number(loan.overdue_fee),
                0
            );

            const error = new Error(
                `You have overdue books. Current overdue charges: $${fee.toFixed(2)}.`
            );

            error.status = 409;
            throw error;
        }

        // Enforce the maximum number of borrowed books.
        if (patronLoans.length >= MAX_CHECKOUTS) {
            const error = new Error(
                `You cannot check out more than ${MAX_CHECKOUTS} books.`
            );

            error.status = 409;
            throw error;
        }

        // Record the checkout.
        await connection.query(`
            INSERT INTO item_checkout
                (account_id, book_id, checked_out_at, due_date)
            VALUES (
                ?, ?,
                UTC_TIMESTAMP(),
                DATE_ADD(UTC_DATE(), INTERVAL ? DAY)
            )
        `, [accountId, bookId, LOAN_DAYS]);

        await connection.commit();

        return {
            success: true,
            message: "Book checked out successfully!",
            loanDays: LOAN_DAYS
        };

    } catch (error) {
        await connection.rollback();

        if (error.code === "ER_DUP_ENTRY") {
            const conflict = new Error(
                "This book is already checked out."
            );

            conflict.status = 409;
            throw conflict;
        }

        throw error;

    } finally {
        connection.release();
    }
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

// ---------- Mini-libraries ----------

function statusError(message, status) {
    const error = new Error(message);
    error.status = status;
    return error;
}

// Load mini-libraries (with their books) that belong to one account.
async function fetchMiniLibraries(accountId, libraryId = null) {
    const params = [accountId];
    let filter = "";

    if (libraryId !== null) {
        filter = "AND library_id = ?";
        params.push(libraryId);
    }

    const [libraries] = await pool.query(`
        SELECT library_id, name, description
        FROM mini_library
        WHERE account_id = ? ${filter}
        ORDER BY created_at, library_id
    `, params);

    if (libraries.length === 0) {
        return [];
    }

    const [books] = await pool.query(`
        SELECT mlb.library_id, b.book_id, b.title, b.author, b.image_name,
               mlb.reading_status
        FROM mini_library_book AS mlb
        JOIN book AS b ON b.book_id = mlb.book_id
        WHERE mlb.library_id IN (?)
        ORDER BY mlb.added_at, b.title
    `, [libraries.map((library) => library.library_id)]);

    return libraries.map((library) => ({
        id: library.library_id,
        name: library.name,
        description: library.description || "",
        books: books
            .filter((book) => book.library_id === library.library_id)
            .map((book) => ({
                id: book.book_id,
                title: book.title,
                author: book.author,
                imageName: book.image_name,
                readingStatus: book.reading_status
            }))
    }));
}

export async function getMiniLibraries(accountId) {
    return fetchMiniLibraries(accountId);
}

export async function getMiniLibrary(accountId, libraryId) {
    const libraries = await fetchMiniLibraries(accountId, libraryId);
    return libraries[0] || null;
}

export async function createMiniLibrary(accountId, name, description) {
    const [result] = await pool.query(`
        INSERT INTO mini_library (account_id, name, description)
        VALUES (?, ?, ?)
    `, [accountId, name, description]);

    return getMiniLibrary(accountId, result.insertId);
}

// Returns null when the library does not exist or is not the account's.
export async function updateMiniLibrary(
    accountId,
    libraryId,
    name,
    description
) {
    const existing = await getMiniLibrary(accountId, libraryId);
    if (!existing) {
        return null;
    }

    await pool.query(`
        UPDATE mini_library
        SET name = ?, description = ?
        WHERE library_id = ?
          AND account_id = ?
    `, [name, description, libraryId, accountId]);

    return getMiniLibrary(accountId, libraryId);
}

export async function deleteMiniLibrary(accountId, libraryId) {
    const [result] = await pool.query(`
        DELETE FROM mini_library
        WHERE library_id = ?
          AND account_id = ?
    `, [libraryId, accountId]);

    return result.affectedRows > 0;
}

export async function addBookToMiniLibrary(accountId, libraryId, bookId) {
    const library = await getMiniLibrary(accountId, libraryId);
    if (!library) {
        throw statusError("Mini-Library could not be found.", 404);
    }

    const book = await getBook(bookId);
    if (!book) {
        throw statusError("That book is not in the catalog.", 404);
    }

    try {
        await pool.query(`
            INSERT INTO mini_library_book (library_id, book_id)
            VALUES (?, ?)
        `, [libraryId, bookId]);
    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            throw statusError(
                `"${book.title}" is already in this mini-library.`,
                409
            );
        }

        throw error;
    }

    return getMiniLibrary(accountId, libraryId);
}

export async function removeBookFromMiniLibrary(
    accountId,
    libraryId,
    bookId
) {
    const library = await getMiniLibrary(accountId, libraryId);
    if (!library) {
        throw statusError("Mini-Library could not be found.", 404);
    }

    const [result] = await pool.query(`
        DELETE FROM mini_library_book
        WHERE library_id = ?
          AND book_id = ?
    `, [libraryId, bookId]);

    return result.affectedRows > 0;
}

export async function updateMiniLibraryBookStatus(
    accountId,
    libraryId,
    bookId,
    readingStatus
) {
    const library = await getMiniLibrary(accountId, libraryId);
    if (!library) {
        throw statusError("Mini-Library could not be found.", 404);
    }

    if (!library.books.some((book) => book.id === bookId)) {
        return null;
    }

    await pool.query(`
        UPDATE mini_library_book AS mlb
        JOIN mini_library AS ml ON ml.library_id = mlb.library_id
        SET mlb.reading_status = ?
        WHERE ml.account_id = ?
          AND ml.library_id = ?
          AND mlb.book_id = ?
    `, [readingStatus, accountId, libraryId, bookId]);

    return readingStatus;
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