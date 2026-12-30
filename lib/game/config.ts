// House rules for the Ludo game. Change values here to adjust rules.
export const HOUSE_RULES = {
  // Roll a 6 to move a token out of the yard.
  rollToExitYard: 6,
  // Roll a 6 to get a bonus roll.
  bonusRollOnSix: true,
  // Three 6s in a row void the third roll and end the turn.
  maxConsecutiveSixes: 3,
  // Two tokens of one color on a square make a safe zone.
  twoTokensMakeSafeZone: true,
  // Players can move past an opponent safe zone.
  canPassOverSafeZone: true,
  // A player gets a bonus roll after a capture.
  bonusRollOnCapture: true,
  // A player must move a token if a legal move exists.
  mustMoveIfPossible: true,
  // A token must land exactly on the final home square.
  exactFinishRequired: true,
};

// Classic 52-square main track length.
export const MAIN_TRACK_LENGTH = 52;
// Home column length before the final finish square (0 to 5 = 6 steps).
export const HOME_COLUMN_LENGTH = 5;
// Total steps a token travels from its start square to the finish square.
export const TOTAL_STEPS_TO_FINISH = 56;
// Number of tokens per player.
export const TOKENS_PER_PLAYER = 4;

// Start square index on the 52-square main track for each seat.
export const START_INDEX: Record<string, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

// Star squares on the main track. These squares are always safe.
export const STAR_SQUARES = new Set([0, 8, 13, 21, 26, 34, 39, 47]);