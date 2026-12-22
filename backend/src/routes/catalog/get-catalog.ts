import type { NextFunction, Request, Response } from 'express';
import type { DatabaseContext } from '../../types.js';

export function createGetCatalogHandler({ service, storageMode }: DatabaseContext) {
  return async function getCatalog(_req: Request, res: Response, next: NextFunction) {
    try {
      const catalog = await service.getCatalog();
      res.json({ ...catalog, storageMode });
    } catch (err) {
      next(err);
    }
  };
}

