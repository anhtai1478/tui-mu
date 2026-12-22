import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendEnvPath = path.resolve(__dirname, '../.env');
const rootEnvPath = path.resolve(__dirname, '../../.env');

let loaded = false;

export function loadBackendEnv(): void {
  if (loaded) return;
  dotenv.config({ path: backendEnvPath });
  dotenv.config({ path: rootEnvPath });
  loaded = true;
}

loadBackendEnv();

function looksPlaceholder(val: string): boolean {
  return (
    !val ||
    val.includes('YOUR_PROJECT_ID') ||
    val.includes('YOUR_SUPABASE_ANON_KEY') ||
    val.includes('YOUR_SUPABASE_SERVICE_ROLE_KEY')
  );
}

export const PORT = Number(process.env.PORT || 3001);
export const JWT_SECRET =
  (process.env.JWT_SECRET || '').trim() || 'tuimu-dev-secret-change-this-in-production';

export const SUPABASE_URL = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
export const SUPABASE_ANON_KEY = (
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();
export const SUPABASE_SERVICE_ROLE_KEY = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

export const isSupabaseBackendConfigured =
  !looksPlaceholder(SUPABASE_URL) &&
  !looksPlaceholder(SUPABASE_ANON_KEY) &&
  !looksPlaceholder(SUPABASE_SERVICE_ROLE_KEY);

