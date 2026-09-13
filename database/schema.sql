-- DevHub Database Schema

DROP TABLE IF EXISTS comments CASCADE;
DROP TABLE IF EXISTS devlogs CASCADE;
DROP TABLE IF EXISTS project_likes CASCADE;
DROP TABLE IF EXISTS project_genres CASCADE;
DROP TABLE IF EXISTS project_categories CASCADE;
DROP TABLE IF EXISTS project_screenshots CASCADE;
DROP TABLE IF EXISTS social_links CASCADE;
DROP TABLE IF EXISTS projects CASCADE;
DROP TABLE IF EXISTS genres CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Таблица пользователей
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(255),
    bio TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Социальные ссылки пользователей
CREATE TABLE social_links (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    url VARCHAR(255) NOT NULL
);

-- Таблица проектов
CREATE TABLE projects (
    id SERIAL PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    short_desc VARCHAR(500),
    description TEXT,
    cover_url VARCHAR(255),
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    likes_count INTEGER DEFAULT 0,
    views_count INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
    download_url VARCHAR(255),
    website_url VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Скриншоты проектов
CREATE TABLE project_screenshots (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    url VARCHAR(255) NOT NULL,
    order_index INTEGER DEFAULT 0
);

-- Категории (справочник)
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

-- Жанры (справочник)
CREATE TABLE genres (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL
);

-- Связь проект-категория (M:N)
CREATE TABLE project_categories (
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    PRIMARY KEY (project_id, category_id)
);

-- Связь проект-жанр (M:N)
CREATE TABLE project_genres (
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    genre_id INTEGER NOT NULL REFERENCES genres(id) ON DELETE CASCADE,
    PRIMARY KEY (project_id, genre_id)
);

-- Лайки пользователей (M:N)
CREATE TABLE project_likes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, project_id)  -- один лайк на проект от пользователя
);

-- Дневник разработки (devlog)
CREATE TABLE devlogs (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    image_url VARCHAR(255),
    is_pinned BOOLEAN DEFAULT FALSE,
    published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Комментарии
CREATE TABLE comments (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Индексы для ускорения запросов
CREATE INDEX idx_projects_author ON projects(author_id);
CREATE INDEX idx_projects_status ON projects(status);
CREATE INDEX idx_projects_created ON projects(created_at DESC);
CREATE INDEX idx_project_likes_user ON project_likes(user_id);
CREATE INDEX idx_project_likes_project ON project_likes(project_id);
CREATE INDEX idx_comments_project ON comments(project_id);
CREATE INDEX idx_devlogs_project ON devlogs(project_id);

-- Начальные данные: категории и жанры
INSERT INTO categories (name) VALUES
('RPG'), ('Action'), ('Adventure'), ('Shooter'), ('Strategy'),
('Horror'), ('Racing'), ('Puzzle'), ('MOBA'), ('Indie'),
('Casual'), ('Sports'), ('RTS'), ('Multiplayer');

INSERT INTO genres (name) VALUES
('Sci-Fi'), ('Fantasy'), ('Historical'), ('Story-Rich'),
('Open World'), ('Arcade'), ('Competitive'), ('Psychological'),
('Medieval'), ('Family'), ('Colorful');