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
    reading_status ENUM('to_be_read', 'read') NOT NULL DEFAULT 'to_be_read',
    PRIMARY KEY (library_id, book_id),
    FOREIGN KEY (library_id) REFERENCES mini_library(library_id) ON DELETE CASCADE,
    FOREIGN KEY (book_id) REFERENCES book(book_id) ON DELETE CASCADE
);

INSERT INTO book (title, author, genre, media_type, publication_date, copy_num, series, description, image_name) VALUES
('A Game of Thrones', 'George R.R. Martin', 'Fantasy', 'Hardcover', '1996-08-06', 1, 'A Song of Ice and Fire', 'The first book in the epic fantasy series.', 'game_of_thrones.jpg'),
('To Kill a Mockingbird', 'Harper Lee', 'Fiction', 'eBook', '1960-07-11', 1, 'Standalone', "A fictional event following a little girl and her father's court case in the Jim Crow South.", 'to_kill_a_mockingbird.jpg'),
('A Court of Thorns and Roses', 'Sarah J. Maas', 'Fantasy', 'eBook', '2015-05-05', 1, 'A Court of Thorns and Roses', "An adult fantasy following an epic love story and fierce struggle of a mortal girl, Feyre who finds herself entwined with faeries.", 'a_court_of_thorns_and_roses.jpg'),
('Dune', 'Frank Herbert', 'Science Fiction', 'Hardcover', '1965-08-01', 2, 'Dune Chronicals', "A young nobleman becomes the messianic leader of a desert planet's native people to control the universe's most valuable resource.", 'dune.jpg'),
('Project Hail Mary', 'Andy Weir', 'Science Fiction', 'E-Book', '2021-05-04', 1, 'Standalone', "A lone astronaut wakes up on a spaceship with amnesia and must use science to save Earth from an extinction-level solar threat.", 'hail_mary.jpg'),
('Atomic Habits', 'James Clear', 'Self-Help', 'Paperback', '2018-10-16', 1, 'Standalone', "A practical guide explaining how small, incremental changes in daily routines compound into remarkable personal and professional results.", 'atomic_habits.jpg'),
('Murder on the Orient Express', 'Agatha Christie', 'Mystery', 'Audiobook', '1934-01-01', 2, 'Hercule Poirot #10', "Detective Hercule Poirot investigates the murder of an American tycoon aboard a luxury train stopped by a heavy snowdrift.", 'orident_express.jpg'),
('The Great Gatsby', 'F. Scott Fitzgerald', 'Classic Fiction', 'Paperback', '1925-04-10', 1, 'Standalone', "A mysterious millionaire throws extravagant parties while pursuing his lost love in the wealthy society of the 1920s.", 'the_great_gatsby.jpg'),
('The Hunger Games', 'Suzanne Collins', 'Dystopian', 'Paperback', '2008-09-14', 1, 'The Hunger Games', "In a dystopian future, Katniss Everdeen volunteers to compete in a televised fight to the death to save her younger sister.", 'the_hunger_games.jpg'),
('Twilight', 'Stephenie Meyer', 'Fantasy', 'Paperback', '2005-10-05', 1, 'The Twilight Saga', "A teenage girl moves to a new town and falls in love with a mysterious boy who turns out to be a vampire.", 'twilight.jpg'),
('Frog and Toad Are Friends', 'Arnold Lobel', 'Children', 'Paperback', '1970-01-01', 2, 'Frog and Toad', "A collection of five stories following two best friends as they share everyday adventures and learn about friendship.", 'frog_and_toad_are_friends.jpg'),
('Pride and Prejudice', 'Jane Austen', 'Romance', 'Paperback', '1813-01-28', 1, 'Standalone', "Elizabeth Bennet navigates love, family expectations, and social class while developing a complicated relationship with Mr. Darcy.", 'pride_and_prejudice.jpg'),
('Animal Farm', 'George Orwell', 'Political Fiction', 'Paperback', '1945-08-17', 2, 'Standalone', "Farm animals overthrow their human owner in hopes of creating an equal society, but their revolution slowly turns into another form of oppression.", 'animal_farm.jpg'),
('Wuthering Heights', 'Emily Bronte', 'Classic Fiction', 'Paperback', '1847-12-01', 3, 'Standalone', "A dark and emotional story of love, revenge, and obsession between Catherine Earnshaw and Heathcliff.", 'wuthering_heights.jpg'),
('Jurassic Park', 'Michael Crichton', 'Science Fiction', 'Hardcover', '1990-11-20', 1, 'Jurassic Park', "A billionaire creates a theme park filled with genetically engineered dinosaurs, but the park quickly becomes a fight for survival.", 'jurassic_park.jpg'),
('Dungeon Crawler Carl', 'Matt Dinniman', 'Fantasy', 'Paperback', '2020-10-02', 2, 'Dungeon Crawler Carl', "Carl and his ex-girlfriend''s cat must survive a deadly intergalactic game show set inside a massive dungeon filled with monsters and challenges.", 'dungeon_crawler_carl.jpg'),
('Fahrenheit 451: A Novel', 'Ray Bradbury', 'Science Fiction', 'Paperback', '1953-10-19', 1, 'Standalone', "In a future society where books are forbidden, a firefighter responsible for burning them begins questioning the world around him.", 'fahrenheit_451.jpg'),
('The Odyssey', 'Homer', 'Epic Poetry', 'Paperback', '0800-01-01', 1, 'Standalone', "An epic poem following Odysseus as he faces monsters, gods, and dangerous challenges during his long journey home after the Trojan War.", 'the_odyssey.jpg'),
('The Nightingale', 'Kristin Hannah', 'Historical Fiction', 'Paperback', '2015-02-03', 1, 'Standalone', "Two sisters in Nazi-occupied France struggle to survive and resist during World War II through courage, sacrifice, and love.", 'the_nightingale.jpg'),
('The Outsiders', 'S. E. Hinton', 'Young Adult Fiction', 'Paperback', '1967-04-24', 1, 'Standalone', "A teenage boy named Ponyboy struggles with social class conflicts, friendship, and violence between rival groups in his community.", 'the_outsiders.jpg'),
('Wheres Spot?', 'Eric Hill', 'Children', 'Hardcover', '1980-01-01', 1, 'Spot', "A playful lift-the-flap story following a mother dog searching through the house for her missing puppy, Spot.", 'wheres_spot.jpg'),
('The Song of Achilles', 'Madeline Miller', 'Historical Fiction', 'Paperback', '2011-09-20', 2, 'Standalone', "A retelling of the Greek myth of Achilles, told through the perspective of Patroclus and their deep relationship during the Trojan War.", 'the_song_of_achilles.jpg'),
('The Love Hypothesis', 'Ali Hazelwood', 'Romance', 'Paperback', '2021-09-14', 1, 'Standalone', "A PhD student enters a fake relationship with a strict young professor, only to discover that their pretend romance may become real.", 'the_love_hypothesis.jpg'),
('It Ends with Us', 'Colleen Hoover', 'Romance', 'Paperback', '2016-08-02', 1, 'It Ends with Us', "Lily Bloom builds a new relationship while confronting difficult memories from her past and making important decisions about her future.", 'it_ends_with_us.jpg'),
('The Wizard of Oz', 'L. Frank Baum', 'Fantasy', 'Paperback', '1900-05-17', 1, 'The Oz Books', "Dorothy is swept away by a tornado to the magical land of Oz, where she travels with new friends in search of a way home.", 'the_wizard_of_oz.jpg'),
('Peter Pan', 'J. M. Barrie', 'Fantasy', 'Paperback', '1911-10-11', 3, 'Peter Pan', "A young boy who never grows up takes Wendy and her brothers on an adventure to the magical island of Neverland.", 'peter_pan.jpg'),
('Dracula', 'Bram Stoker', 'Horror', 'Paperback', '1897-05-26', 1, 'Standalone', "A group of people attempt to stop Count Dracula, a mysterious vampire who plans to spread his influence from Transylvania to England.", 'dracula.jpg'),
('The Adventures of Sherlock Holmes', 'Arthur Conan Doyle', 'Mystery', 'Paperback', '1892-10-14', 3, 'Sherlock Holmes', "A collection of twelve short stories following the famous detective Sherlock Holmes and his companion Dr. Watson as they solve mysterious and challenging cases.", 'the_adventures_of_sherlock_holmes.jpg'),
('The Complete Tales of Winnie-the-Pooh', 'A. A. Milne', 'Children', 'Hardcover', '1926-10-14', 1, 'Winnie-the-Pooh', "A collection of stories following Winnie-the-Pooh and his friends as they explore the Hundred Acre Wood and experience everyday adventures.", 'winnie_the_pooh.jpg'),
('Frankenstein', 'Mary Shelley', 'Horror', 'Paperback', '1818-01-01', 2, 'Standalone', "A young scientist creates a living creature through an experiment, but his creation leads to unexpected consequences and tragedy.", 'frankenstein.jpg'),
('The Invisible Life of Addie LaRue', 'V. E. Schwab', 'Fantasy', 'Paperback', '2020-10-06', 1, 'Standalone', "A young woman makes a deal to live forever but is cursed to be forgotten by everyone she meets, until she encounters someone who remembers her.", 'the_invisible_life_of_addie_larue.jpg'),
('The Jungle Book', 'Rudyard Kipling', 'Adventure', 'Paperback', '1894-10-01', 2, 'The Jungle Book', "A collection of stories following Mowgli, a boy raised by wolves, as he learns to survive in the jungle among animals.", 'the_jungle_book.jpg');


INSERT INTO librarian (email) VALUES ('mclibbert@example.com');