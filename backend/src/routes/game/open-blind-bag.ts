import type { NextFunction, Request, Response } from 'express';
import type { DatabaseContext } from '../../types.js';

export function createOpenBlindBagHandler({ service, storageMode }: DatabaseContext) {
  return async function openBlindBag(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.authUser!;
      const bagTypeId =
        typeof req.body?.bagTypeId === 'string' && req.body.bagTypeId.trim()
          ? req.body.bagTypeId.trim()
          : undefined;
      const result = await service.openBag(user.id, user, { bagTypeId });
      res.json({ ...result, storageMode });
    } catch (err) {
      next(err);
    }
  };
}
