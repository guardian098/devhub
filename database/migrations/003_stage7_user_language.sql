-- Migration 003: язык интерфейса хранится в профиле пользователя.
BEGIN;

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS language VARCHAR(2) NOT NULL DEFAULT 'ru';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'users_language_check'
          AND conrelid = 'users'::regclass
    ) THEN
        ALTER TABLE users
            ADD CONSTRAINT users_language_check CHECK (language IN ('ru', 'en'));
    END IF;
END $$;

COMMIT;
