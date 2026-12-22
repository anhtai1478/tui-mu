import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { DatabaseContext } from '../../types.js';

const buyBagSchema = z.object({
  bagTypeId: z.string().trim().min(1, 'Thiếu loại túi mù.'),
  quantity: z.number().int().min(1).max(20).default(1),
});

export function createBuyBlindBagHandler({ service, storageMode }: DatabaseContext) {
  return async function buyBlindBag(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = buyBagSchema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu chưa hợp lệ.' });
        return;
      }
      const user = req.authUser!;
      const result = await service.buyBag(user.id, parsed.data, user);
      res.json({ ...result, storageMode });
    } catch (err) {
      next(err);
    }
  };
}

