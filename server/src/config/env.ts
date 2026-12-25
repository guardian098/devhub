import path from 'path';
import dotenv from 'dotenv';

dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(
      `Missing required environment variable "${name}". Check server/.env (see .env.example).`,
    );
  }
  return value.trim();
}

function optionalNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;

  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`Environment variable "${name}" must be a positive integer.`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV || 'development';
const jwtSecret = required('JWT_SECRET');

if (jwtSecret.length < 16) {
  console.warn(
    '[config] JWT_SECRET is shorter than 16 characters. Use a long random value.',
  );
}

const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

export const config = {
  nodeEnv,
  isProduction: nodeEnv === 'production',
  port: optionalNumber('PORT', 5000),
  corsOrigins,
  jwtSecret,
  uploadsDir:
    process.env.UPLOADS_DIR || path.resolve(__dirname, '../../uploads'),
  db: {
    host: required('DB_HOST'),
    port: optionalNumber('DB_PORT', 5432),
    name: required('DB_NAME'),
    user: required('DB_USER'),
    password: process.env.DB_PASSWORD ?? '',
  },
};
