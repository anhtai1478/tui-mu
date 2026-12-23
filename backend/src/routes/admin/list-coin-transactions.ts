import type { NextFunction, Request, Response } from 'express';
import type { DatabaseContext } from '../../types.js';

export function createListCoinTransactionsHandler({ service }: DatabaseContext) {
  return async function listCoinTransactions(req: Request, res: Response, next: NextFunction) {
    try {
      const rawLimit = Number(req.query.limit);
      const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(200, Math.floor(rawLimit)) : 100;
      const transactions = await service.listCoinTransactions(limit);
      res.json({ transactions });
    } catch (err) {
      next(err);
    }
  };
}

