import { GameState } from './game/types';

const STORAGE_KEY = 'ludo_family_saved_game_v1';

// Save a local game to browser storage.
export function saveLocalGame(state: GameState): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Load a saved local game from browser storage.
export function loadLocalGame(): GameState | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as GameState;
  } catch {
    return null;
  }
}

// Delete the saved local game.
export function clearLocalGame(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(STORAGE_KEY);
}