import {
  HOUSE_RULES,
  MAIN_TRACK_LENGTH,
  STAR_SQUARES,
  START_INDEX,
  TOKENS_PER_PLAYER,
  TOTAL_STEPS_TO_FINISH,
} from './config';
import { Color, GameMode, GameState, PlayMode, Player, TeamId } from './types';

// Return the global track index (0..51) for a token, or null if not on main track.
export function getTrackIndex(color: Color, steps: number): number | null {
  if (steps < 0 || steps > 50) return null;
  return (START_INDEX[color] + steps) % MAIN_TRACK_LENGTH;
}

// Shuffle an array in place using Fisher-Yates.
function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Create a new game with random colors.
// In 2v2 mode, teammates get opposite colors (red+yellow or green+blue).
export function createGameState(params: {
  roomCode: string;
  playMode: PlayMode;
  gameMode: GameMode;
  seats: Array<{ id: string; name: string; avatar: string; isAI: boolean; team?: TeamId }>;
}): GameState {
  const { roomCode, playMode, gameMode, seats } = params;
  const players: Player[] = [];
  let turnOrder: string[] = [];

  if (gameMode === 'team') {
    const teamA = seats.filter((s) => s.team === 'A');
    const teamB = seats.filter((s) => s.team === 'B');
    // Assign opposite color pairs randomly.
    const pairs: [Color, Color][] = [
      ['red', 'yellow'],
      ['green', 'blue'],
    ];
    const [pairA, pairB] = Math.random() < 0.5 ? pairs : [pairs[1], pairs[0]];
    const colorsA = shuffle(pairA);
    const colorsB = shuffle(pairB);

    teamA.forEach((s, i) => players.push(makePlayer(s, colorsA[i], 'A')));
    teamB.forEach((s, i) => players.push(makePlayer(s, colorsB[i], 'B')));

    // Alternate turn order between teams: A, B, A, B.
    turnOrder = [teamA[0].id, teamB[0].id, teamA[1].id, teamB[1].id];
  } else {
    const colors = shuffle(['red', 'green', 'yellow', 'blue'] as Color[]);
    seats.forEach((s, i) => players.push(makePlayer(s, colors[i])));
    turnOrder = players.map((p) => p.id);
  }

  return {
    roomCode,
    playMode,
    gameMode,
    players,
    turnOrder,
    currentTurnIndex: 0,
    diceValue: null,
    consecutiveSixes: 0,
    phase: 'roll',
    validTokenIds: [],
    lastMessage: `${players.find((p) => p.id === turnOrder[0])?.name}'s turn. Roll the dice.`,
    updatedAt: Date.now(),
  };
}

function makePlayer(
  seat: { id: string; name: string; avatar: string; isAI: boolean },
  color: Color,
  team?: TeamId
): Player {
  return {
    ...seat,
    color,
    team,
    tokens: Array.from({ length: TOKENS_PER_PLAYER }, (_, id) => ({
      id,
      color,
      steps: -1,
    })),
  };
}

// Check if a player can legally move a token with the given dice value.
export function getValidTokenIds(state: GameState, player: Player, dice: number): number[] {
  const valid: number[] = [];
  for (const token of player.tokens) {
    if (token.steps === TOTAL_STEPS_TO_FINISH) continue;
    if (token.steps === -1) {
      if (dice === HOUSE_RULES.rollToExitYard) valid.push(token.id);
    } else {
      const target = token.steps + dice;
      if (HOUSE_RULES.exactFinishRequired && target > TOTAL_STEPS_TO_FINISH) continue;
      valid.push(token.id);
    }
  }
  return valid;
}

// Roll the dice and update the game state.
export function rollDice(state: GameState, forcedValue?: number): GameState {
  if (state.phase !== 'roll') return state;
  const dice = forcedValue ?? Math.floor(Math.random() * 6) + 1;
  const activePlayer = getCurrentPlayer(state);

  // Check for three 6s in a row.
  const newSixes = dice === 6 ? state.consecutiveSixes + 1 : 0;
  if (newSixes >= HOUSE_RULES.maxConsecutiveSixes) {
    return advanceTurn(
      { ...state, diceValue: dice, consecutiveSixes: 0, validTokenIds: [] },
      `${activePlayer.name} rolled three 6s. Turn ends.`
    );
  }

  const validTokenIds = getValidTokenIds(state, activePlayer, dice);
  if (validTokenIds.length === 0) {
    return advanceTurn(
      { ...state, diceValue: dice, consecutiveSixes: newSixes, validTokenIds: [] },
      `${activePlayer.name} rolled ${dice}. No legal moves.`
    );
  }

  return {
    ...state,
    diceValue: dice,
    consecutiveSixes: newSixes,
    phase: 'move',
    validTokenIds,
    lastMessage: `${activePlayer.name} rolled ${dice}. Select a token to move.`,
    updatedAt: Date.now(),
  };
}

