import { Router } from 'express';
import { authenticate, type AuthRequest } from '../middleware/auth';
import { uploadImages } from '../middleware/upload';

const router = Router();

/** До 10 изображений в поле `images`; возвращает пути для сохранения в БД. */
router.post('/images', authenticate, uploadImages, (req: AuthRequest, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];

  if (files.length === 0) {
    return res.status(400).json({
      error: 'Выберите хотя бы одно изображение',
      code: 'VALIDATION_ERROR',
    });
  }

  return res.status(201).json({
    images: files.map((file) => ({ url: `/uploads/${file.filename}` })),
  });
});

export default router;
