import type { NextFunction, Request, Response } from 'express';
import { createItemSchema } from './create-item.js';
import type { DatabaseContext } from '../../types.js';

const updateItemSchema = createItemSchema.omit({ id: true }).partial();

export function createUpdateItemHandler({ service }: DatabaseContext) {
  return async function updateItem(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = updateItemSchema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu chưa hợp lệ.' });
        return;
      }
      const itemId = String(req.params.id || '');
      const item = await service.updateItem(itemId, parsed.data);
      res.json({ item });
    } catch (err) {
      next(err);
    }
  };
}

