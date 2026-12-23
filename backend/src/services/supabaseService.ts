import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY,
  SUPABASE_URL,
  isSupabaseBackendConfigured,
} from '../env.js';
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
  ItemKind,
  LoginResult,
  OpenBagResult,
  Rarity,
  RegisterResult,
  UpdateItemInput,
  UserProfile,
  UserRole,
} from '../types.js';

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createHttpError(status: number, message: string): HttpError {
  const err: HttpError = new Error(message);
  err.status = status;
  return err;
}

function translateAuthError(message = ''): string {
  const msg = message.toLowerCase();
  if (msg.includes('invalid login credentials')) return 'Email hoặc mật khẩu không đúng.';
  if (msg.includes('user already registered') || msg.includes('already been registered')) {
    return 'Email này đã được đăng ký rồi.';
  }
  if (msg.includes('password should be at least')) return 'Mật khẩu cần ít nhất 6 ký tự.';
  if (msg.includes('invalid email') || msg.includes('unable to validate email')) {
    return 'Địa chỉ email chưa hợp lệ.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Bạn cần mở email để xác nhận tài khoản trước khi đăng nhập.';
  }
  if (msg.includes('rate limit')) {
    return 'Bạn thao tác hơi nhanh, vui lòng thử lại sau ít phút.';
  }
  return message || 'Không thể kết nối Supabase. Vui lòng thử lại.';
}

const authClient: SupabaseClient | null = isSupabaseBackendConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

const adminClient: SupabaseClient | null = isSupabaseBackendConfigured
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;

function requireClients(): { auth: SupabaseClient; admin: SupabaseClient } {
  if (!authClient || !adminClient) {
    throw createHttpError(500, 'Supabase chưa được cấu hình trên máy chủ.');
  }
  return { auth: authClient, admin: adminClient };
}

function mapCatalogRow(row: Record<string, unknown>): CatalogItem {
  return {
    id: row.id as string,
    name: row.name as string,
    kind: (row.kind as ItemKind) || 'plush',
    species: (row.species as CatalogItem['species']) || 'bear',
    rarity: (row.rarity as Rarity) || 'common',
    series: (row.series as string) || 'Series 01',
    primary: (row.primary_color as string) || '#B98559',
    secondary: (row.secondary_color as string) || '#F5E1C8',
    accent: (row.accent_color as string) || '#D97B66',
    cheek: (row.cheek_color as string) || '#EE9E9A',
    description: (row.description as string) || '',
    imageUrl: (row.image_url as string) || undefined,
    active: row.active !== false,
  };
}

function normalizeRole(raw: unknown): UserRole {
  return raw === 0 || raw === '0' || raw === 'admin' ? 0 : 2;
}

async function ensureProfile(userId: string, email: string, fallbackDisplayName?: string): Promise<UserProfile> {
  const { admin } = requireClients();
  const fallbackName = (fallbackDisplayName || '').trim() || email.split('@')[0] || 'Người chơi';

  let { data: profile, error } = await admin
    .from('profiles')
    .select('id, display_name, role, coins, last_checkin_date')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw createHttpError(500, 'Không thể đọc hồ sơ trên Supabase.');

  if (!profile) {
    const { data: created, error: createErr } = await admin
      .from('profiles')
      .upsert({ id: userId, display_name: fallbackName, role: 2, coins: INITIAL_COINS })
      .select('id, display_name, role, coins, last_checkin_date')
      .single();
    if (createErr) throw createHttpError(500, 'Không thể khởi tạo hồ sơ trên Supabase.');
    profile = created;
  }

  return {
    id: profile.id as string,
    email,
    display_name: profile.display_name as string,
    role: normalizeRole(profile.role),
    coins: profile.coins as number,
    last_checkin_date: (profile.last_checkin_date as string | null) ?? null,
  };
}

