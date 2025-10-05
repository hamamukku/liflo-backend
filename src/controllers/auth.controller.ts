import type { Request, Response, NextFunction } from 'express';
import * as svc from '../services/auth.service.js';

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { nickname, pin } = req.body as { nickname: string; pin: string };
    const out = await svc.login(nickname, pin);
    res.status(200).json(out);
  } catch (err) {
    next(err);
  }
}

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { nickname, pin } = req.body as { nickname: string; pin: string };
    const out = await svc.register(nickname, pin);
    res.status(201).json(out);
  } catch (err) {
    next(err);
  }
}
