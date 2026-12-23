import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { DatabaseContext } from '../../types.js';

const adjustCoinsSchema = z.object({
  mode: z.enum(['add', 'set']).default('add'),
  amount: z.number().finite('Số xu không hợp lệ.'),
  note: z.string().trim().max(160, 'Ghi chú tối đa 160 ký tự.').optional(),
});

export function createAdjustUserCoinsHandler({ service }: DatabaseContext) {
  return async function adjustUserCoins(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = adjustCoinsSchema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu chưa hợp lệ.' });
        return;
      }
      const userId = String(req.params.id || '');
      const profile = await service.adjustUserCoins(userId, parsed.data, req.authUser);
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  };
}

