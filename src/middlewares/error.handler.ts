import type { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger.js';

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  // 既知のZodエラーを優先判定
  const isZod = !!(err?.issues && Array.isArray(err.issues));
  if (isZod) {
    const details = err.issues.map((i: any) => ({
      path: Array.isArray(i.path) ? i.path.join('.') : String(i.path ?? ''),
      message: i.message,
    }));
    return res.status(400).json({ error: 'validation', details });
  }

  const status = Number(err?.status || err?.statusCode || 500);
  const code = String(err?.code || '');
  const path = req.path;

  // ログ（機微は logger.ts 側でredact） 
  const level = status >= 500 ? 'error' : 'warn';
  (logger as any)[level]({ status, code, path, err }, 'request failed');

  // 401 は固定・無情報（候補/ヒント禁止）。/auth/login失敗もここで統一。:contentReference[oaicite:13]{index=13} :contentReference[oaicite:14]{index=14}
  if (status === 401) return res.status(401).json({ error: 'not_found' });

  if (status === 429) return res.status(429).json({ error: 'too_many_requests' });

  if (status >= 400 && status < 500) {
    return res.status(status).json({ error: 'bad_request' });
  }

  // 5xxは詳細秘匿
  return res.status(500).json({ error: 'internal_error' });
}
