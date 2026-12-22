import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { DatabaseContext } from '../../types.js';

const registerSchema = z.object({
  email: z.string().trim().email('Địa chỉ email chưa hợp lệ.'),
  password: z.string().min(6, 'Mật khẩu cần ít nhất 6 ký tự.'),
  displayName: z.string().trim().max(40, 'Tên hiển thị tối đa 40 ký tự.').optional(),
});

export function createRegisterAccountHandler({ service, storageMode }: DatabaseContext) {
  return async function registerAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = registerSchema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dữ liệu chưa hợp lệ.' });
        return;
      }
      const result = await service.register(parsed.data);
      res.status(201).json({ ...result, storageMode });
    } catch (err) {
      next(err);
    }
  };
}

