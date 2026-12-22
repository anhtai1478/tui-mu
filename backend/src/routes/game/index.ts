import { Router } from 'express';
import { createAuthMiddleware } from '../../middleware/auth.js';
import { createGetGameStateHandler } from './get-game-state.js';
import { createBuyBlindBagHandler } from './buy-blind-bag.js';
import { createOpenBlindBagHandler } from './open-blind-bag.js';
import { createClaimDailyCheckinHandler } from './claim-daily-checkin.js';
import type { DatabaseContext } from '../../types.js';

export function createGameRoutes(database: DatabaseContext): Router {
  const router = Router();
  const authMiddleware = createAuthMiddleware(database.service);

  router.use(authMiddleware);
  router.get('/state', createGetGameStateHandler(database));
  router.post('/buy-bag', createBuyBlindBagHandler(database));
  router.post('/open', createOpenBlindBagHandler(database));
  router.post('/checkin', createClaimDailyCheckinHandler(database));

  return router;
}
