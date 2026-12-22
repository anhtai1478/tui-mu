import type { NextFunction, Request, Response } from 'express';
import type { DatabaseContext } from '../../types.js';

export function createListUsersHandler({ service }: DatabaseContext) {
  return async function listUsers(_req: Request, res: Response, next: NextFunction) {
    try {
      const users = await service.listUsers();
      res.json({ users });
    } catch (err) {
      next(err);
    }
  };
}

