'use client';

import { COLOR_STYLES, HOME_COLUMNS, MAIN_TRACK, getTokenCoord } from '@/lib/game/boardMap';
import { STAR_SQUARES } from '@/lib/game/config';
import { GameState, Token } from '@/lib/game/types';

interface BoardProps {
  state: GameState;
  activePlayerId: string;
  onMoveToken: (tokenId: number) => void;
}

export default function Board({ state, activePlayerId, onMoveToken }: BoardProps) {
  // Group tokens by "row-col" so multiple tokens share a square cleanly.
  const tokenMap = new Map<string, Array<{ token: Token; playerId: string }>>();
  for (const player of state.players) {
    for (const token of player.tokens) {
      const [r, c] = getTokenCoord(player.color, token.steps, token.id);
      const key = `${r}-${c}`;
      if (!tokenMap.has(key)) tokenMap.set(key, []);
      tokenMap.get(key)!.push({ token, playerId: player.id });
    }
  }

  function getCellBg(r: number, c: number): string {
    // Four 6x6 corner yards.
    if (r < 6 && c < 6) return COLOR_STYLES.red.light;
    if (r < 6 && c > 8) return COLOR_STYLES.green.light;
    if (r > 8 && c > 8) return COLOR_STYLES.yellow.light;
    if (r > 8 && c < 6) return COLOR_STYLES.blue.light;

    // Center 3x3 home area.
    if (r >= 6 && r <= 8 && c >= 6 && c <= 8) return 'bg-slate-200 dark:bg-slate-700';

    // Colored home columns.
    for (const [color, coords] of Object.entries(HOME_COLUMNS)) {
      if (coords.some(([hr, hc]) => hr === r && hc === c)) {
        return COLOR_STYLES[color as keyof typeof COLOR_STYLES].light;
      }
    }

    return 'bg-white dark:bg-slate-800';
  }

  function isStarSquare(r: number, c: number): boolean {
    const idx = MAIN_TRACK.findIndex(([tr, tc]) => tr === r && tc === c);
    return idx !== -1 && STAR_SQUARES.has(idx);
  }

  return (
    <div className="mx-auto aspect-square w-full max-w-[540px] overflow-hidden rounded-2xl border-4 border-slate-300 bg-slate-300 shadow-lg dark:border-slate-700 dark:bg-slate-700">
      <div className="grid h-full w-full grid-cols-15 grid-rows-15 gap-[1px]">
        {Array.from({ length: 15 }, (_, r) =>
          Array.from({ length: 15 }, (_, c) => {
            const key = `${r}-${c}`;
            const tokensHere = tokenMap.get(key) ?? [];
            const star = isStarSquare(r, c);

            return (
              <div
                key={key}
                className={`relative flex flex-wrap items-center justify-center p-[1px] ${getCellBg(r, c)}`}
              >
                {star && tokensHere.length === 0 && (
                  <span className="text-[10px] text-slate-400 sm:text-xs" aria-label="Safe square">
                    ★
                  </span>
                )}

                {tokensHere.map(({ token, playerId }) => {
                  const isValid =
                    state.phase === 'move' &&
                    playerId === activePlayerId &&
                    state.validTokenIds.includes(token.id);
                  const style = COLOR_STYLES[token.color];
                  const sizeClass = tokensHere.length > 1 ? 'h-2.5 w-2.5 sm:h-3 sm:w-3' : 'h-4 w-4 sm:h-5 sm:w-5';

                  return (
                    <button
                      key={`${playerId}-${token.id}`}
                      type="button"
                      disabled={!isValid}
                      onClick={() => onMoveToken(token.id)}
                      aria-label={`${token.color} token ${token.id + 1}`}
                      className={`${sizeClass} rounded-full border-2 border-white shadow transition-all duration-200 dark:border-slate-900 ${style.bg} ${
                        isValid
                          ? 'z-10 scale-125 cursor-pointer animate-bounce ring-2 ring-offset-1 ' + style.ring
                          : 'cursor-default'
                      }`}
                    />
                  );
                })}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}