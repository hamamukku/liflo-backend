// Centralized, typed environment loader (ESM / NodeNext)
export const env = {
  // server
  PORT: process.env.PORT || '8787',
  NODE_ENV: process.env.NODE_ENV || 'development',
  LOG_LEVEL: process.env.LOG_LEVEL || 'info',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:5173',

  // providers (Memory=既定 → envで切替)
  DB_PROVIDER: (process.env.DB_PROVIDER || 'memory') as 'memory' | 'firestore' | 'postgres' | 'sqlite',
  AI_PROVIDER: (process.env.AI_PROVIDER || 'mock') as 'mock' | 'openai',

  // database / prisma
  DATABASE_URL: process.env.DATABASE_URL,

  // firebase (optional)
  FIREBASE_PROJECT_ID: process.env.FIREBASE_PROJECT_ID,
  FIREBASE_CLIENT_EMAIL: process.env.FIREBASE_CLIENT_EMAIL,
  // .envの\ n改行を実改行へ
  FIREBASE_PRIVATE_KEY: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),

  // crypto (DoDに沿う推奨既定値)
  ARGON2_MEMORY: Number(process.env.ARGON2_MEMORY || 19456),
  ARGON2_ITERATIONS: Number(process.env.ARGON2_ITERATIONS || 2),
  ARGON2_PARALLELISM: Number(process.env.ARGON2_PARALLELISM || 1),

  // ai
  OPENAI_API_KEY: process.env.OPENAI_API_KEY,

  // rate limit（運用パラメタ）
  RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX || 60),
  RATE_LIMIT_WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS || 60_000),
} as const;

export const isProd = env.NODE_ENV === 'production';
export const isDev = !isProd;
export const corsOrigins = (env.CORS_ORIGIN || '')
  .split(',')
  .map(s => s.trim())
  .filter(Boolean);
