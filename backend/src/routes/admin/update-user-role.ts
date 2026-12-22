import type { NextFunction, Request, Response } from 'express';
import { z } from 'zod';
import type { DatabaseContext } from '../../types.js';

const roleSchema = z.object({
  role: z.union([z.literal(0), z.literal(2)]),
});

export function createUpdateUserRoleHandler({ service }: DatabaseContext) {
  return async function updateUserRole(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = roleSchema.safeParse(req.body || {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Quyền không hợp lệ (chỉ nhận 0 = Admin hoặc 2 = User).' });
        return;
      }
      const userId = String(req.params.id || '');
      const profile = await service.updateUserRole(userId, parsed.data.role);
      res.json({ profile });
    } catch (err) {
      next(err);
    }
  };
}

