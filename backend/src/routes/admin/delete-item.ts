import type { NextFunction, Request, Response } from 'express';
import type { DatabaseContext } from '../../types.js';

export function createDeleteItemHandler({ service }: DatabaseContext) {
  return async function deleteItem(req: Request, res: Response, next: NextFunction) {
    try {
      const itemId = String(req.params.id || '');
      const result = await service.deleteItem(itemId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  };
}

