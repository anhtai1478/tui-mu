import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import { createAuthRoutes } from './routes/auth/index.js';
import { createGameRoutes } from './routes/game/index.js';
import { createCatalogRoutes } from './routes/catalog/index.js';
import { createAdminRoutes } from './routes/admin/index.js';
import type { DatabaseContext, HttpError } from './types.js';

export function createApp(database: DatabaseContext): Express {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      storageMode: database.storageMode,
      service: 'tui-mu-3d-api',
    });
  });

  app.use('/api/catalog', createCatalogRoutes(database));
  app.use('/api/auth', createAuthRoutes(database));
  app.use('/api/game', createGameRoutes(database));
  app.use('/api/admin', createAdminRoutes(database));

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Không tìm thấy endpoint API.' });
  });

  app.use((err: HttpError, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || 500;
    if (status >= 500) {
      console.error('[API Error]', err);
    }
    res.status(status).json({
      error: err.message || 'Lỗi máy chủ nội bộ.',
    });
  });

  return app;
}
