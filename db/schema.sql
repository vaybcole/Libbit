CREATE DATABASE libbit;
USE libbit;

CREATE TABLE patron (
    patron_id INT PRIMARY KEY AUTO_INCREMENT,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL
);

CREATE TABLE librarian (
    librarian_id INT PRIMARY KEY AUTO_INCREMENT,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL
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

INSERT INTO patron (first_name, last_name, email, username, password_hash) VALUES
('Benjamin', 'Smith', 'benjamin.smith@example.com', 'benjaminsmith', 'hashed_password_234');

INSERT INTO librarian (first_name, last_name, email, username, password_hash) VALUES
('Vayda', 'Cole', 'vayda.cole@example.com', 'vaydacole', 'hashed_password_123');

INSERT INTO book (title, author, genre, media_type, publication_date, is_rented, copy_num, series, description, image_name) VALUES
('A Game of Thrones', 'George R.R. Martin', 'Fantasy', 'Hardcover', '1996-08-06', FALSE, 1, 'A Song of Ice and Fire', 'The first book in the epic fantasy series.', 'game_of_thrones.jpg');