async function fetchUserData(userId: string, email: string, displayName?: string): Promise<GameStatePayload> {
  const { admin } = requireClients();
  const profile = await ensureProfile(userId, email, displayName);

  const [{ data: invRows, error: invErr }, { data: histRows, error: histErr }] = await Promise.all([
    admin
      .from('user_inventory')
      .select('charm_id, quantity, first_obtained_at')
      .eq('user_id', userId),
    admin
      .from('open_history')
      .select('id, charm_id, rarity, is_duplicate, refund_coins, opened_at')
      .eq('user_id', userId)
      .order('opened_at', { ascending: false })
      .limit(MAX_HISTORY),
  ]);

  if (invErr) throw createHttpError(500, 'Không thể tải tủ đồ từ Supabase.');
  if (histErr) throw createHttpError(500, 'Không thể tải lịch sử từ Supabase.');

  const inventory: InventoryMap = {};
  (invRows || []).forEach((row) => {
    inventory[row.charm_id as string] = {
      quantity: row.quantity as number,
      firstObtainedAt: row.first_obtained_at as string,
    };
  });

  const history: HistoryEntry[] = (histRows || []).map((row) => ({
    id: row.id as string,
    charmId: row.charm_id as string,
    rarity: row.rarity as Rarity,
    isDuplicate: Boolean(row.is_duplicate),
    refundCoins: row.refund_coins as number,
    openedAt: row.opened_at as string,
  }));

  return { profile, inventory, bagInventory: {}, history };
}

