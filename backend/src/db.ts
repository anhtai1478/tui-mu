import { isSupabaseBackendConfigured } from './env.js';
import { localDbService } from './services/localDbService.js';
import { supabaseService } from './services/supabaseService.js';
import type { DatabaseContext, StorageMode } from './types.js';

export const storageMode: StorageMode = isSupabaseBackendConfigured ? 'supabase' : 'local-json';

export function createDatabase(): DatabaseContext {
  return {
    storageMode,
    service: isSupabaseBackendConfigured ? supabaseService : localDbService,
  };
}