// Move a token and apply captures, bonus rolls, and win checks.
export function moveToken(state: GameState, tokenId: number): GameState {
  if (state.phase !== 'move' || state.diceValue === null) return state;
  if (!state.validTokenIds.includes(tokenId)) return state;

  const dice = state.diceValue;
  const players: Player[] = JSON.parse(JSON.stringify(state.players));
  const activePlayer = players.find((p) => p.id === state.turnOrder[state.currentTurnIndex])!;
  const token = activePlayer.tokens.find((t) => t.id === tokenId)!;

  token.steps = token.steps === -1 ? 0 : token.steps + dice;
  let message = `${activePlayer.name} moved a token.`;
  let captured = false;

  // Check for captures on the main track.
  const trackIndex = getTrackIndex(activePlayer.color, token.steps);
  if (trackIndex !== null && !STAR_SQUARES.has(trackIndex)) {
    for (const opponent of players) {
      if (opponent.id === activePlayer.id) continue;
      // In 2v2 mode, teammates never capture each other.
      if (state.gameMode === 'team' && opponent.team === activePlayer.team) continue;

      const onSquare = opponent.tokens.filter(
        (t) => getTrackIndex(opponent.color, t.steps) === trackIndex
      );

      // Two or more opponent tokens of one color form a safe zone.
      if (HOUSE_RULES.twoTokensMakeSafeZone && onSquare.length >= 2) continue;

      if (onSquare.length === 1) {
        onSquare[0].steps = -1;
        captured = true;
        message = `${activePlayer.name} captured ${opponent.name}'s token!`;
      }
    }
  }

  // Check win condition.
  const winner = checkWinner(state.gameMode, players);
  if (winner) {
    return {
      ...state,
      players,
      phase: 'finished',
      validTokenIds: [],
      winnerPlayerId: winner.winnerPlayerId,
      winnerTeam: winner.winnerTeam,
      lastMessage: winner.message,
      updatedAt: Date.now(),
    };
  }

  // Check for bonus roll (rolling a 6 or capturing an opponent).
  const getsBonusRoll =
    (dice === 6 && HOUSE_RULES.bonusRollOnSix) ||
    (captured && HOUSE_RULES.bonusRollOnCapture);

  if (getsBonusRoll) {
    return {
      ...state,
      players,
      diceValue: null,
      phase: 'roll',
      validTokenIds: [],
      lastMessage: `${message} Roll again!`,
      updatedAt: Date.now(),
    };
  }

  return advanceTurn({ ...state, players, validTokenIds: [] }, message);
}

function checkWinner(gameMode: GameMode, players: Player[]) {
  if (gameMode === 'team') {
    for (const team of ['A', 'B'] as TeamId[]) {
      const teamPlayers = players.filter((p) => p.team === team);
      const allHome = teamPlayers.every((p) =>
        p.tokens.every((t) => t.steps === TOTAL_STEPS_TO_FINISH)
      );
      if (allHome) {
        return {
          winnerTeam: team,
          message: `Team ${team} wins the game!`,
        };
      }
    }
    return null;
  }

  const finishedPlayer = players.find((p) =>
    p.tokens.every((t) => t.steps === TOTAL_STEPS_TO_FINISH)
  );
  if (finishedPlayer) {
    return {
      winnerPlayerId: finishedPlayer.id,
      message: `${finishedPlayer.name} wins the game!`,
    };
  }
  return null;
}

function advanceTurn(state: GameState, prefix: string): GameState {
  const nextIndex = (state.currentTurnIndex + 1) % state.turnOrder.length;
  const nextPlayer = state.players.find((p) => p.id === state.turnOrder[nextIndex])!;
  return {
    ...state,
    currentTurnIndex: nextIndex,
    diceValue: null,
    consecutiveSixes: 0,
    phase: 'roll',
    validTokenIds: [],
    lastMessage: `${prefix} ${nextPlayer.name}'s turn.`,
    updatedAt: Date.now(),
  };
}

export function getCurrentPlayer(state: GameState): Player {
  return state.players.find((p) => p.id === state.turnOrder[state.currentTurnIndex])!;
}