export const supabaseService: DatabaseService = {
  async register({ email, password, displayName }): Promise<RegisterResult> {
    const { auth, admin } = requireClients();
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = (displayName || '').trim() || cleanEmail.split('@')[0] || 'Người chơi';

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: { display_name: cleanName },
    });

    if (createError || !created.user) {
      const msg = (createError?.message || '').toLowerCase();
      if (msg.includes('already') || msg.includes('exists') || msg.includes('registered')) {
        throw createHttpError(409, 'Email này đã được đăng ký rồi.');
      }
      throw createHttpError(400, translateAuthError(createError?.message));
    }

    const { data: signedIn, error: signInError } = await auth.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (signInError || !signedIn.session?.access_token || !signedIn.user) {
      throw createHttpError(
        500,
        signInError ? translateAuthError(signInError.message) : 'Tạo tài khoản thành công nhưng không thể tự đăng nhập. Vui lòng đăng nhập lại.'
      );
    }

    const state = await fetchUserData(signedIn.user.id, signedIn.user.email || cleanEmail, cleanName);
    return {
      token: signedIn.session.access_token,
      user: {
        id: signedIn.user.id,
        email: signedIn.user.email || cleanEmail,
        displayName: state.profile.display_name,
        role: state.profile.role,
      },
      ...state,
      needsEmailConfirm: false,
    };
  },

  async login({ email, password }): Promise<LoginResult> {
    const { auth } = requireClients();
    const cleanEmail = email.trim().toLowerCase();
    const { data, error } = await auth.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error || !data.user || !data.session) {
      throw createHttpError(401, translateAuthError(error?.message));
    }

    const state = await fetchUserData(
      data.user.id,
      data.user.email || cleanEmail,
      data.user.user_metadata?.display_name as string | undefined
    );

    return {
      token: data.session.access_token,
      user: {
        id: data.user.id,
        email: data.user.email || cleanEmail,
        displayName: state.profile.display_name,
        role: state.profile.role,
      },
      ...state,
    };
  },

  async verifyToken(token: string): Promise<AuthUser | null> {
    const { admin } = requireClients();
    if (!token) return null;
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data?.user) return null;
    const email = data.user.email || '';
    const profile = await ensureProfile(
      data.user.id,
      email,
      data.user.user_metadata?.display_name as string | undefined
    );
    return {
      id: profile.id,
      email,
      displayName: profile.display_name,
      role: profile.role,
    };
  },

  async getGameState(userId: string, authUser?: AuthUser): Promise<GameStatePayload> {
    return fetchUserData(userId, authUser?.email || '', authUser?.displayName);
  },

  async getCatalog(): Promise<CatalogPayload> {
    const { admin } = requireClients();
    const [{ data: itemRows }, { data: settingsRow }] = await Promise.all([
      admin.from('catalog_items').select('*').order('created_at', { ascending: true }),
      admin.from('game_settings').select('*').eq('id', 1).maybeSingle(),
    ]);

    const items =
      itemRows && itemRows.length > 0
        ? itemRows.map((row) => mapCatalogRow(row as Record<string, unknown>))
        : DEFAULT_ITEMS;

    const settings: GameSettings = settingsRow
      ? {
          bagCost: Number(settingsRow.bag_cost ?? DEFAULT_SETTINGS.bagCost),
          dailyReward: Number(settingsRow.daily_reward ?? DEFAULT_SETTINGS.dailyReward),
          rarityRates: {
            common: Number(settingsRow.rarity_common ?? DEFAULT_SETTINGS.rarityRates.common),
            rare: Number(settingsRow.rarity_rare ?? DEFAULT_SETTINGS.rarityRates.rare),
            epic: Number(settingsRow.rarity_epic ?? DEFAULT_SETTINGS.rarityRates.epic),
            secret: Number(settingsRow.rarity_secret ?? DEFAULT_SETTINGS.rarityRates.secret),
          },
        }
      : DEFAULT_SETTINGS;

    return { items, bagTypes: getBagTypesWithSettings(settings), settings };
  },

  async buyBag(userId: string, { bagTypeId, quantity }, authUser?: AuthUser): Promise<BuyBagResult> {
    const { admin } = requireClients();
    const [current, catalog] = await Promise.all([
      fetchUserData(userId, authUser?.email || '', authUser?.displayName),
      this.getCatalog(),
    ]);
    const bagType = getBagTypeById(bagTypeId, catalog.settings);
    const totalCost = bagType.price * quantity;
    if (current.profile.coins < totalCost) {
      throw createHttpError(400, `Không đủ xu (cần ${totalCost} xu).`);
    }
    const nextCoins = current.profile.coins - totalCost;
    const { error } = await admin.from('profiles').update({ coins: nextCoins }).eq('id', userId);
    if (error) throw createHttpError(500, 'Không thể trừ xu trên Supabase.');
    const bagInventory: BagInventoryMap = { [bagType.id]: quantity };
    return {
      bagTypeId: bagType.id,
      quantity,
      totalCost,
      coins: nextCoins,
      profile: { ...current.profile, coins: nextCoins },
      bagInventory,
    };
  },

  async openBag(userId: string, authUser?: AuthUser, options?: { bagTypeId?: string }): Promise<OpenBagResult> {
    const { admin } = requireClients();
    const [current, catalog] = await Promise.all([
      fetchUserData(userId, authUser?.email || '', authUser?.displayName),
      this.getCatalog(),
    ]);
    const bagType = getBagTypeById(options?.bagTypeId, catalog.settings);
    if (current.profile.coins < bagType.price) {
      throw createHttpError(
        400,
        `Không đủ xu (cần ${bagType.price} xu). Hãy điểm danh để nhận thêm.`
      );
    }

    const charm = rollFromItems(
      catalog.items,
      bagType.rarityRates,
      bagType.preferKind,
      bagType.preferSeries
    );
    const existing = current.inventory[charm.id];
    const isDuplicate = Boolean(existing);
    const refundCoins = isDuplicate ? RARITY_META[charm.rarity].refundCoins : 0;
    const nextCoins = Math.max(0, current.profile.coins - bagType.price + refundCoins);
    const quantity = isDuplicate ? existing.quantity + 1 : 1;
    const nowIso = new Date().toISOString();

    const { error: coinErr } = await admin
      .from('profiles')
      .update({ coins: nextCoins })
      .eq('id', userId);
    if (coinErr) throw createHttpError(500, 'Không thể cập nhật xu trên Supabase.');

    const { error: invErr } = isDuplicate
      ? await admin
          .from('user_inventory')
          .update({ quantity })
          .eq('user_id', userId)
          .eq('charm_id', charm.id)
      : await admin.from('user_inventory').insert({
          user_id: userId,
          charm_id: charm.id,
          quantity: 1,
          first_obtained_at: nowIso,
        });
    if (invErr) throw createHttpError(500, 'Không thể lưu thú bông vào tủ đồ.');

    const { data: histRow, error: histErr } = await admin
      .from('open_history')
      .insert({
        user_id: userId,
        charm_id: charm.id,
        rarity: charm.rarity,
        is_duplicate: isDuplicate,
        refund_coins: refundCoins,
        opened_at: nowIso,
      })
      .select('id')
      .single();
    if (histErr) throw createHttpError(500, 'Không thể lưu lịch sử xé túi.');

    const nextInventory: InventoryMap = {
      ...current.inventory,
      [charm.id]: {
        quantity,
        firstObtainedAt: existing ? existing.firstObtainedAt : nowIso,
      },
    };
    const nextHistory: HistoryEntry[] = [
      {
        id: (histRow?.id as string) || `${Date.now()}`,
        charmId: charm.id,
        rarity: charm.rarity,
        isDuplicate,
        refundCoins,
        openedAt: nowIso,
      },
      ...current.history,
    ].slice(0, MAX_HISTORY);

    return {
      bagTypeId: bagType.id,
      usedOwnedBag: false,
      charmId: charm.id,
      rarity: charm.rarity,
      isDuplicate,
      refundCoins,
      coins: nextCoins,
      quantity,
      profile: { ...current.profile, coins: nextCoins },
      inventory: nextInventory,
      bagInventory: {},
      history: nextHistory,
    };
  },

  async claimDailyCheckin(userId: string, authUser?: AuthUser): Promise<CheckinResult> {
    const { admin } = requireClients();
    const [profile, catalog] = await Promise.all([
      ensureProfile(userId, authUser?.email || '', authUser?.displayName),
      this.getCatalog(),
    ]);
    const today = getTodayDateString();
    if (profile.last_checkin_date === today) {
      return {
        ok: false,
        message: 'Hôm nay bạn đã điểm danh rồi. Quay lại vào ngày mai nhé.',
        profile,
      };
    }

    const reward = catalog.settings.dailyReward;
    const nextCoins = profile.coins + reward;
    const { error } = await admin
      .from('profiles')
      .update({ coins: nextCoins, last_checkin_date: today })
      .eq('id', userId);
    if (error) throw createHttpError(500, 'Không thể cập nhật điểm danh trên Supabase.');

    return {
      ok: true,
      reward,
      coins: nextCoins,
      profile: { ...profile, coins: nextCoins, last_checkin_date: today },
    };
  },

  async listUsers(): Promise<AdminUserSummary[]> {
    const { admin } = requireClients();
    const [{ data: profiles, error }, { data: authData }, { data: invRows }] = await Promise.all([
      admin.from('profiles').select('id, display_name, role, coins, last_checkin_date, created_at'),
      admin.auth.admin.listUsers(),
      admin.from('user_inventory').select('user_id'),
    ]);
    if (error) throw createHttpError(500, 'Không thể tải danh sách người chơi.');

    const emailMap = new Map<string, string>();
    (authData?.users || []).forEach((u) => emailMap.set(u.id, u.email || ''));
    const countMap = new Map<string, number>();
    (invRows || []).forEach((r) => {
      const id = r.user_id as string;
      countMap.set(id, (countMap.get(id) || 0) + 1);
    });

    return (profiles || []).map((p) => ({
      id: p.id as string,
      email: emailMap.get(p.id as string) || '',
      display_name: p.display_name as string,
      role: normalizeRole(p.role),
      coins: p.coins as number,
      last_checkin_date: (p.last_checkin_date as string | null) ?? null,
      ownedCount: countMap.get(p.id as string) || 0,
      createdAt: p.created_at as string,
    }));
  },

  async adjustUserCoins(
    userId: string,
    input: { mode: 'add' | 'set'; amount: number; note?: string },
    actor?: AuthUser
  ): Promise<UserProfile> {
    const { admin } = requireClients();
    const [{ data: current, error }, { data: authUserRes }] = await Promise.all([
      admin
        .from('profiles')
        .select('id, display_name, role, coins, last_checkin_date')
        .eq('id', userId)
        .single(),
      admin.auth.admin.getUserById(userId),
    ]);
    if (error || !current) throw createHttpError(404, 'Không tìm thấy người chơi.');
    const balanceBefore = current.coins as number;
    const roundedAmount = Math.round(input.amount);
    const nextCoins =
      input.mode === 'set'
        ? Math.max(0, roundedAmount)
        : Math.max(0, balanceBefore + roundedAmount);
    const { data: updated, error: updErr } = await admin
      .from('profiles')
      .update({ coins: nextCoins })
      .eq('id', userId)
      .select('id, display_name, role, coins, last_checkin_date')
      .single();
    if (updErr || !updated) throw createHttpError(500, 'Không thể cập nhật xu.');

    const targetEmail = authUserRes?.user?.email || '';
    const { error: txErr } = await admin.from('coin_transactions').insert({
      actor_id: actor?.id ?? null,
      actor_name: actor?.displayName || 'Admin',
      actor_email: actor?.email || '',
      target_user_id: userId,
      target_name: (updated.display_name as string) || 'Người chơi',
      target_email: targetEmail,
      mode: input.mode,
      amount: roundedAmount,
      balance_before: balanceBefore,
      balance_after: nextCoins,
      note: (input.note || '').trim(),
    });
    if (txErr) {
      console.error('Failed to record coin transaction:', txErr);
    }

    return {
      id: updated.id as string,
      email: targetEmail,
      display_name: updated.display_name as string,
      role: normalizeRole(updated.role),
      coins: updated.coins as number,
      last_checkin_date: (updated.last_checkin_date as string | null) ?? null,
    };
  },

  async listCoinTransactions(limit = 100): Promise<CoinTransaction[]> {
    const { admin } = requireClients();
    const { data, error } = await admin
      .from('coin_transactions')
      .select(
        'id, actor_id, actor_name, actor_email, target_user_id, target_name, target_email, mode, amount, balance_before, balance_after, note, created_at'
      )
      .order('created_at', { ascending: false })
      .limit(Math.max(1, Math.min(200, limit)));
    if (error) throw createHttpError(500, 'Không thể tải lịch sử nạp xu.');
    return (data || []).map((row) => ({
      id: row.id as string,
      actorId: (row.actor_id as string | null) ?? null,
      actorName: (row.actor_name as string) || 'Admin',
      actorEmail: (row.actor_email as string) || '',
      targetUserId: row.target_user_id as string,
      targetName: (row.target_name as string) || 'Người chơi',
      targetEmail: (row.target_email as string) || '',
      mode: row.mode === 'set' ? 'set' : 'add',
      amount: Number(row.amount ?? 0),
      balanceBefore: Number(row.balance_before ?? 0),
      balanceAfter: Number(row.balance_after ?? 0),
      note: (row.note as string) || '',
      createdAt: row.created_at as string,
    }));
  },

  async updateUserRole(userId: string, role: UserRole): Promise<UserProfile> {
    const { admin } = requireClients();
    const { data: updated, error } = await admin
      .from('profiles')
      .update({ role })
      .eq('id', userId)
      .select('id, display_name, role, coins, last_checkin_date')
      .single();
    if (error || !updated) throw createHttpError(404, 'Không tìm thấy người chơi.');
    return {
      id: updated.id as string,
      display_name: updated.display_name as string,
      role: normalizeRole(updated.role),
      coins: updated.coins as number,
      last_checkin_date: (updated.last_checkin_date as string | null) ?? null,
    };
  },

  async createItem(input: CreateItemInput): Promise<CatalogItem> {
    const { admin } = requireClients();
    const id = input.id?.trim() || slugifyId(input.name);
    const { data, error } = await admin
      .from('catalog_items')
      .insert({
        id,
        name: input.name.trim(),
        kind: input.kind,
        species: input.kind === 'card' ? 'card' : input.species,
        rarity: input.rarity,
        series: input.series?.trim() || 'Series 01',
        primary_color: input.primary,
        secondary_color: input.secondary,
        accent_color: input.accent,
        cheek_color: input.cheek || '#EE9E9A',
        description: input.description?.trim() || 'Vật phẩm đặc biệt do Admin thêm mới.',
        image_url: input.imageUrl?.trim() || null,
        active: input.active ?? true,
      })
      .select('*')
      .single();
    if (error || !data) throw createHttpError(500, 'Không thể thêm vật phẩm trên Supabase.');
    return mapCatalogRow(data as Record<string, unknown>);
  },

  async updateItem(itemId: string, input: UpdateItemInput): Promise<CatalogItem> {
    const { admin } = requireClients();
    const patch: Record<string, unknown> = {};
    if (input.name !== undefined) patch.name = input.name.trim();
    if (input.kind !== undefined) patch.kind = input.kind;
    if (input.species !== undefined) patch.species = input.kind === 'card' ? 'card' : input.species;
    if (input.rarity !== undefined) patch.rarity = input.rarity;
    if (input.series !== undefined) patch.series = input.series.trim();
    if (input.primary !== undefined) patch.primary_color = input.primary;
    if (input.secondary !== undefined) patch.secondary_color = input.secondary;
    if (input.accent !== undefined) patch.accent_color = input.accent;
    if (input.cheek !== undefined) patch.cheek_color = input.cheek;
    if (input.description !== undefined) patch.description = input.description.trim();
    if (input.imageUrl !== undefined) patch.image_url = input.imageUrl.trim() || null;
    if (input.active !== undefined) patch.active = input.active;

    const { data, error } = await admin
      .from('catalog_items')
      .update(patch)
      .eq('id', itemId)
      .select('*')
      .single();
    if (error || !data) throw createHttpError(404, 'Không tìm thấy vật phẩm trên Supabase.');
    return mapCatalogRow(data as Record<string, unknown>);
  },

  async deleteItem(itemId: string): Promise<{ deletedId: string }> {
    const { admin } = requireClients();
    const { error } = await admin.from('catalog_items').delete().eq('id', itemId);
    if (error) throw createHttpError(500, 'Không thể xóa vật phẩm.');
    return { deletedId: itemId };
  },

  async updateSettings(input: Partial<GameSettings>): Promise<GameSettings> {
    const { admin } = requireClients();
    const patch: Record<string, unknown> = { id: 1, updated_at: new Date().toISOString() };
    if (input.bagCost !== undefined) patch.bag_cost = Math.round(input.bagCost);
    if (input.dailyReward !== undefined) patch.daily_reward = Math.round(input.dailyReward);
    if (input.rarityRates) {
      patch.rarity_common = Number(input.rarityRates.common);
      patch.rarity_rare = Number(input.rarityRates.rare);
      patch.rarity_epic = Number(input.rarityRates.epic);
      patch.rarity_secret = Number(input.rarityRates.secret);
    }
    const { data, error } = await admin.from('game_settings').upsert(patch).select('*').single();
    if (error || !data) throw createHttpError(500, 'Không thể cập nhật cấu hình game.');
    return {
      bagCost: Number(data.bag_cost),
      dailyReward: Number(data.daily_reward),
      rarityRates: {
        common: Number(data.rarity_common),
        rare: Number(data.rarity_rare),
        epic: Number(data.rarity_epic),
        secret: Number(data.rarity_secret),
      },
    };
  },
};
