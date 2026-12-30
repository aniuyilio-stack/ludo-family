import { TOTAL_STEPS_TO_FINISH } from './config';
import { getCurrentPlayer, getTrackIndex } from './engine';
import { GameState } from './types';

// Choose the best legal token ID for an AI player.
export function pickAIMove(state: GameState): number | null {
  if (state.validTokenIds.length === 0 || state.diceValue === null) return null;
  const player = getCurrentPlayer(state);
  const dice = state.diceValue;

  let bestTokenId = state.validTokenIds[0];
  let bestScore = -1;

  for (const tokenId of state.validTokenIds) {
    const token = player.tokens.find((t) => t.id === tokenId)!;
    const nextSteps = token.steps === -1 ? 0 : token.steps + dice;
    let score = nextSteps;

    // Prefer finishing a token.
    if (nextSteps === TOTAL_STEPS_TO_FINISH) score += 100;
    // Prefer leaving the yard on a 6.
    if (token.steps === -1) score += 60;

    // Prefer capturing an opponent.
    const nextTrack = getTrackIndex(player.color, nextSteps);
    if (nextTrack !== null) {
      const canCapture = state.players.some(
        (p) =>
          p.id !== player.id &&
          (state.gameMode !== 'team' || p.team !== player.team) &&
          p.tokens.some((t) => getTrackIndex(p.color, t.steps) === nextTrack)
      );
      if (canCapture) score += 80;
    }

    if (score > bestScore) {
      bestScore = score;
      bestTokenId = tokenId;
    }
  }

  return bestTokenId;
}