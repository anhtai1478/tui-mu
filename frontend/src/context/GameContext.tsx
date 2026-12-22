import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  BAG_COST,
  DAILY_REWARD,
  GUEST_STORAGE_KEY,
  INITIAL_COINS,
  MAX_HISTORY,
} from '../shared/config';
import { apiRequest, clearToken, getSavedToken, saveToken } from '../shared/apiClient';
import {
  CHARMS,
  DEFAULT_BAG_TYPES,
  RARITY_META,
  RARITY_ORDER,
} from '../features/blindbox/catalog';
import { invalidateCharmThumbnail } from '../features/blindbox/charmThumbnails';
import type {
  AuthUser,
  BagInventoryMap,
  BagType,
  Charm,
  CheckinResult,
  GameSettings,
  GameState,
  HistoryItem,
  InventoryMap,
  ItemKind,
  OpenBagResult,
  Rarity,
  StorageMode,
  UserProfile,
} from '../types';

const DEFAULT_SETTINGS: GameSettings = {
  bagCost: BAG_COST,
  dailyReward: DAILY_REWARD,
  rarityRates: { common: 60, rare: 27, epic: 10, secret: 3 },
};

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

interface GuestData {
  profile: UserProfile;
  inventory: InventoryMap;
  bagInventory: BagInventoryMap;
  history: HistoryItem[];
}

function createDefaultGuestData(): GuestData {
  return {
    profile: {
      id: 'guest',
      display_name: 'Khách chơi thử',
      role: 2,
      coins: INITIAL_COINS,
      last_checkin_date: null,
    },
    inventory: {},
    bagInventory: {},
    history: [],
  };
}

function readGuestData(): GuestData {
  try {
    const raw = localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return createDefaultGuestData();
    const parsed = JSON.parse(raw) as Partial<GuestData>;
    if (!parsed?.profile) return createDefaultGuestData();
    return {
      profile: {
        id: 'guest',
        display_name: parsed.profile.display_name || 'Khách chơi thử',
        role: 2,
        coins: Number.isFinite(parsed.profile.coins) ? parsed.profile.coins : INITIAL_COINS,
        last_checkin_date: parsed.profile.last_checkin_date || null,
      },
      inventory: parsed.inventory && typeof parsed.inventory === 'object' ? parsed.inventory : {},
      bagInventory:
        parsed.bagInventory && typeof parsed.bagInventory === 'object' ? parsed.bagInventory : {},
      history: Array.isArray(parsed.history) ? parsed.history.slice(0, MAX_HISTORY) : [],
    };
  } catch {
    return createDefaultGuestData();
  }
}

