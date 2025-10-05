import type { Request, Response, NextFunction } from 'express';
import * as svc from '../services/records.service.js';

type Authed = Request & { user?: { id: string } };
type CS = 1|2|3|4|5|6|7;
type CreateRecordDto = { goalId: string; date: string; challengeU: CS; skillU: CS; reasonU?: string };

export async function create(req: Authed, res: Response, next: NextFunction) {
  try {
    const userId = req.user?.id as string;
    const dto = req.body as CreateRecordDto;
    const data = await svc.create(userId, dto);
    res.status(201).json(data);
  } catch (err) {
    next(err);
  }
}
