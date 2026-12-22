import { Router } from 'express';
import { createGetCatalogHandler } from './get-catalog.js';
import type { DatabaseContext } from '../../types.js';

export function createCatalogRoutes(database: DatabaseContext): Router {
  const router = Router();
  router.get('/', createGetCatalogHandler(database));
  return router;
}

