// app/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Lobby, { SeatDraft } from '@/components/Lobby';
import Board from '@/components/Board';
import Dice from '@/components/Dice';
import RulesModal from '@/components/RulesModal';
import { COLOR_STYLES } from '@/lib/game/boardMap';
import { createGameState, getCurrentPlayer, moveToken, rollDice } from '@/lib/game/engine';
import { pickAIMove } from '@/lib/game/ai';
import { GameMode, GameState, PlayMode } from '@/lib/game/types';
import { clearLocalGame, loadLocalGame, saveLocalGame } from '@/lib/storage';
import { saveRoomState } from '@/lib/supabase';

export default function HomePage() {
  const router = useRouter();
  const [game, setGame] = useState<GameState | null>(null);
  const [rolling, setRolling] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [hasSaved, setHasSaved] = useState(false);

  useEffect(() => {
    setHasSaved(Boolean(loadLocalGame()));
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  // Run AI turns automatically.
  useEffect(() => {
    if (!game || game.phase === 'finished') return;
    const active = getCurrentPlayer(game);
    if (!active.isAI) return;

    const timer = setTimeout(() => {
      if (game.phase === 'roll') {
        handleRoll();
      } else if (game.phase === 'move') {
        const aiTokenId = pickAIMove(game);
        if (aiTokenId !== null) handleMove(aiTokenId);
      }
    }, 650);

    return () => clearTimeout(timer);
  });

  async function persist(next: GameState) {
    setGame(next);
    if (next.playMode === 'local') {
      saveLocalGame(next);
      setHasSaved(true);
    } else {
      await saveRoomState(next);
    }
  }

  async function handleStart(params: {
    roomCode: string;
    playMode: PlayMode;
    gameMode: GameMode;
    seats: SeatDraft[];
  }) {
    const state = createGameState(params);
    if (params.playMode === 'online') {
      await saveRoomState(state);
      router.push(`/room/${params.roomCode}`);
      return;
    }
    await persist(state);
  }

  function handleRoll() {
    if (!game || rolling || game.phase !== 'roll') return;
    setRolling(true);
    setTimeout(() => {
      const next = rollDice(game);
      persist(next);
      setRolling(false);
    }, 350);
  }

  function handleMove(tokenId: number) {
    if (!game || game.phase !== 'move') return;
    const next = moveToken(game, tokenId);
    persist(next);
  }

  const activePlayer = game ? getCurrentPlayer(game) : null;

  return (
    <main className="min-h-screen bg-slate-100 p-3 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6">
      <div className="mx-auto mb-4 flex max-w-6xl items-center justify-between">
        <button
          type="button"
          onClick={() => setGame(null)}
          className="text-lg font-extrabold tracking-tight"
        >
          Family Ludo
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            Rules
          </button>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            {dark ? 'Light Mode' : 'Dark Mode'}
          </button>
        </div>
      </div>

      {!game ? (
        <Lobby
          onStartGame={handleStart}
          hasSavedLocal={hasSaved}
          onResumeLocal={() => {
            const saved = loadLocalGame();
            if (saved) setGame(saved);
          }}
        />
      ) : (
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_540px_260px]">
          {/* Left: Players & Team Scores */}
          <aside className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
            <h2 className="text-sm font-bold uppercase text-slate-500">Players</h2>
            {game.players.map((p) => {
              const homeCount = p.tokens.filter((t) => t.steps === 56).length;
              const isTurn = p.id === activePlayer?.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between rounded-xl border p-2.5 ${
                    isTurn ? 'border-slate-900 bg-slate-50 dark:border-white dark:bg-slate-900' : 'border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`h-3.5 w-3.5 rounded-full ${COLOR_STYLES[p.color].bg}`} />
                    <span>{p.avatar}</span>
                    <div>
                      <div className="text-sm font-bold">{p.name}</div>
                      {game.gameMode === 'team' && (
                        <div className="text-xs text-slate-500">Team {p.team}</div>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-bold">{homeCount}/4 Home</span>
                </div>
              );
            })}
            <button
              type="button"
              onClick={() => {
                clearLocalGame();
                setHasSaved(false);
                setGame(null);
              }}
              className="mt-2 w-full rounded-lg border border-slate-300 py-2 text-xs font-bold dark:border-slate-600"
            >
              Reset Game
            </button>
          </aside>

          {/* Center: Board */}
          <section className="space-y-3">
            <div className="rounded-xl bg-white px-4 py-2.5 text-center text-sm font-semibold shadow-sm dark:bg-slate-800">
              {game.lastMessage}
            </div>
            <Board
              state={game}
              activePlayerId={activePlayer!.id}
              onMoveToken={handleMove}
            />
          </section>

          {/* Right: Dice Controls */}
          <aside className="flex flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-800">
            <div className="text-center">
              <div className="text-xs uppercase text-slate-500">Current Turn</div>
              <div className="text-lg font-bold">
                {activePlayer?.avatar} {activePlayer?.name}
              </div>
            </div>
            <Dice
              value={game.diceValue}
              rolling={rolling}
              canRoll={game.phase === 'roll' && !activePlayer?.isAI}
              onRoll={handleRoll}
              colorClass={activePlayer ? COLOR_STYLES[activePlayer.color].bg : 'bg-blue-600'}
            />
          </aside>
        </div>
      )}

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </main>
  );
}