import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import cors from 'cors';
import { config } from './config/env';
import { pool } from './config/db';
import authRoutes from './routes/auth';
import profileRoutes from './routes/profile';
import adminRoutes from './routes/admin';
import projectRoutes from './routes/projects';
import commentRoutes from './routes/comments';
import devlogRoutes from './routes/devlog';
import uploadRoutes from './routes/uploads';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');

  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use('/uploads', express.static(config.uploadsDir));

  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/projects/:projectId/comments', commentRoutes);
  app.use('/api/projects/:projectId/devlogs', devlogRoutes);
  app.use('/api/projects', projectRoutes);
  app.use('/api/uploads', uploadRoutes);

  app.get('/api/health', async (_req, res) => {
    try {
      const result = await pool.query('SELECT NOW()');
      res.json({
        status: 'ok',
        timestamp: result.rows[0].now,
      });
    } catch {
      res.status(503).json({
        status: 'error',
        error: 'Database connection failed',
      });
    }
  });

  const notFoundHandler: RequestHandler = (_req, res) => {
    res.status(404).json({ error: 'Not found', code: 'NOT_FOUND' });
  };

  const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
    if (res.headersSent) {
      next(err);
      return;
    }

    // express.json() присылает SyntaxError — клиенту уходит стабильный код.
    // Клиент показывает ошибку по стабильному коду, а не по тексту сервера.
    if (
      err instanceof SyntaxError &&
      (err as { type?: unknown }).type === 'entity.parse.failed'
    ) {
      return res.status(400).json({
        error: 'Invalid JSON body',
        code: 'VALIDATION_ERROR',
      });
    }

    const status =
      typeof (err as { status?: unknown }).status === 'number'
        ? (err as { status: number }).status
        : 500;

    if (status >= 500) {
      console.error('[error]', err);
    }

    return res.status(status).json({
      error:
        status >= 500
          ? 'Internal server error'
          : err instanceof Error
            ? err.message
            : 'Request failed',
      code: status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR',
    });
  };

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
