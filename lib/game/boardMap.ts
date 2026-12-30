import { Color } from './types';

export type Coord = [number, number]; // [row, col]

// The 52-square main track in clockwise order starting at Red's start (row 6, col 1).
export const MAIN_TRACK: Coord[] = [
  // Red arm (moving right)
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  // Green arm (moving up)
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  // Top turn
  [0, 7],
  // Green arm (moving down)
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  // Yellow arm (moving right)
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  // Right turn
  [7, 14],
  // Yellow arm (moving left)
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  // Blue arm (moving down)
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  // Bottom turn
  [14, 7],
  // Blue arm (moving up)
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  // Red arm (moving left)
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  // Left turn
  [7, 0], [6, 0],
];

// Home column squares (steps 51 to 55) and final finish square (step 56).
export const HOME_COLUMNS: Record<Color, Coord[]> = {
  red: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
  green: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  yellow: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
  blue: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
};

// Yard slots for tokens waiting to enter the track (4 per color).
export const YARD_SLOTS: Record<Color, Coord[]> = {
  red: [[2, 2], [2, 3], [3, 2], [3, 3]],
  green: [[2, 11], [2, 12], [3, 11], [3, 12]],
  yellow: [[11, 11], [11, 12], [12, 11], [12, 12]],
  blue: [[11, 2], [11, 3], [12, 2], [12, 3]],
};

// Start index on MAIN_TRACK for each color.
const START_OFFSET: Record<Color, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

// Return the [row, col] coordinate for a token.
export function getTokenCoord(color: Color, steps: number, tokenId: number): Coord {
  if (steps === -1) return YARD_SLOTS[color][tokenId];
  if (steps >= 51) return HOME_COLUMNS[color][Math.min(steps - 51, 5)];
  const index = (START_OFFSET[color] + steps) % MAIN_TRACK.length;
  return MAIN_TRACK[index];
}

// Tailwind color classes for each player color.
export const COLOR_STYLES: Record<Color, { bg: string; light: string; ring: string; text: string }> = {
  red: { bg: 'bg-red-500', light: 'bg-red-200 dark:bg-red-900/60', ring: 'ring-red-400', text: 'text-red-600 dark:text-red-400' },
  green: { bg: 'bg-green-500', light: 'bg-green-200 dark:bg-green-900/60', ring: 'ring-green-400', text: 'text-green-600 dark:text-green-400' },
  yellow: { bg: 'bg-amber-400', light: 'bg-amber-200 dark:bg-amber-900/60', ring: 'ring-amber-300', text: 'text-amber-600 dark:text-amber-400' },
  blue: { bg: 'bg-blue-500', light: 'bg-blue-200 dark:bg-blue-900/60', ring: 'ring-blue-400', text: 'text-blue-600 dark:text-blue-400' },
};