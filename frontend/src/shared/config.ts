const DEFAULT_NATIVE_API_URL = 'https://tui-mu.vercel.app';

function resolveApiBaseUrl(): string {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
  if (envUrl) return envUrl;
  if (typeof window !== 'undefined') {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    if (cap?.isNativePlatform?.()) return DEFAULT_NATIVE_API_URL;
  }
  return '';
}

export const API_BASE_URL = resolveApiBaseUrl();

export const BAG_COST = 100;
export const DAILY_REWARD = 300;
export const INITIAL_COINS = 500;
export const MAX_HISTORY = 50;
export const TOKEN_STORAGE_KEY = 'tuimu_auth_token_v1';
export const GUEST_STORAGE_KEY = 'tuimu_guest_state_v1';

