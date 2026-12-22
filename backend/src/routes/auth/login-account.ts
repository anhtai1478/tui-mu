import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { DatabaseContext } from '../../types.js';

const loginSchema = z.object({
  email: z.string().trim().email('Địa chỉ email chưa hợp lệ.'),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.'),
});

export function createLoginAccountHandler({ service, storageMode }: DatabaseContext) {
  return async function loginAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = loginSchema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu chưa hợp lệ.' });
        return;
      }
      const result = await service.login(parsed.data);
      res.json({ ...result, storageMode });
    } catch (err) {
      next(err);
    }
  };
}

