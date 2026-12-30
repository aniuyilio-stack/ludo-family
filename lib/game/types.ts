export type Color = 'red' | 'green' | 'yellow' | 'blue';
export type GameMode = 'ffa' | 'team';
export type PlayMode = 'local' | 'online';
export type TeamId = 'A' | 'B';

export interface Token {
  id: number; // 0 to 3
  color: Color;
  // -1 = in yard, 0..50 = main track steps, 51..55 = home column, 56 = finished
  steps: number;
}

export interface Player {
  id: string;
  name: string;
  color: Color;
  avatar: string;
  isAI: boolean;
  team?: TeamId;
  tokens: Token[];
}

export interface GameState {
  roomCode: string;
  playMode: PlayMode;
  gameMode: GameMode;
  players: Player[];
  // Order of player IDs for turns.
  turnOrder: string[];
  currentTurnIndex: number;
  diceValue: number | null;
  consecutiveSixes: number;
  phase: 'roll' | 'move' | 'finished';
  // IDs of tokens the active player can legally move.
  validTokenIds: number[];
  winnerPlayerId?: string;
  winnerTeam?: TeamId;
  lastMessage: string;
  updatedAt: number;
  // Add inside your GameState type (optional fields keep old rooms working)
  hostId?: string;                  // Client ID of the player who created the room
  status?: 'lobby' | 'playing' | 'ended';
  endedReason?: string;             // e.g. "Host ended the game."
  kickedIds?: string[];             // Client IDs blocked from rejoining this room
}