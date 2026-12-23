import { Router } from 'express';
import { createAuthMiddleware } from '../../middleware/auth.js';
import { requireAdmin } from '../../middleware/require-admin.js';
import { createListUsersHandler } from './list-users.js';
import { createAdjustUserCoinsHandler } from './adjust-user-coins.js';
import { createListCoinTransactionsHandler } from './list-coin-transactions.js';
import { createUpdateUserRoleHandler } from './update-user-role.js';
import { createCreateItemHandler } from './create-item.js';
import { createUpdateItemHandler } from './update-item.js';
import { createDeleteItemHandler } from './delete-item.js';
import { createUpdateSettingsHandler } from './update-settings.js';
import type { DatabaseContext } from '../../types.js';

export function createAdminRoutes(database: DatabaseContext): Router {
  const router = Router();
  const authMiddleware = createAuthMiddleware(database.service);

  router.use(authMiddleware, requireAdmin);

  router.get('/users', createListUsersHandler(database));
  router.post('/users/:id/coins', createAdjustUserCoinsHandler(database));
  router.get('/transactions', createListCoinTransactionsHandler(database));
  router.patch('/users/:id/role', createUpdateUserRoleHandler(database));

  router.post('/items', createCreateItemHandler(database));
  router.patch('/items/:id', createUpdateItemHandler(database));
  router.delete('/items/:id', createDeleteItemHandler(database));

  router.patch('/settings', createUpdateSettingsHandler(database));

  return router;
}

