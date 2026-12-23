import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JWT_SECRET } from '../env.js';
import {
  DEFAULT_ITEMS,
  DEFAULT_SETTINGS,
  INITIAL_COINS,
  MAX_HISTORY,
  RARITY_META,
  getBagTypeById,
  getBagTypesWithSettings,
  rollFromItems,
  slugifyId,
} from '../data/catalog.js';
import type {
  AdminUserSummary,
  AuthUser,
  BagInventoryMap,
  BuyBagResult,
  CatalogItem,
  CatalogPayload,
  CheckinResult,
  CoinTransaction,
  CreateItemInput,
  DatabaseService,
  GameSettings,
  GameStatePayload,
  HistoryEntry,
  HttpError,
  InventoryMap,
  LoginResult,
  OpenBagResult,
  RegisterResult,
  UpdateItemInput,
  UserProfile,
  UserRole,
} from '../types.js';

interface StoredUser {
  id: string;
  email: string;
  passwordHash: string;
  display_name: string;
  role: UserRole;
  coins: number;
  last_checkin_date: string | null;
  created_at: string;
}

interface LocalDbSchema {
  users: StoredUser[];
  inventory: Record<string, InventoryMap>;
  bagInventory: Record<string, BagInventoryMap>;
  history: Record<string, HistoryEntry[]>;
  coinTransactions: CoinTransaction[];
  items: CatalogItem[];
  settings: GameSettings;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../../data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

export const DEFAULT_ADMIN_EMAIL = 'admin@tuimu.local';
export const DEFAULT_ADMIN_PASSWORD = process.env.DEFAULT_ADMIN_PASSWORD || 'admin123';

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = String(storedHash || '').split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function signToken(payload: { sub: string; email: string; displayName: string; role: UserRole }): string {
  const body = Buffer.from(
    JSON.stringify({
      ...payload,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 30,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function decodeAndVerifyToken(token: string): { sub: string } | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      sub?: string;
      exp?: number;
    };
    if (!payload.sub || !payload.exp || Date.now() > payload.exp) return null;
    return { sub: payload.sub };
  } catch {
    return null;
  }
}

function cloneDefaultItems(): CatalogItem[] {
  return DEFAULT_ITEMS.map((item) => ({ ...item }));
}

function cloneDefaultSettings(): GameSettings {
  return {
    bagCost: DEFAULT_SETTINGS.bagCost,
    dailyReward: DEFAULT_SETTINGS.dailyReward,
    rarityRates: { ...DEFAULT_SETTINGS.rarityRates },
  };
}

function normalizeRole(raw: unknown): UserRole {
  return raw === 0 || raw === '0' || raw === 'admin' ? 0 : 2;
}

function normalizeDb(parsed: Partial<LocalDbSchema>): { db: LocalDbSchema; dirty: boolean } {
  let dirty = false;
  const users = Array.isArray(parsed.users) ? parsed.users : [];
  users.forEach((u) => {
    const nextRole = normalizeRole(u.role);
    if (u.role !== nextRole) {
      u.role = nextRole;
      dirty = true;
    }
  });

  if (!users.some((u) => u.email === DEFAULT_ADMIN_EMAIL)) {
    users.unshift({
      id: crypto.randomUUID(),
      email: DEFAULT_ADMIN_EMAIL,
      passwordHash: hashPassword(DEFAULT_ADMIN_PASSWORD),
      display_name: 'Admin Túi Mù',
      role: 0,
      coins: 9999,
      last_checkin_date: null,
      created_at: new Date().toISOString(),
    });
    dirty = true;
  }

  const inventory = parsed.inventory && typeof parsed.inventory === 'object' ? parsed.inventory : {};
  const bagInventory =
    parsed.bagInventory && typeof parsed.bagInventory === 'object' ? parsed.bagInventory : {};
  const history = parsed.history && typeof parsed.history === 'object' ? parsed.history : {};

  let items = Array.isArray(parsed.items) && parsed.items.length > 0 ? parsed.items : null;
  if (!items) {
    items = cloneDefaultItems();
    dirty = true;
  } else {
    for (const def of DEFAULT_ITEMS) {
      const existing = items.find((it) => it.id === def.id);
      if (!existing) {
        items.push({ ...def });
        dirty = true;
      } else {
        if (existing.kind !== 'card') {
          existing.kind = 'card';
          dirty = true;
        }
        if (def.imageUrl && existing.imageUrl !== def.imageUrl) {
          existing.imageUrl = def.imageUrl;
          dirty = true;
        }
      }
    }
  }

  let settings = parsed.settings;
  if (!settings || typeof settings.bagCost !== 'number' || !settings.rarityRates) {
    settings = cloneDefaultSettings();
    dirty = true;
  }

  const coinTransactions = Array.isArray(parsed.coinTransactions) ? parsed.coinTransactions : [];
  if (!Array.isArray(parsed.coinTransactions)) {
    dirty = true;
  }

  return {
    db: { users, inventory, bagInventory, history, coinTransactions, items, settings },
    dirty,
  };
}

async function readDb(): Promise<LocalDbSchema> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  let parsed: Partial<LocalDbSchema> = {};
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    parsed = JSON.parse(raw) as Partial<LocalDbSchema>;
  } catch {
    parsed = {};
  }
  const { db, dirty } = normalizeDb(parsed);
  if (dirty) await writeDb(db);
  return db;
}

