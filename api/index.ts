import type { Express } from 'express';
import { createApp } from '../backend/src/app.js';
import { createDatabase } from '../backend/src/db.js';
import { loadBackendEnv } from '../backend/src/env.js';

let cachedApp: Express | null = null;

function getApp(): Express {
  if (cachedApp) return cachedApp;
  loadBackendEnv();
  const database = createDatabase();
  cachedApp = createApp(database);
  return cachedApp;
}

export default function handler(req: unknown, res: { status: (code: number) => { json: (body: unknown) => void } }) {
  try {
    const app = getApp();
    return (app as unknown as (r: unknown, s: unknown) => unknown)(req, res);
  } catch (err) {
    console.error('Vercel API init error:', err);
    res.status(500).json({ error: 'Lỗi khởi tạo hệ thống nội bộ.' });
  }
}

