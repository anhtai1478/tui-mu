export type Rarity = 'common' | 'rare' | 'epic' | 'secret';
export type UserRole = 0 | 2;
export type ItemKind = 'plush' | 'card';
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

export type StorageMode = 'supabase' | 'local-json';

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

export interface CatalogItem {
  id: string;
  name: string;
  kind: ItemKind;
  species: CharmSpecies;
  rarity: Rarity;
  series: string;
  primary: string;
  secondary: string;
  accent: string;
  cheek: string;
  description: string;
  imageUrl?: string;
  active: boolean;
}

export interface BagPouchStyle {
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
  pouchDesign: BagPouchStyle;
}

export type BagInventoryMap = Record<string, number>;

export interface GameSettings {
  bagCost: number;
  dailyReward: number;
  rarityRates: Record<Rarity, number>;
}

export interface CatalogPayload {
  items: CatalogItem[];
  bagTypes: BagType[];
  settings: GameSettings;
}

export interface InventoryItem {
  quantity: number;
  firstObtainedAt: string;
}

export type InventoryMap = Record<string, InventoryItem>;

export interface HistoryEntry {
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

export interface GameStatePayload {
  profile: UserProfile;
  inventory: InventoryMap;
  bagInventory: BagInventoryMap;
  history: HistoryEntry[];
}

export interface RegisterResult {
  token: string | null;
  user: AuthUser | null;
  profile?: UserProfile;
  inventory?: InventoryMap;
  bagInventory?: BagInventoryMap;
  history?: HistoryEntry[];
  needsEmailConfirm: boolean;
}

export interface LoginResult extends GameStatePayload {
  token: string;
  user: AuthUser;
}

export interface BuyBagResult {
  bagTypeId: string;
  quantity: number;
  totalCost: number;
  coins: number;
  profile: UserProfile;
  bagInventory: BagInventoryMap;
}

export interface OpenBagResult extends GameStatePayload {
  bagTypeId: string;
  usedOwnedBag: boolean;
  charmId: string;
  rarity: Rarity;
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
  profile: UserProfile;
}

export interface HttpError extends Error {
  status?: number;
}

export interface CreateItemInput {
  id?: string;
  name: string;
  kind: ItemKind;
  species: CharmSpecies;
  rarity: Rarity;
  series?: string;
  primary: string;
  secondary: string;
  accent: string;
  cheek?: string;
  description?: string;
  imageUrl?: string;
  active?: boolean;
}

export interface UpdateItemInput extends Partial<Omit<CreateItemInput, 'id'>> {}

export interface DatabaseService {
  register(input: { email: string; password: string; displayName?: string }): Promise<RegisterResult>;
  login(input: { email: string; password: string }): Promise<LoginResult>;
  verifyToken(token: string): Promise<AuthUser | null>;
  getGameState(userId: string, authUser?: AuthUser): Promise<GameStatePayload>;
  buyBag(
    userId: string,
    input: { bagTypeId: string; quantity: number },
    authUser?: AuthUser
  ): Promise<BuyBagResult>;
  openBag(
    userId: string,
    authUser?: AuthUser,
    options?: { bagTypeId?: string }
  ): Promise<OpenBagResult>;
  claimDailyCheckin(userId: string, authUser?: AuthUser): Promise<CheckinResult>;
  getCatalog(): Promise<CatalogPayload>;
  listUsers(): Promise<AdminUserSummary[]>;
  adjustUserCoins(
    userId: string,
    input: { mode: 'add' | 'set'; amount: number; note?: string },
    actor?: AuthUser
  ): Promise<UserProfile>;
  listCoinTransactions(limit?: number): Promise<CoinTransaction[]>;
  updateUserRole(userId: string, role: UserRole): Promise<UserProfile>;
  createItem(input: CreateItemInput): Promise<CatalogItem>;
  updateItem(itemId: string, input: UpdateItemInput): Promise<CatalogItem>;
  deleteItem(itemId: string): Promise<{ deletedId: string }>;
  updateSettings(input: Partial<GameSettings>): Promise<GameSettings>;
}

export interface DatabaseContext {
  storageMode: StorageMode;
  service: DatabaseService;
}

declare global {
  namespace Express {
    interface Request {
      authUser?: AuthUser;
    }
  }
}
