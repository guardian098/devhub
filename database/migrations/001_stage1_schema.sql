-- Migration 001: проекты, лайки, комментарии, devlog и роли. Идемпотентна.
-- Применяется к работающей базе, данные не удаляются.

BEGIN;

-- users
ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(10);
UPDATE users SET role = 'user' WHERE role IS NULL;
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'user';
ALTER TABLE users ALTER COLUMN role SET NOT NULL;

ALTER TABLE users ADD COLUMN IF NOT EXISTS is_banned BOOLEAN;
UPDATE users SET is_banned = FALSE WHERE is_banned IS NULL;
ALTER TABLE users ALTER COLUMN is_banned SET DEFAULT FALSE;
ALTER TABLE users ALTER COLUMN is_banned SET NOT NULL;

DO $$
BEGIN
    ALTER TABLE users ADD CONSTRAINT users_role_check
        CHECK (role IN ('user', 'admin'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

UPDATE users SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL;
ALTER TABLE users ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE users ALTER COLUMN created_at SET NOT NULL;

-- projects
ALTER TABLE projects ADD COLUMN IF NOT EXISTS video_url VARCHAR(255);

UPDATE projects SET status = 'draft' WHERE status IS NULL;
ALTER TABLE projects ALTER COLUMN status SET DEFAULT 'draft';
ALTER TABLE projects ALTER COLUMN status SET NOT NULL;

DO $$
BEGIN
    ALTER TABLE projects ADD CONSTRAINT projects_status_check
        CHECK (status IN ('draft', 'published'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

UPDATE projects SET likes_count = 0 WHERE likes_count IS NULL;
UPDATE projects SET views_count = 0 WHERE views_count IS NULL;
ALTER TABLE projects ALTER COLUMN likes_count SET DEFAULT 0;
ALTER TABLE projects ALTER COLUMN likes_count SET NOT NULL;
ALTER TABLE projects ALTER COLUMN views_count SET DEFAULT 0;
ALTER TABLE projects ALTER COLUMN views_count SET NOT NULL;

DO $$
BEGIN
    ALTER TABLE projects ADD CONSTRAINT projects_likes_count_check
        CHECK (likes_count >= 0);
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE projects ADD CONSTRAINT projects_views_count_check
        CHECK (views_count >= 0);
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

UPDATE projects SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL;
UPDATE projects SET updated_at = created_at WHERE updated_at IS NULL;
ALTER TABLE projects ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE projects ALTER COLUMN created_at SET NOT NULL;
ALTER TABLE projects ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE projects ALTER COLUMN updated_at SET NOT NULL;

-- project_screenshots
UPDATE project_screenshots SET order_index = 0 WHERE order_index IS NULL;
ALTER TABLE project_screenshots ALTER COLUMN order_index SET DEFAULT 0;
ALTER TABLE project_screenshots ALTER COLUMN order_index SET NOT NULL;

-- comments
ALTER TABLE comments ADD COLUMN IF NOT EXISTS parent_id INTEGER
    REFERENCES comments(id) ON DELETE CASCADE;
ALTER TABLE comments ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;

UPDATE comments SET updated_at = COALESCE(created_at, CURRENT_TIMESTAMP)
    WHERE updated_at IS NULL;
UPDATE comments SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL;

ALTER TABLE comments ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE comments ALTER COLUMN updated_at SET NOT NULL;
ALTER TABLE comments ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE comments ALTER COLUMN created_at SET NOT NULL;

DO $$
BEGIN
    ALTER TABLE comments ADD CONSTRAINT comments_parent_not_self
        CHECK (parent_id IS NULL OR parent_id <> id);
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

-- devlogs
-- Старые записи считаем опубликованными, новые по умолчанию — черновики.
ALTER TABLE devlogs ADD COLUMN IF NOT EXISTS status VARCHAR(20);
UPDATE devlogs SET status = 'published' WHERE status IS NULL;
ALTER TABLE devlogs ALTER COLUMN status SET DEFAULT 'draft';
ALTER TABLE devlogs ALTER COLUMN status SET NOT NULL;

DO $$
BEGIN
    ALTER TABLE devlogs ADD CONSTRAINT devlogs_status_check
        CHECK (status IN ('draft', 'published'));
EXCEPTION
    WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE devlogs ADD COLUMN IF NOT EXISTS created_at TIMESTAMP;
UPDATE devlogs SET created_at = COALESCE(published_at, CURRENT_TIMESTAMP)
    WHERE created_at IS NULL;
ALTER TABLE devlogs ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE devlogs ALTER COLUMN created_at SET NOT NULL;

ALTER TABLE devlogs ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP;
UPDATE devlogs SET updated_at = created_at WHERE updated_at IS NULL;
ALTER TABLE devlogs ALTER COLUMN updated_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE devlogs ALTER COLUMN updated_at SET NOT NULL;

UPDATE devlogs SET is_pinned = FALSE WHERE is_pinned IS NULL;
ALTER TABLE devlogs ALTER COLUMN is_pinned SET DEFAULT FALSE;
ALTER TABLE devlogs ALTER COLUMN is_pinned SET NOT NULL;

ALTER TABLE devlogs ALTER COLUMN published_at DROP DEFAULT;
UPDATE devlogs SET published_at = COALESCE(published_at, created_at)
    WHERE status = 'published';

-- project_likes
UPDATE project_likes SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL;
ALTER TABLE project_likes ALTER COLUMN created_at SET DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE project_likes ALTER COLUMN created_at SET NOT NULL;

-- indexes
DROP INDEX IF EXISTS idx_projects_status;
DROP INDEX IF EXISTS idx_comments_project;
DROP INDEX IF EXISTS idx_devlogs_project;

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_social_links_user ON social_links(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_author ON projects(author_id);
CREATE INDEX IF NOT EXISTS idx_projects_status_created ON projects(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_created ON projects(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_screenshots_project ON project_screenshots(project_id, order_index);
CREATE INDEX IF NOT EXISTS idx_project_likes_user ON project_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_project_likes_project ON project_likes(project_id);
CREATE INDEX IF NOT EXISTS idx_comments_project_created ON comments(project_id, created_at);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON comments(parent_id);
CREATE INDEX IF NOT EXISTS idx_devlogs_project_pinned ON devlogs(project_id, is_pinned DESC, published_at DESC);

-- справочники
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

COMMIT;
