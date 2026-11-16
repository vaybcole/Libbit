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
    copy_num INT DEFAULT 1,
    series VARCHAR(255),
    description TEXT,
    image_name VARCHAR(255)
);

CREATE TABLE item_checkout (
    checkout_id INT PRIMARY KEY AUTO_INCREMENT,
    account_id INT NOT NULL,
    book_id INT NOT NULL,
    checked_out_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    due_date DATE NOT NULL,
    returned_at DATETIME NULL,
    active_book_id INT GENERATED ALWAYS AS (
        CASE WHEN returned_at IS NULL THEN book_id ELSE NULL END
    ) STORED,
    UNIQUE KEY one_active_checkout_per_book (active_book_id),
    FOREIGN KEY (account_id) REFERENCES account(account_id),
    FOREIGN KEY (book_id) REFERENCES book(book_id)
);

CREATE TABLE mini_library (
    library_id INT PRIMARY KEY AUTO_INCREMENT,
    account_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    UNIQUE KEY one_name_per_account (account_id, name),
    FOREIGN KEY (account_id) REFERENCES account(account_id) ON DELETE CASCADE
);

CREATE TABLE mini_library_book (
    library_id INT NOT NULL,
    book_id INT NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL,
    PRIMARY KEY (library_id, book_id),
    FOREIGN KEY (library_id) REFERENCES mini_library(library_id) ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES book(book_id) ON DELETE CASCADE
);

INSERT INTO book (title, author, genre, media_type, publication_date, copy_num, series, description, image_name) VALUES
('A Game of Thrones', 'George R.R. Martin', 'Fantasy', 'Hardcover', '1996-08-06', 1, 'A Song of Ice and Fire', 'The first book in the epic fantasy series.', 'game_of_thrones.jpg'),
('To Kill a Mockingbird', 'Harper Lee', 'Fiction', 'eBook', '1960-07-11', 1, 'Standalone', "A fictional event following a little girl and her father's court case in the Jim Crow South.", 'to_kill_a_mockingbird.jpg'),
('A Court of Thorns and Roses', 'Sarah J. Maas', 'Fantasy', 'eBook', '2015-05-05', 1, 'A Court of Thorns and Roses', "An adult fantasy following an epic love story and fierce struggle of a mortal girl, Feyre who finds herself entwined with faeries.", 'a_court_of_thorns_and_roses.jpg');

INSERT INTO librarian (email) VALUES ('mclibbert@example.com');