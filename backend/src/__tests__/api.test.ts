import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Express } from 'express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import {
  DEFAULT_ADMIN_EMAIL,
  DEFAULT_ADMIN_PASSWORD,
  localDbService,
} from '../services/localDbService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../../data');
const testEmail = `vitest-${Date.now()}@tuimu.local`;
let app: Express;
let userToken = '';
let userId = '';
let adminToken = '';
let createdItemId = '';

beforeAll(async () => {
  await fs.rm(dataDir, { recursive: true, force: true });
  app = createApp({ storageMode: 'local-json', service: localDbService });
});

afterAll(async () => {
  await fs.rm(dataDir, { recursive: true, force: true });
});

describe('Túi Mù 3D Backend API + Admin RBAC', () => {
  it('GET /api/health & /api/catalog return defaults', async () => {
    const h = await request(app).get('/api/health');
    expect(h.status).toBe(200);
    expect(h.body.ok).toBe(true);

    const c = await request(app).get('/api/catalog');
    expect(c.status).toBe(200);
    expect(c.body.items.length).toBeGreaterThanOrEqual(54);
    expect(c.body.bagTypes).toHaveLength(11);
    expect(
      [
        'bag-doraemon',
        'bag-dragonball',
        'bag-demonslayer',
        'bag-conan',
        'bag-naruto',
        'bag-onepiece',
        'bag-babythree',
      ].every((id) =>
        c.body.bagTypes.some((b: { id: string; packaging?: string }) => b.id === id && b.packaging === 'box')
      )
    ).toBe(true);
    expect(c.body.settings.bagCost).toBe(100);
  });

  it('POST /api/auth/register creates regular user with 500 coins and rejects invalid/duplicate', async () => {
    const bad = await request(app)
      .post('/api/auth/register')
      .send({ email: 'bad', password: '123' });
    expect(bad.status).toBe(400);

    const res = await request(app).post('/api/auth/register').send({
      email: testEmail,
      password: 'password123',
      displayName: 'Người chơi Test',
    });
    expect(res.status).toBe(201);
    expect(res.body.profile.coins).toBe(500);
    expect(res.body.profile.role).toBe(2);
    userToken = res.body.token as string;
    userId = res.body.user.id as string;

    const dup = await request(app)
      .post('/api/auth/register')
      .send({ email: testEmail, password: 'password123' });
    expect(dup.status).toBe(409);
  });

  it('Regular user is forbidden (403) from /api/admin/*', async () => {
    const res = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(403);
  });

  it('Admin can login with seeded account', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: DEFAULT_ADMIN_EMAIL, password: DEFAULT_ADMIN_PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe(0);
    adminToken = res.body.token as string;
  });

  it('Admin can add a 3D card item, edit coins and update game settings', async () => {
    const itemRes = await request(app)
      .post('/api/admin/items')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Thẻ Gấu Hoàng Kim',
        kind: 'card',
        species: 'card',
        rarity: 'secret',
        primary: '#E8B838',
        secondary: '#FFF4C8',
        accent: '#D97B38',
        description: 'Thẻ bài lấp lánh do Admin thêm mới.',
      });
    expect(itemRes.status).toBe(201);
    createdItemId = itemRes.body.item.id as string;

    const coinsRes = await request(app)
      .post(`/api/admin/users/${userId}/coins`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ mode: 'add', amount: 1500, note: 'Test nap xu' });
    expect(coinsRes.status).toBe(200);
    expect(coinsRes.body.profile.coins).toBe(2000);

    const txRes = await request(app)
      .get('/api/admin/transactions')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(txRes.status).toBe(200);
    expect(txRes.body.transactions.length).toBeGreaterThanOrEqual(1);
    const latestTx = txRes.body.transactions[0] as {
      actorEmail: string;
      targetEmail: string;
      amount: number;
      balanceBefore: number;
      balanceAfter: number;
      note: string;
    };
    expect(latestTx.actorEmail).toBe(DEFAULT_ADMIN_EMAIL);
    expect(latestTx.targetEmail).toBe(testEmail);
    expect(latestTx.amount).toBe(1500);
    expect(latestTx.balanceBefore).toBe(500);
    expect(latestTx.balanceAfter).toBe(2000);
    expect(latestTx.note).toBe('Test nap xu');

    const settingsRes = await request(app)
      .patch('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        bagCost: 150,
        dailyReward: 400,
        rarityRates: { common: 50, rare: 30, epic: 15, secret: 5 },
      });
    expect(settingsRes.status).toBe(200);
    expect(settingsRes.body.settings.bagCost).toBe(150);

    const badRates = await request(app)
      .patch('/api/admin/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ rarityRates: { common: 50, rare: 50, epic: 10, secret: 10 } });
    expect(badRates.status).toBe(400);

    const catAfter = await request(app).get('/api/catalog');
    expect(catAfter.body.items.some((i: { id: string }) => i.id === createdItemId)).toBe(true);
    expect(catAfter.body.bagTypes).toHaveLength(11);
  });

  it('POST /api/game/buy-bag buys bags into inventory and opening consumes bag without double charge', async () => {
    const buy = await request(app)
      .post('/api/game/buy-bag')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ bagTypeId: 'bag-premium', quantity: 2 });
    expect(buy.status).toBe(200);
    expect(buy.body.totalCost).toBe(440);
    expect(buy.body.coins).toBe(1560);
    expect(buy.body.bagInventory['bag-premium']).toBe(2);

    const openOwned = await request(app)
      .post('/api/game/open')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ bagTypeId: 'bag-premium' });
    expect(openOwned.status).toBe(200);
    expect(openOwned.body.usedOwnedBag).toBe(true);
    expect(openOwned.body.coins).toBe(1560);
    expect(openOwned.body.bagInventory['bag-premium']).toBe(1);
  });

  it('POST /api/game/open respects admin bagCost (150) and saves history', async () => {
    const res = await request(app)
      .post('/api/game/open')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.status).toBe(200);
    expect(res.body.coins).toBe(1410);
    expect(res.body.history).toHaveLength(2);
  });

  it('POST /api/game/checkin grants admin dailyReward (400) once per day', async () => {
    const first = await request(app)
      .post('/api/game/checkin')
      .set('Authorization', `Bearer ${userToken}`);
    expect(first.status).toBe(200);
    expect(first.body.ok).toBe(true);
    expect(first.body.reward).toBe(400);
    expect(first.body.coins).toBe(1810);

    const second = await request(app)
      .post('/api/game/checkin')
      .set('Authorization', `Bearer ${userToken}`);
    expect(second.status).toBe(200);
    expect(second.body.ok).toBe(false);
  });
});
