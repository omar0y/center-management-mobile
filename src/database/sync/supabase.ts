/**
 * Supabase Sync Service — Offline-first synchronization engine
 * Automatically syncs local changes with PostgreSQL/Supabase when online
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDatabase } from '@db/schema';

const SUPABASE_CONFIG_KEY = '@cms_supabase_config';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  enabled: boolean;
}

let supabaseClient: SupabaseClient | null = null;

export async function getSupabaseConfig(): Promise<SupabaseConfig | null> {
  const raw = await AsyncStorage.getItem(SUPABASE_CONFIG_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function saveSupabaseConfig(config: SupabaseConfig): Promise<void> {
  await AsyncStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(config));
  if (config.enabled && config.url && config.anonKey) {
    supabaseClient = createClient(config.url, config.anonKey);
  } else {
    supabaseClient = null;
  }
}

export async function initSupabase(): Promise<void> {
  const config = await getSupabaseConfig();
  if (config && config.enabled && config.url && config.anonKey) {
    supabaseClient = createClient(config.url, config.anonKey);
  }
}

export async function queueSyncOperation(
  tableName: string,
  operation: 'INSERT' | 'UPDATE' | 'DELETE',
  recordId: number,
  payload: Record<string, unknown>
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `INSERT INTO sync_queue (table_name, operation, record_id, payload, created_at)
     VALUES (?, ?, ?, ?, datetime('now'))`,
    [tableName, operation, recordId, JSON.stringify(payload)]
  );
}

export async function processSyncQueue(): Promise<{ processed: number; errors: number }> {
  if (!supabaseClient) return { processed: 0, errors: 0 };
  const db = await getDatabase();

  const pending = await db.getAllAsync<{
    id: number;
    table_name: string;
    operation: string;
    record_id: number;
    payload: string;
  }>('SELECT * FROM sync_queue WHERE synced_at IS NULL ORDER BY id ASC LIMIT 50');

  let processed = 0;
  let errors = 0;

  for (const item of pending) {
    try {
      const data = JSON.parse(item.payload);
      if (item.operation === 'INSERT' || item.operation === 'UPDATE') {
        const { error } = await supabaseClient.from(item.table_name).upsert(data);
        if (error) throw error;
      } else if (item.operation === 'DELETE') {
        const { error } = await supabaseClient.from(item.table_name).delete().eq('id', item.record_id);
        if (error) throw error;
      }

      await db.runAsync(
        "UPDATE sync_queue SET synced_at = datetime('now'), sync_error = NULL WHERE id = ?",
        [item.id]
      );
      processed++;
    } catch (err: unknown) {
      errors++;
      await db.runAsync(
        'UPDATE sync_queue SET sync_error = ? WHERE id = ?',
        [err instanceof Error ? err.message : String(err), item.id]
      );
    }
  }

  return { processed, errors };
}
