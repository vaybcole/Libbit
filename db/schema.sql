CREATE DATABASE IF NOT EXISTS libbit;
USE libbit;

CREATE TABLE librarian (
    email VARCHAR(100) PRIMARY KEY
);

CREATE TABLE account (
    account_id INT PRIMARY KEY AUTO_INCREMENT,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    account_role ENUM('patron', 'librarian') NOT NULL DEFAULT 'patron'
);

CREATE TABLE book (
    book_id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(255) NOT NULL,
    author VARCHAR(255) NOT NULL,
    genre VARCHAR(50),
    media_type VARCHAR(50) NOT NULL,
    publication_date DATE,
    is_rented BOOLEAN DEFAULT FALSE,
    copy_num INT DEFAULT 1,
    series VARCHAR(255),
    description TEXT,
    image_name VARCHAR(255)
);

CREATE TABLE item_copy (
    copy_id INT PRIMARY KEY AUTO_INCREMENT,
    book_id INT NOT NULL,
    FOREIGN KEY (book_id) REFERENCES book(book_id)
);

CREATE TABLE item_checkout (
    checkout_id INT PRIMARY KEY AUTO_INCREMENT,
    account_id INT NOT NULL,
    copy_id INT NOT NULL,
    checked_out_at DATETIME NOT NULL DEFAULT UTC_TIMESTAMP(),
    due_date DATE NOT NULL,
    returned_at DATETIME NULL,
    FOREIGN KEY (account_id) REFERENCES account(account_id),
    FOREIGN KEY (copy_id) REFERENCES item_copy(copy_id)
);

INSERT INTO book (title, author, genre, media_type, publication_date, is_rented, copy_num, series, description, image_name) VALUES
('A Game of Thrones', 'George R.R. Martin', 'Fantasy', 'Hardcover', '1996-08-06', FALSE, 1, 'A Song of Ice and Fire', 'The first book in the epic fantasy series.', 'game_of_thrones.jpg');

INSERT INTO librarian (email) VALUES ('staff@example.com');