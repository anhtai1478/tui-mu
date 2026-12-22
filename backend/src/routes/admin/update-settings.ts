import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { DatabaseContext } from '../../types.js';

const settingsSchema = z.object({
  bagCost: z.number().min(0).max(100000).optional(),
  dailyReward: z.number().min(0).max(100000).optional(),
  rarityRates: z
    .object({
      common: z.number().min(0).max(100),
      rare: z.number().min(0).max(100),
      epic: z.number().min(0).max(100),
      secret: z.number().min(0).max(100),
    })
    .refine(
      (r) => Math.abs(r.common + r.rare + r.epic + r.secret - 100) < 0.01,
      'Tổng tỷ lệ 4 bậc phải đúng bằng 100%.'
    )
    .optional(),
});

export function createUpdateSettingsHandler({ service }: DatabaseContext) {
  return async function updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = settingsSchema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Cấu hình chưa hợp lệ.' });
        return;
      }
      const settings = await service.updateSettings(parsed.data);
      res.json({ settings });
    } catch (err) {
      next(err);
    }
  };
}

