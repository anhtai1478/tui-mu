import type { NextFunction, Request, Response } from 'express';

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.authUser) {
    res.status(401).json({ error: 'Bạn cần đăng nhập để thực hiện thao tác này.' });
    return;
  }
  if (req.authUser.role !== 0) {
    res.status(403).json({ error: 'Chỉ tài khoản Admin mới có quyền truy cập khu vực này.' });
    return;
  }
  next();
}