async function writeDb(db: LocalDbSchema): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function toPublicProfile(user: StoredUser): UserProfile {
  return {
    id: user.id,
    email: user.email,
    display_name: user.display_name,
    role: normalizeRole(user.role),
    coins: user.coins,
    last_checkin_date: user.last_checkin_date || null,
  };
}

function createHttpError(status: number, message: string): HttpError {
  const err: HttpError = new Error(message);
  err.status = status;
  return err;
}

export const localDbService: DatabaseService = {
  async register({ email, password, displayName }): Promise<RegisterResult> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = (displayName || '').trim() || cleanEmail.split('@')[0] || 'Người chơi';

    const db = await readDb();
    if (db.users.some((u) => u.email === cleanEmail)) {
      throw createHttpError(409, 'Email này đã được đăng ký rồi.');
    }

    const user: StoredUser = {
      id: crypto.randomUUID(),
      email: cleanEmail,
      passwordHash: hashPassword(password),
      display_name: cleanName,
      role: 2,
      coins: INITIAL_COINS,
      last_checkin_date: null,
      created_at: new Date().toISOString(),
    };

    db.users.push(user);
    db.inventory[user.id] = {};
    db.bagInventory[user.id] = {};
    db.history[user.id] = [];
    await writeDb(db);

    const token = signToken({
      sub: user.id,
      email: user.email,
      displayName: user.display_name,
      role: user.role,
    });
    return {
      token,
      user: { id: user.id, email: user.email, displayName: user.display_name, role: user.role },
      profile: toPublicProfile(user),
      inventory: {},
      bagInventory: {},
      history: [],
      needsEmailConfirm: false,
    };
  },

  async login({ email, password }): Promise<LoginResult> {
    const cleanEmail = email.trim().toLowerCase();
    const db = await readDb();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw createHttpError(401, 'Email hoặc mật khẩu không đúng.');
    }

    const token = signToken({
      sub: user.id,
      email: user.email,
      displayName: user.display_name,
      role: user.role,
    });
    return {
      token,
      user: { id: user.id, email: user.email, displayName: user.display_name, role: user.role },
      profile: toPublicProfile(user),
      inventory: db.inventory[user.id] || {},
      bagInventory: db.bagInventory[user.id] || {},
      history: (db.history[user.id] || []).slice(0, MAX_HISTORY),
    };
  },

  async verifyToken(token: string): Promise<AuthUser | null> {
    const payload = decodeAndVerifyToken(token);
    if (!payload) return null;
    const db = await readDb();
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user) return null;
    return { id: user.id, email: user.email, displayName: user.display_name, role: user.role };
  },

  async getGameState(userId: string): Promise<GameStatePayload> {
    const db = await readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw createHttpError(404, 'Không tìm thấy tài khoản.');
    return {
      profile: toPublicProfile(user),
      inventory: db.inventory[userId] || {},
      bagInventory: db.bagInventory[userId] || {},
      history: (db.history[userId] || []).slice(0, MAX_HISTORY),
    };
  },

  async buyBag(userId: string, { bagTypeId, quantity }): Promise<BuyBagResult> {
    const db = await readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw createHttpError(404, 'Không tìm thấy tài khoản.');

    const bagType = getBagTypeById(bagTypeId, db.settings);
    const totalCost = bagType.price * quantity;
    if (user.coins < totalCost) {
      throw createHttpError(
        400,
        `Không đủ xu (cần ${totalCost} xu để mua ${quantity} ${bagType.name}).`
      );
    }

    user.coins -= totalCost;
    const userBags: BagInventoryMap = { ...(db.bagInventory[userId] || {}) };
    userBags[bagType.id] = (userBags[bagType.id] || 0) + quantity;
    db.bagInventory[userId] = userBags;
    await writeDb(db);

    return {
      bagTypeId: bagType.id,
      quantity,
      totalCost,
      coins: user.coins,
      profile: toPublicProfile(user),
      bagInventory: userBags,
    };
  },

  async openBag(userId: string, _authUser?: AuthUser, options?: { bagTypeId?: string }): Promise<OpenBagResult> {
    const db = await readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw createHttpError(404, 'Không tìm thấy tài khoản.');

    const bagType = getBagTypeById(options?.bagTypeId, db.settings);
    const userBags: BagInventoryMap = { ...(db.bagInventory[userId] || {}) };
    const ownedBagCount = userBags[bagType.id] || 0;
    const usedOwnedBag = ownedBagCount > 0;

    if (usedOwnedBag) {
      userBags[bagType.id] = ownedBagCount - 1;
      if (userBags[bagType.id] <= 0) delete userBags[bagType.id];
    } else {
      if (user.coins < bagType.price) {
        throw createHttpError(
          400,
          `Không đủ xu (cần ${bagType.price} xu) và chưa có "${bagType.name}" trong kho.`
        );
      }
      user.coins -= bagType.price;
    }

    const charm = rollFromItems(db.items, bagType.rarityRates, bagType.preferKind, bagType.preferSeries);
    const inv = db.inventory[userId] || {};
    const hist = Array.isArray(db.history[userId]) ? db.history[userId] : [];
    const existing = inv[charm.id];
    const isDuplicate = Boolean(existing);
    const refundCoins = isDuplicate ? RARITY_META[charm.rarity].refundCoins : 0;
    const nextCoins = Math.max(0, user.coins + refundCoins);
    const nowIso = new Date().toISOString();
    const quantity = isDuplicate ? existing.quantity + 1 : 1;

    user.coins = nextCoins;
    inv[charm.id] = {
      quantity,
      firstObtainedAt: existing ? existing.firstObtainedAt : nowIso,
    };
    const record: HistoryEntry = {
      id: crypto.randomUUID(),
      charmId: charm.id,
      rarity: charm.rarity,
      isDuplicate,
      refundCoins,
      openedAt: nowIso,
    };
    hist.unshift(record);

    db.bagInventory[userId] = userBags;
    db.inventory[userId] = inv;
    db.history[userId] = hist.slice(0, MAX_HISTORY);
    await writeDb(db);

    return {
      bagTypeId: bagType.id,
      usedOwnedBag,
      charmId: charm.id,
      rarity: charm.rarity,
      isDuplicate,
      refundCoins,
      coins: nextCoins,
      quantity,
      profile: toPublicProfile(user),
      inventory: inv,
      bagInventory: userBags,
      history: db.history[userId],
    };
  },

  async claimDailyCheckin(userId: string): Promise<CheckinResult> {
    const db = await readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw createHttpError(404, 'Không tìm thấy tài khoản.');

    const today = getTodayDateString();
    if (user.last_checkin_date === today) {
      return {
        ok: false,
        message: 'Hôm nay bạn đã điểm danh rồi. Quay lại vào ngày mai nhé.',
        profile: toPublicProfile(user),
      };
    }

    const reward = db.settings.dailyReward;
    user.coins += reward;
    user.last_checkin_date = today;
    await writeDb(db);

    return {
      ok: true,
      reward,
      coins: user.coins,
      profile: toPublicProfile(user),
    };
  },

  async getCatalog(): Promise<CatalogPayload> {
    const db = await readDb();
    return {
      items: db.items,
      bagTypes: getBagTypesWithSettings(db.settings),
      settings: db.settings,
    };
  },

  async listUsers(): Promise<AdminUserSummary[]> {
    const db = await readDb();
    return db.users.map((u) => ({
      ...toPublicProfile(u),
      ownedCount: Object.keys(db.inventory[u.id] || {}).length,
      createdAt: u.created_at,
    }));
  },

  async adjustUserCoins(
    userId: string,
    input: { mode: 'add' | 'set'; amount: number; note?: string },
    actor?: AuthUser
  ): Promise<UserProfile> {
    const db = await readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw createHttpError(404, 'Không tìm thấy người chơi.');
    const balanceBefore = user.coins;
    const roundedAmount = Math.round(input.amount);
    const balanceAfter =
      input.mode === 'set'
        ? Math.max(0, roundedAmount)
        : Math.max(0, user.coins + roundedAmount);
    user.coins = balanceAfter;

    const tx: CoinTransaction = {
      id: crypto.randomUUID(),
      actorId: actor?.id ?? null,
      actorName: actor?.displayName || 'Admin',
      actorEmail: actor?.email || '',
      targetUserId: user.id,
      targetName: user.display_name,
      targetEmail: user.email,
      mode: input.mode,
      amount: roundedAmount,
      balanceBefore,
      balanceAfter,
      note: (input.note || '').trim(),
      createdAt: new Date().toISOString(),
    };
    db.coinTransactions.unshift(tx);
    db.coinTransactions = db.coinTransactions.slice(0, 200);

    await writeDb(db);
    return toPublicProfile(user);
  },

  async listCoinTransactions(limit = 100): Promise<CoinTransaction[]> {
    const db = await readDb();
    return db.coinTransactions.slice(0, limit);
  },

  async updateUserRole(userId: string, role: UserRole): Promise<UserProfile> {
    const db = await readDb();
    const user = db.users.find((u) => u.id === userId);
    if (!user) throw createHttpError(404, 'Không tìm thấy người chơi.');
    user.role = role;
    await writeDb(db);
    return toPublicProfile(user);
  },

  async createItem(input: CreateItemInput): Promise<CatalogItem> {
    const db = await readDb();
    const id = input.id?.trim() || slugifyId(input.name);
    if (db.items.some((item) => item.id === id)) {
      throw createHttpError(409, 'Mã vật phẩm này đã tồn tại.');
    }
    const newItem: CatalogItem = {
      id,
      name: input.name.trim(),
      kind: input.kind,
      species: input.kind === 'card' ? 'card' : input.species,
      rarity: input.rarity,
      series: input.series?.trim() || 'Series 01',
      primary: input.primary,
      secondary: input.secondary,
      accent: input.accent,
      cheek: input.cheek || '#EE9E9A',
      description: input.description?.trim() || 'Vật phẩm đặc biệt do Admin thêm mới.',
      imageUrl: input.imageUrl?.trim() || undefined,
      active: input.active ?? true,
    };
    db.items.push(newItem);
    await writeDb(db);
    return newItem;
  },

  async updateItem(itemId: string, input: UpdateItemInput): Promise<CatalogItem> {
    const db = await readDb();
    const idx = db.items.findIndex((item) => item.id === itemId);
    if (idx === -1) throw createHttpError(404, 'Không tìm thấy vật phẩm.');
    const existing = db.items[idx];
    const nextKind = input.kind ?? existing.kind;
    const updated: CatalogItem = {
      ...existing,
      ...input,
      id: existing.id,
      kind: nextKind,
      species: nextKind === 'card' ? 'card' : input.species ?? existing.species,
    };
    db.items[idx] = updated;
    await writeDb(db);
    return updated;
  },

  async deleteItem(itemId: string): Promise<{ deletedId: string }> {
    const db = await readDb();
    if (db.items.length <= 1) {
      throw createHttpError(400, 'Phải giữ lại ít nhất 1 vật phẩm trong danh sách.');
    }
    const idx = db.items.findIndex((item) => item.id === itemId);
    if (idx === -1) throw createHttpError(404, 'Không tìm thấy vật phẩm.');
    db.items.splice(idx, 1);
    await writeDb(db);
    return { deletedId: itemId };
  },

  async updateSettings(input: Partial<GameSettings>): Promise<GameSettings> {
    const db = await readDb();
    db.settings = {
      bagCost: input.bagCost !== undefined ? Math.max(0, Math.round(input.bagCost)) : db.settings.bagCost,
      dailyReward:
        input.dailyReward !== undefined
          ? Math.max(0, Math.round(input.dailyReward))
          : db.settings.dailyReward,
      rarityRates: input.rarityRates
        ? {
            common: Number(input.rarityRates.common),
            rare: Number(input.rarityRates.rare),
            epic: Number(input.rarityRates.epic),
            secret: Number(input.rarityRates.secret),
          }
        : db.settings.rarityRates,
    };
    await writeDb(db);
    return db.settings;
  },
};
