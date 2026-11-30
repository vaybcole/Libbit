USE libbit;

ALTER TABLE mini_library_book
    ADD COLUMN reading_status
        ENUM('to_be_read', 'read') NOT NULL DEFAULT 'to_be_read';
