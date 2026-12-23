export type Rarity = 'common' | 'rare' | 'epic' | 'secret';
export type UserRole = 0 | 2;
export type ItemKind = 'plush' | 'card';
export type TabId = 'home' | 'shop' | 'open' | 'collection' | 'decorate' | 'history' | 'admin';
export type StorageMode = 'supabase' | 'local-json' | 'offline';
export type PlayMode = 'api' | 'guest';

export type CharmSpecies =
  | 'bear'
  | 'bear-secret'
  | 'bunny'
  | 'bunny-nebula'
  | 'cat'
  | 'cat-witch'
  | 'duck'
  | 'corgi'
  | 'frog'
  | 'capybara'
  | 'panda'
  | 'unicorn'
  | 'bb3-strawberry'
  | 'bb3-bunny'
  | 'bb3-dino'
  | 'bb3-peach'
  | 'bb3-angel'
  | 'bb3-secret'
  | 'conan-edogawa'
  | 'ran-mouri'
  | 'sonoko-suzuki'
  | 'ai-haibara'
  | 'shinichi-kudo'
  | 'kaito-kid'
  | 'naruto-uzumaki'
  | 'sasuke-uchiha'
  | 'sakura-haruno'
  | 'kakashi-hatake'
  | 'itachi-uchiha'
  | 'naruto-kurama'
  | 'luffy'
  | 'zoro'
  | 'nami'
  | 'chopper'
  | 'sanji'
  | 'luffy-gear5'
  | 'doraemon'
  | 'nobita'
  | 'shizuka'
  | 'gian'
  | 'suneo'
  | 'dorami'
  | 'goku'
  | 'vegeta'
  | 'piccolo'
  | 'gohan'
  | 'frieza'
  | 'goku-ssj'
  | 'tanjiro'
  | 'nezuko'
  | 'zenitsu'
  | 'inosuke'
  | 'giyu'
  | 'rengoku'
  | 'card';

export interface RarityMeta {
  id: Rarity;
  label: string;
  rate: number;
  color: string;
  bg: string;
  border: string;
  rimLight: number;
  refundCoins: number;
  confettiCount: number;
  confettiColors: string[];
}

export interface Charm {
  id: string;
  name: string;
  kind?: ItemKind;
  species: CharmSpecies;
  rarity: Rarity;
  series: string;
  primary: string;
  secondary: string;
  accent: string;
  cheek: string;
  description: string;
  imageUrl?: string;
  active?: boolean;
}

export interface PouchDesign {
  id: string;
  name: string;
  topColor: string;
  bottomColor: string;
  stripeColor: string;
  badgeColor: string;
  inkColor: string;
}

export interface BagType {
  id: string;
  name: string;
  subtitle: string;
  badge: string;
  price: number;
  rarityRates: Record<Rarity, number>;
  packaging?: 'pouch' | 'box';
  preferKind?: ItemKind;
  preferSeries?: string;
  pouchDesign: PouchDesign;
}

export type BagInventoryMap = Record<string, number>;

export interface GameSettings {
  bagCost: number;
  dailyReward: number;
  rarityRates: Record<Rarity, number>;
}

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface UserProfile {
  id: string;
  email?: string;
  display_name: string;
  role: UserRole;
  coins: number;
  last_checkin_date: string | null;
}

export interface AdminUserSummary extends UserProfile {
  ownedCount: number;
  createdAt?: string;
}

export interface InventoryEntry {
  quantity: number;
  firstObtainedAt: string;
}

export type InventoryMap = Record<string, InventoryEntry>;

export interface HistoryItem {
  id: string;
  charmId: string;
  rarity: Rarity;
  isDuplicate: boolean;
  refundCoins: number;
  openedAt: string;
}

export interface CoinTransaction {
  id: string;
  actorId: string | null;
  actorName: string;
  actorEmail: string;
  targetUserId: string;
  targetName: string;
  targetEmail: string;
  mode: 'add' | 'set';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  note: string;
  createdAt: string;
}

export interface OpenBagResult {
  charm: Charm;
  isDuplicate: boolean;
  refundCoins: number;
  coins: number;
  quantity: number;
}

export interface CheckinResult {
  ok: boolean;
  reward?: number;
  coins?: number;
  message?: string;
  profile?: UserProfile;
}

export interface GameState {
  ready: boolean;
  backendOnline: boolean;
  storageMode: StorageMode;
  mode: PlayMode;
  user: AuthUser | null;
  profile: UserProfile | null;
  inventory: InventoryMap;
  bagInventory: BagInventoryMap;
  history: HistoryItem[];
}