function writeGuestData(data: GuestData): void {
  try {
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function rollLocalItem(
  items: Charm[],
  rates: Record<Rarity, number>,
  preferKind?: ItemKind,
  preferSeries?: string
): Charm {
  const active = items.filter((i) => i.active !== false);
  const seriesMatches = preferSeries
    ? active.filter((i) => i.series === preferSeries)
    : [];
  const kindMatches = preferKind
    ? active.filter((i) => i.kind === preferKind || i.species === preferKind)
    : [];
  const usable = seriesMatches.length
    ? seriesMatches
    : kindMatches.length
      ? kindMatches
      : active.length
        ? active
        : CHARMS;
  const r = Math.random() * 100;
  let chosen: Rarity = 'common';
  let cursor = 0;
  for (const key of RARITY_ORDER) {
    cursor += Number(rates[key] ?? RARITY_META[key].rate);
    if (r < cursor) {
      chosen = key;
      break;
    }
  }
  const pool = usable.filter((i) => i.rarity === chosen);
  const target = pool.length ? pool : usable;
  return target[Math.floor(Math.random() * target.length)];
}

interface GameContextValue {
  state: GameState;
  items: Charm[];
  bagTypes: BagType[];
  settings: GameSettings;
  isSignedIn: boolean;
  isAdmin: boolean;
  canCheckinToday: boolean;
  ownedCount: number;
  totalOwnedBags: number;
  findItemById: (id: string) => Charm | null;
  refreshCatalog: () => Promise<void>;
  refreshGameState: () => Promise<void>;
  signUp: (
    email: string,
    password: string,
    displayName?: string
  ) => Promise<{ needsEmailConfirm: boolean }>;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signOut: () => void;
  enterGuestMode: () => void;
  claimDailyCheckin: () => Promise<CheckinResult>;
  buyBag: (bagTypeId: string, quantity: number) => Promise<{ totalCost: number; coins: number }>;
  openBag: (bagTypeId?: string) => Promise<OpenBagResult>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(() => {
    const guest = readGuestData();
    return {
      ready: false,
      backendOnline: false,
      storageMode: 'offline',
      mode: 'guest',
      user: null,
      profile: guest.profile,
      inventory: guest.inventory,
      bagInventory: guest.bagInventory,
      history: guest.history,
    };
  });

  const [items, setItems] = useState<Charm[]>(CHARMS);
  const [bagTypes, setBagTypes] = useState<BagType[]>(DEFAULT_BAG_TYPES);
  const [settings, setSettings] = useState<GameSettings>(DEFAULT_SETTINGS);

  const refreshCatalog = useCallback(async () => {
    try {
      const data = await apiRequest<{
        items: Charm[];
        bagTypes?: BagType[];
        settings: GameSettings;
      }>('/api/catalog', { token: '' });
      if (Array.isArray(data.items) && data.items.length > 0) {
        data.items.forEach((it) => invalidateCharmThumbnail(it.id));
        setItems(data.items);
      }
      if (Array.isArray(data.bagTypes) && data.bagTypes.length > 0) {
        setBagTypes(data.bagTypes);
      }
      if (data.settings) setSettings(data.settings);
    } catch {
      // keep fallback catalog
    }
  }, []);

  const refreshGameState = useCallback(async () => {
    const savedToken = getSavedToken();
    if (!savedToken) return;
    const data = await apiRequest<{
      user: AuthUser;
      profile: UserProfile;
      inventory: InventoryMap;
      bagInventory?: BagInventoryMap;
      history: HistoryItem[];
      storageMode: StorageMode;
    }>('/api/game/state', { token: savedToken });
    setState((prev) => ({
      ...prev,
      backendOnline: true,
      storageMode: data.storageMode || prev.storageMode,
      mode: 'api',
      user: data.user,
      profile: data.profile,
      inventory: data.inventory || {},
      bagInventory: data.bagInventory || {},
      history: data.history || [],
    }));
  }, []);

  useEffect(() => {
    let active = true;
    async function bootstrap() {
      let backendOnline = false;
      let storageMode: StorageMode = 'offline';
      try {
        const health = await apiRequest<{ ok: boolean; storageMode: StorageMode }>('/api/health', {
          token: '',
        });
        backendOnline = Boolean(health?.ok);
        storageMode = health?.storageMode || 'local-json';
      } catch {
        backendOnline = false;
        storageMode = 'offline';
      }

      if (backendOnline) {
        try {
          const cat = await apiRequest<{
            items: Charm[];
            bagTypes?: BagType[];
            settings: GameSettings;
          }>('/api/catalog', { token: '' });
          if (active && Array.isArray(cat.items) && cat.items.length > 0) setItems(cat.items);
          if (active && Array.isArray(cat.bagTypes) && cat.bagTypes.length > 0) {
            setBagTypes(cat.bagTypes);
          }
          if (active && cat.settings) setSettings(cat.settings);
        } catch {
          // ignore
        }
      }

      const savedToken = getSavedToken();
      if (backendOnline && savedToken) {
        try {
          const data = await apiRequest<{
            user: AuthUser;
            profile: UserProfile;
            inventory: InventoryMap;
            bagInventory?: BagInventoryMap;
            history: HistoryItem[];
            storageMode: StorageMode;
          }>('/api/game/state', { token: savedToken });
          if (!active) return;
          setState({
            ready: true,
            backendOnline: true,
            storageMode: data.storageMode || storageMode,
            mode: 'api',
            user: data.user,
            profile: data.profile,
            inventory: data.inventory || {},
            bagInventory: data.bagInventory || {},
            history: data.history || [],
          });
          return;
        } catch {
          clearToken();
        }
      }

      if (!active) return;
      const guest = readGuestData();
      setState({
        ready: true,
        backendOnline,
        storageMode,
        mode: 'guest',
        user: null,
        profile: guest.profile,
        inventory: guest.inventory,
        bagInventory: guest.bagInventory,
        history: guest.history,
      });
    }
    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const findItemById = useCallback(
    (id: string): Charm | null =>
      items.find((c) => c.id === id) || CHARMS.find((c) => c.id === id) || null,
    [items]
  );

  const enterGuestMode = useCallback(() => {
    const guest = readGuestData();
    setState((prev) => ({
      ...prev,
      mode: 'guest',
      user: null,
      profile: guest.profile,
      inventory: guest.inventory,
      bagInventory: guest.bagInventory,
      history: guest.history,
    }));
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName?: string) => {
      const data = await apiRequest<{
        token: string | null;
        user: AuthUser | null;
        profile?: UserProfile;
        inventory?: InventoryMap;
        bagInventory?: BagInventoryMap;
        history?: HistoryItem[];
        needsEmailConfirm?: boolean;
        storageMode?: StorageMode;
      }>('/api/auth/register', {
        method: 'POST',
        token: '',
        body: { email, password, displayName },
      });

      if (data.needsEmailConfirm || !data.token || !data.user || !data.profile) {
        setState((prev) => ({
          ...prev,
          backendOnline: true,
          storageMode: data.storageMode || prev.storageMode,
        }));
        return { needsEmailConfirm: true };
      }

      saveToken(data.token);
      setState((prev) => ({
        ...prev,
        backendOnline: true,
        storageMode: data.storageMode || prev.storageMode,
        mode: 'api',
        user: data.user,
        profile: data.profile!,
        inventory: data.inventory || {},
        bagInventory: data.bagInventory || {},
        history: data.history || [],
      }));
      await refreshCatalog();
      return { needsEmailConfirm: false };
    },
    [refreshCatalog]
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthUser> => {
      const data = await apiRequest<{
        token: string;
        user: AuthUser;
        profile: UserProfile;
        inventory: InventoryMap;
        bagInventory?: BagInventoryMap;
        history: HistoryItem[];
        storageMode?: StorageMode;
      }>('/api/auth/login', {
        method: 'POST',
        token: '',
        body: { email, password },
      });

      saveToken(data.token);
      setState((prev) => ({
        ...prev,
        backendOnline: true,
        storageMode: data.storageMode || prev.storageMode,
        mode: 'api',
        user: data.user,
        profile: data.profile,
        inventory: data.inventory || {},
        bagInventory: data.bagInventory || {},
        history: data.history || [],
      }));
      await refreshCatalog();
      return data.user;
    },
    [refreshCatalog]
  );

  const signOut = useCallback(() => {
    clearToken();
    enterGuestMode();
  }, [enterGuestMode]);

  const canCheckinToday = useMemo(
    () => Boolean(state.profile && state.profile.last_checkin_date !== getTodayDateString()),
    [state.profile]
  );

  const claimDailyCheckin = useCallback(async (): Promise<CheckinResult> => {
    if (state.mode === 'api') {
      const res = await apiRequest<CheckinResult>('/api/game/checkin', { method: 'POST' });
      if (res.profile) setState((prev) => ({ ...prev, profile: res.profile! }));
      return res;
    }

    if (!state.profile || state.profile.last_checkin_date === getTodayDateString()) {
      return { ok: false, message: 'Hôm nay bạn đã điểm danh rồi. Quay lại vào ngày mai nhé.' };
    }

    const updatedProfile: UserProfile = {
      ...state.profile,
      coins: state.profile.coins + settings.dailyReward,
      last_checkin_date: getTodayDateString(),
    };
    writeGuestData({
      profile: updatedProfile,
      inventory: state.inventory,
      bagInventory: state.bagInventory,
      history: state.history,
    });
    setState((prev) => ({ ...prev, profile: updatedProfile }));
    return {
      ok: true,
      reward: settings.dailyReward,
      coins: updatedProfile.coins,
      profile: updatedProfile,
    };
  }, [settings.dailyReward, state.mode, state.profile, state.inventory, state.bagInventory, state.history]);

  const buyBag = useCallback(
    async (bagTypeId: string, quantity: number) => {
      if (state.mode === 'api') {
        const res = await apiRequest<{
          totalCost: number;
          coins: number;
          profile: UserProfile;
          bagInventory: BagInventoryMap;
        }>('/api/game/buy-bag', {
          method: 'POST',
          body: { bagTypeId, quantity },
        });
        setState((prev) => ({
          ...prev,
          profile: res.profile,
          bagInventory: res.bagInventory || {},
        }));
        return { totalCost: res.totalCost, coins: res.coins };
      }

      const bag = bagTypes.find((b) => b.id === bagTypeId) || bagTypes[0];
      const totalCost = bag.price * quantity;
      if (!state.profile || state.profile.coins < totalCost) {
        throw new Error(`Không đủ xu (cần ${totalCost} xu).`);
      }
      const nextProfile: UserProfile = {
        ...state.profile,
        coins: state.profile.coins - totalCost,
      };
      const nextBags: BagInventoryMap = {
        ...state.bagInventory,
        [bag.id]: (state.bagInventory[bag.id] || 0) + quantity,
      };
      writeGuestData({
        profile: nextProfile,
        inventory: state.inventory,
        bagInventory: nextBags,
        history: state.history,
      });
      setState((prev) => ({
        ...prev,
        profile: nextProfile,
        bagInventory: nextBags,
      }));
      return { totalCost, coins: nextProfile.coins };
    },
    [bagTypes, state.bagInventory, state.history, state.inventory, state.mode, state.profile]
  );

  const openBag = useCallback(
    async (bagTypeId?: string): Promise<OpenBagResult> => {
      if (state.mode === 'api') {
        const res = await apiRequest<{
          charmId: string;
          rarity: Rarity;
          isDuplicate: boolean;
          refundCoins: number;
          coins: number;
          quantity: number;
          profile: UserProfile;
          inventory: InventoryMap;
          bagInventory?: BagInventoryMap;
          history: HistoryItem[];
        }>('/api/game/open', {
          method: 'POST',
          body: bagTypeId ? { bagTypeId } : {},
        });
        let charm = findItemById(res.charmId);
        if (!charm) {
          await refreshCatalog();
          charm = findItemById(res.charmId);
        }
        if (!charm) throw new Error('Không tìm thấy thông tin vật phẩm từ server.');
        setState((prev) => ({
          ...prev,
          profile: res.profile,
          inventory: res.inventory || {},
          bagInventory: res.bagInventory || {},
          history: res.history || [],
        }));
        return {
          charm,
          isDuplicate: res.isDuplicate,
          refundCoins: res.refundCoins,
          coins: res.coins,
          quantity: res.quantity,
        };
      }

      const bag = bagTypes.find((b) => b.id === bagTypeId) || bagTypes[0];
      const nextBags: BagInventoryMap = { ...state.bagInventory };
      const ownedBags = nextBags[bag.id] || 0;
      let coinsAfterCost = state.profile?.coins ?? 0;

      if (ownedBags > 0) {
        nextBags[bag.id] = ownedBags - 1;
        if (nextBags[bag.id] <= 0) delete nextBags[bag.id];
      } else {
        if (!state.profile || coinsAfterCost < bag.price) {
          throw new Error(`Không đủ xu (cần ${bag.price} xu) và chưa có "${bag.name}" trong kho.`);
        }
        coinsAfterCost -= bag.price;
      }

      const charm = rollLocalItem(items, bag.rarityRates, bag.preferKind, bag.preferSeries);
      const existing = state.inventory[charm.id];
      const isDuplicate = Boolean(existing);
      const refundCoins = isDuplicate ? RARITY_META[charm.rarity].refundCoins : 0;
      const nextCoins = Math.max(0, coinsAfterCost + refundCoins);
      const nowIso = new Date().toISOString();
      const quantity = isDuplicate ? existing.quantity + 1 : 1;

      const nextProfile: UserProfile = { ...state.profile!, coins: nextCoins };
      const nextInventory: InventoryMap = {
        ...state.inventory,
        [charm.id]: {
          quantity,
          firstObtainedAt: existing ? existing.firstObtainedAt : nowIso,
        },
      };
      const nextHistory: HistoryItem[] = [
        {
          id: `local-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
          charmId: charm.id,
          rarity: charm.rarity,
          isDuplicate,
          refundCoins,
          openedAt: nowIso,
        },
        ...state.history,
      ].slice(0, MAX_HISTORY);

      writeGuestData({
        profile: nextProfile,
        inventory: nextInventory,
        bagInventory: nextBags,
        history: nextHistory,
      });
      setState((prev) => ({
        ...prev,
        profile: nextProfile,
        inventory: nextInventory,
        bagInventory: nextBags,
        history: nextHistory,
      }));

      return { charm, isDuplicate, refundCoins, coins: nextCoins, quantity };
    },
    [bagTypes, findItemById, items, refreshCatalog, state.bagInventory, state.history, state.inventory, state.mode, state.profile]
  );

  const isSignedIn = state.mode === 'api' && Boolean(state.user);
  const isAdmin = isSignedIn && state.user?.role === 0;
  const totalOwnedBags = useMemo(
    () => Object.values(state.bagInventory || {}).reduce((sum, n) => sum + (n || 0), 0),
    [state.bagInventory]
  );

  const value = useMemo<GameContextValue>(
    () => ({
      state,
      items,
      bagTypes,
      settings,
      isSignedIn,
      isAdmin,
      canCheckinToday,
      ownedCount: Object.keys(state.inventory).length,
      totalOwnedBags,
      findItemById,
      refreshCatalog,
      refreshGameState,
      signUp,
      signIn,
      signOut,
      enterGuestMode,
      claimDailyCheckin,
      buyBag,
      openBag,
    }),
    [
      state,
      items,
      bagTypes,
      settings,
      isSignedIn,
      isAdmin,
      canCheckinToday,
      totalOwnedBags,
      findItemById,
      refreshCatalog,
      refreshGameState,
      signUp,
      signIn,
      signOut,
      enterGuestMode,
      claimDailyCheckin,
      buyBag,
      openBag,
    ]
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
