-- GameLib schema (fresh install): удаляет таблицы GameLib и создаёт схему заново.
-- Для работающей базы используйте database/migrations/*.sql.

DROP TABLE IF EXISTS comments CASCADE;
DROP TABLE IF EXISTS devlog_images CASCADE;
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

-- Пользователи
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_url VARCHAR(255),
    bio TEXT,
    language VARCHAR(2) NOT NULL DEFAULT 'ru'
        CONSTRAINT users_language_check CHECK (language IN ('ru', 'en')),
    role VARCHAR(10) NOT NULL DEFAULT 'user'
        CONSTRAINT users_role_check CHECK (role IN ('user', 'admin')),
    is_banned BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Социальные ссылки пользователей
CREATE TABLE social_links (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    url VARCHAR(255) NOT NULL
);

-- Проекты
CREATE TABLE projects (
    id SERIAL PRIMARY KEY,
    author_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    short_desc VARCHAR(500),
    description TEXT,
    cover_url VARCHAR(255),
    video_url VARCHAR(255),
    download_url VARCHAR(255),
    website_url VARCHAR(255),
    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CONSTRAINT projects_status_check CHECK (status IN ('draft', 'published')),
    likes_count INTEGER NOT NULL DEFAULT 0
        CONSTRAINT projects_likes_count_check CHECK (likes_count >= 0),
    views_count INTEGER NOT NULL DEFAULT 0
        CONSTRAINT projects_views_count_check CHECK (views_count >= 0),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Скриншоты проектов (порядок задаётся order_index)
CREATE TABLE project_screenshots (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    url VARCHAR(255) NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0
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

-- Лайки (один лайк на проект от пользователя)
CREATE TABLE project_likes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (user_id, project_id)
);

-- Дневник разработки: черновик или опубликованная запись
CREATE TABLE devlogs (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    content TEXT,
    is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'draft'
        CONSTRAINT devlogs_status_check CHECK (status IN ('draft', 'published')),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP
);

-- Изображения записей devlog (до 5, порядок задаётся order_index)
CREATE TABLE devlog_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    devlog_id INTEGER NOT NULL REFERENCES devlogs(id) ON DELETE CASCADE,
    url VARCHAR(255) NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0
);

-- Комментарии: parent_id задаёт один уровень ответов
CREATE TABLE comments (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    parent_id INTEGER REFERENCES comments(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT comments_parent_not_self CHECK (parent_id IS NULL OR parent_id <> id)
);

-- Индексы
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_social_links_user ON social_links(user_id);
CREATE INDEX idx_projects_author ON projects(author_id);
CREATE INDEX idx_projects_status_created ON projects(status, created_at DESC);
CREATE INDEX idx_projects_created ON projects(created_at DESC);
CREATE INDEX idx_project_screenshots_project ON project_screenshots(project_id, order_index);
CREATE INDEX idx_project_likes_user ON project_likes(user_id);
CREATE INDEX idx_project_likes_project ON project_likes(project_id);
CREATE INDEX idx_comments_project_created ON comments(project_id, created_at);
CREATE INDEX idx_comments_parent ON comments(parent_id);
CREATE INDEX idx_devlogs_project_pinned ON devlogs(project_id, is_pinned DESC, published_at DESC);
CREATE INDEX idx_devlog_images_devlog ON devlog_images(devlog_id, order_index);

-- Начальные данные: категории и жанры
INSERT INTO categories (name) VALUES
('RPG'), ('Action'), ('Adventure'), ('Shooter'), ('Strategy'),
('Horror'), ('Racing'), ('Puzzle'), ('MOBA'), ('Indie'),
('Casual'), ('Sports'), ('RTS'), ('Multiplayer')
ON CONFLICT (name) DO NOTHING;

INSERT INTO genres (name) VALUES
('Sci-Fi'), ('Fantasy'), ('Historical'), ('Story-Rich'),
('Open World'), ('Arcade'), ('Competitive'), ('Psychological'),
('Medieval'), ('Family'), ('Colorful')
ON CONFLICT (name) DO NOTHING;
