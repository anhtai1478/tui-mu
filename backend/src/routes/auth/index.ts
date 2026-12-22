import { Router } from 'express';
import { createAuthMiddleware } from '../../middleware/auth.js';
import { createRegisterAccountHandler } from './register-account.js';
import { createLoginAccountHandler } from './login-account.js';
import { createGetCurrentUserHandler } from './get-current-user.js';
import type { DatabaseContext } from '../../types.js';

export function createAuthRoutes(database: DatabaseContext): Router {
  const router = Router();
  const authMiddleware = createAuthMiddleware(database.service);

  router.post('/register', createRegisterAccountHandler(database));
  router.post('/login', createLoginAccountHandler(database));
  router.get('/me', authMiddleware, createGetCurrentUserHandler(database));

  return router;
}

