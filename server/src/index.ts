import { createApp } from './app';
import { config } from './config/env';
import { pool } from './config/db';

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`Сервер запущен на http://localhost:${config.port}`);
});

pool
  .query('SELECT 1')
  .then(() => console.log('Соединение с PostgreSQL установлено'))
  .catch((error) => {
    console.error('Не удалось подключиться к PostgreSQL:', error.message);
  });

async function shutdown(signal: string) {
  console.log(`Получен ${signal}, останавливаем сервер...`);

  // Keep-alive соединения не должны задерживать остановку.
  server.closeAllConnections();

  server.close(async () => {
    try {
      await pool.end();
      process.exit(0);
    } catch (error) {
      console.error('Ошибка при закрытии подключения к PostgreSQL:', error);
      process.exit(1);
    }
  });

  // Не ждём зависшее соединение бесконечно.
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
