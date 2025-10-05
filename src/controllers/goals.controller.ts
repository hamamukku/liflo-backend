import type { Request, Response, NextFunction } from 'express';
import * as svc from '../services/goals.service.js';

type Authed = Request & { user?: { id: string } };

export async function list(req: Authed, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id as string;
    const data = await svc.list(userId);
    res.status(200).json(data);        // 既存I/F維持（配列で返却）
  } catch (err) {
    next(err);
  }
}

export async function create(req: Authed, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id as string;
    const dto = req.body as { content: string };
    const data = await svc.create(userId, dto);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}

export async function update(req: Authed, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id as string;
    const id = req.params.id;
    const patch = req.body as { content?: string; status?: 'active' | 1000 | 999; reasonU?: string };
    const data = await svc.update(userId, id, patch);
    res.status(200).json(data);
  } catch (err) {
    next(err);
  }
}
