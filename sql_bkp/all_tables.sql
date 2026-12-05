-- ============================================
-- SAARTHI DATABASE BACKUP / TABLE CREATION
-- ============================================

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    google_sub VARCHAR(255) NOT NULL UNIQUE,
    username VARCHAR(100) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE files (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_data LONGBLOB NOT NULL,
    file_type VARCHAR(50),
    file_size BIGINT,
    category VARCHAR(100),
    is_public BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_files_email (email),
    FOREIGN KEY (email)
        REFERENCES users(email)
        ON DELETE CASCADE
);

CREATE TABLE file_chunks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    file_id INT NOT NULL,
    chroma_doc_id VARCHAR(255) NOT NULL UNIQUE,
    chunk_index INT NOT NULL,
    chunk_text LONGTEXT NOT NULL,
    chunk_metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (file_id)
        REFERENCES files(id)
        ON DELETE CASCADE
);


-- ============================================
-- VERIFY DATA
-- ============================================

SELECT * FROM users;

SELECT * FROM files;

SELECT * FROM file_chunks;