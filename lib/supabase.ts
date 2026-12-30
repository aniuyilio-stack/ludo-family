import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { GameState } from './game/types';

let client: SupabaseClient | null = null;

// Return a Supabase client if environment variables exist.
export function getSupabase(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) return null;
  if (!client) client = createClient(url, key);
  return client;
}

// Save or update a room state in Supabase.
export async function saveRoomState(state: GameState): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;

  const { error } = await sb.from('rooms').upsert({
    code: state.roomCode,
    state,
    updated_at: new Date().toISOString(),
  });

  if (error) {
    console.error('saveRoomState failed:', error.message, error);
    return false;
  }
  return true;
}

// Load a room state from Supabase.
export async function loadRoomState(code: string): Promise<GameState | null> {
  const sb = getSupabase();
  if (!sb) return null;

  const { data, error } = await sb
    .from('rooms')
    .select('state')
    .eq('code', code.toUpperCase())
    .single();

  if (error || !data) {
    console.error('loadRoomState failed:', error?.message ?? 'No data', error);
    return null;
  }

  return data.state as GameState;
}