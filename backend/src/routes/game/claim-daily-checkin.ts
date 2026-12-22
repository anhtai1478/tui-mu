import type { NextFunction, Request, Response } from 'express';
import type { DatabaseContext } from '../../types.js';

export function createClaimDailyCheckinHandler({ service, storageMode }: DatabaseContext) {
  return async function claimDailyCheckin(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.authUser!;
      const result = await service.claimDailyCheckin(user.id, user);
      res.json({ ...result, storageMode });
    } catch (err) {
      next(err);
    }
  };
}

