import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import type { RequestHandler } from 'express';
import { config } from '../config/env';
import { PROJECT_IMAGES_MAX } from '../utils/validation';

export const MAX_IMAGE_SIZE_MB = 5;

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

fs.mkdirSync(config.uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, config.uploadsDir);
  },
  filename: (_req, file, callback) => {
    const extension = EXTENSIONS[file.mimetype] ?? path.extname(file.originalname);
    const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${extension}`;
    callback(null, name);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_SIZE_MB * 1024 * 1024,
    files: PROJECT_IMAGES_MAX,
  },
  fileFilter: (_req, file, callback) => {
    if (!EXTENSIONS[file.mimetype]) {
      callback(new Error('Поддерживаются только изображения JPEG, PNG, WebP и GIF'));
      return;
    }
    callback(null, true);
  },
});

const imageMiddleware = upload.array('images', PROJECT_IMAGES_MAX);

/** Загружает изображения в поле `images` и возвращает понятные ошибки. */
export const uploadImages: RequestHandler = (req, res, next) => {
  imageMiddleware(req, res, (error: unknown) => {
    if (error) {
      // Уже записанные файлы не должны оставаться в uploads после ошибки.
      const files = (req.files as Express.Multer.File[] | undefined) ?? [];
      for (const file of files) {
        fs.rm(file.path, { force: true }, () => {});
      }

      if (error instanceof multer.MulterError) {
        const message =
          error.code === 'LIMIT_FILE_SIZE'
            ? `Файл больше ${MAX_IMAGE_SIZE_MB} МБ`
            : error.code === 'LIMIT_FILE_COUNT'
              ? `Можно загрузить не более ${PROJECT_IMAGES_MAX} файлов`
              : 'Не удалось загрузить файлы';

        return res.status(400).json({ error: message, code: 'UPLOAD_ERROR' });
      }

      return res.status(400).json({
        error: error instanceof Error ? error.message : 'Не удалось загрузить файлы',
        code: 'UPLOAD_ERROR',
      });
    }

    next();
  });
};
