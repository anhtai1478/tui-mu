import type { NextFunction, Request, Response } from 'express';
import type { DatabaseService } from '../types.js';

export function createAuthMiddleware(dbService: DatabaseService) {
  return async function authMiddleware(req: Request, res: Response, next: NextFunction) {
    try {
      const header = req.headers.authorization || '';
      if (!header.startsWith('Bearer ')) {
        res.status(401).json({ error: 'Bạn cần đăng nhập để thực hiện thao tác này.' });
        return;
      }
      const token = header.slice('Bearer '.length).trim();
      const user = await dbService.verifyToken(token);
      if (!user) {
        res.status(401).json({ error: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' });
        return;
      }
      req.authUser = user;
      next();
    } catch (err) {
      next(err);
    }
  };
}

