-- Migration 002: до 5 изображений на запись devlog, отдельная таблица с UUID id.
BEGIN;

CREATE TABLE IF NOT EXISTS devlog_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    devlog_id INTEGER NOT NULL REFERENCES devlogs(id) ON DELETE CASCADE,
    url VARCHAR(255) NOT NULL,
    order_index INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_devlog_images_devlog
    ON devlog_images(devlog_id, order_index);

-- Переносим старое единственное изображение в новую таблицу и убираем колонку.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'devlogs'
          AND column_name = 'image_url'
    ) THEN
        INSERT INTO devlog_images (devlog_id, url, order_index)
        SELECT d.id, d.image_url, 0
        FROM devlogs d
        WHERE d.image_url IS NOT NULL
          AND d.image_url <> ''
          AND NOT EXISTS (
              SELECT 1
              FROM devlog_images di
              WHERE di.devlog_id = d.id AND di.url = d.image_url
          );

        ALTER TABLE devlogs DROP COLUMN image_url;
    END IF;
END $$;

COMMIT;
