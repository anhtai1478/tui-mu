import type { NextFunction, Request, Response } from 'express';
import type { DatabaseContext } from '../../types.js';

export function createGetCurrentUserHandler({ service, storageMode }: DatabaseContext) {
  return async function getCurrentUser(req: Request, res: Response, next: NextFunction) {
    try {
      const user = req.authUser!;
      const state = await service.getGameState(user.id, user);
      res.json({ user, ...state, storageMode });
    } catch (err) {
      next(err);
    }
  };
}

