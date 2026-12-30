'use client';

import { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Board from '@/components/Board';
import Dice from '@/components/Dice';
import RulesModal from '@/components/RulesModal';
import { COLOR_STYLES } from '@/lib/game/boardMap';
import { getCurrentPlayer, moveToken, rollDice } from '@/lib/game/engine';
import { GameState } from '@/lib/game/types';
import { getSupabase, loadRoomState, saveRoomState } from '@/lib/supabase';

function RoomContent() {
  const params = useParams<{ code: string }>();
  const code = (params.code || '').toUpperCase();
  const seatStorageKey = `ludo_seat_${code}`;

  const [game, setGame] = useState<GameState | null>(null);
  const [claimedSeatId, setClaimedSeatId] = useState<string | null>(null);
  const [rolling, setRolling] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  // Load any saved seat choice for this room code.
  useEffect(() => {
    if (!code || typeof window === 'undefined') return;
    const savedSeat = window.localStorage.getItem(seatStorageKey);
    if (savedSeat) setClaimedSeatId(savedSeat);
  }, [code, seatStorageKey]);

  // Load the room state and subscribe to live updates.
  useEffect(() => {
    if (!code) return;
    loadRoomState(code).then((state) => {
      if (state) setGame(state);
    });

    const sb = getSupabase();
    const channel = sb
      ?.channel(`room-${code}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'rooms', filter: `code=eq.${code}` },
        (payload) => {
          const next = (payload.new as { state?: GameState } | undefined)?.state;
          if (next) setGame(next);
        }
      )
      .subscribe();

    const poll = setInterval(() => {
      loadRoomState(code).then((state) => {
        if (state) setGame(state);
      });
    }, 3000);

    return () => {
      clearInterval(poll);
      if (channel && sb) sb.removeChannel(channel);
    };
  }, [code]);

  function claimSeat(playerId: string) {
    setClaimedSeatId(playerId);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(seatStorageKey, playerId);
    }
  }

  function clearSeat() {
    setClaimedSeatId(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(seatStorageKey);
    }
  }

  async function handleRoll() {
    if (!game || rolling || game.phase !== 'roll') return;
    const activePlayer = getCurrentPlayer(game);
    if (activePlayer.id !== claimedSeatId) return;

    setRolling(true);
    setTimeout(async () => {
      const next = rollDice(game);
      setGame(next);
      await saveRoomState(next);
      setRolling(false);
    }, 350);
  }

  async function handleMove(tokenId: number) {
    if (!game || game.phase !== 'move') return;
    const activePlayer = getCurrentPlayer(game);
    if (activePlayer.id !== claimedSeatId) return;

    const next = moveToken(game, tokenId);
    setGame(next);
    await saveRoomState(next);
  }

  if (!game) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <p className="text-sm font-semibold">Loading room {code}...</p>
      </main>
    );
  }

  // Ask the player to claim a human seat before they play.
  const myPlayer = game.players.find((p) => p.id === claimedSeatId && !p.isAI);
  if (!myPlayer) {
    const humanSeats = game.players.filter((p) => !p.isAI);
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4 dark:bg-slate-950">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Room {code} — Who are you?
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Select your name. You can only control your own tokens.
          </p>
          <div className="space-y-2">
            {humanSeats.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => claimSeat(p.id)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-300 p-3 text-left font-semibold hover:bg-slate-50 dark:border-slate-600 dark:hover:bg-slate-700"
              >
                <span className="flex items-center gap-2">
                  <span className={`h-3.5 w-3.5 rounded-full ${COLOR_STYLES[p.color].bg}`} />
                  <span>{p.avatar}</span>
                  <span>{p.name}</span>
                </span>
                <span className="text-xs uppercase text-slate-500">{p.color}</span>
              </button>
            ))}
          </div>
        </div>
      </main>
    );
  }

  const activePlayer = getCurrentPlayer(game);
  const isMyTurn = activePlayer.id === myPlayer.id;

  return (
    <main className="min-h-screen bg-slate-100 p-3 text-slate-900 dark:bg-slate-950 dark:text-slate-100 sm:p-6">
      <div className="mx-auto mb-4 flex max-w-5xl items-center justify-between gap-2">
        <div className="font-bold">Room: {code}</div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearSeat}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            Switch Seat
          </button>
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
          >
            Rules
          </button>
        </div>
      </div>

      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-5 lg:grid-cols-[1fr_240px]">
        <section className="space-y-3">
          <div className="rounded-xl bg-white p-3 text-center text-sm font-semibold dark:bg-slate-800">
            {game.lastMessage}
          </div>
          <Board
            state={game}
            activePlayerId={isMyTurn ? activePlayer.id : ''}
            onMoveToken={handleMove}
          />
        </section>

        <aside className="flex flex-col items-center gap-4 rounded-2xl bg-white p-4 dark:bg-slate-800">
          <div className="text-center">
            <div className="text-xs uppercase text-slate-500">You are</div>
            <div className="text-sm font-bold">
              {myPlayer.avatar} {myPlayer.name}
            </div>
          </div>

          <div className="text-center">
            <div className="text-xs uppercase text-slate-500">Current Turn</div>
            <div className="text-base font-bold">
              {activePlayer.avatar} {activePlayer.name}
            </div>
          </div>

          <Dice
            value={game.diceValue}
            rolling={rolling}
            canRoll={game.phase === 'roll' && isMyTurn && !activePlayer.isAI}
            onRoll={handleRoll}
            colorClass={COLOR_STYLES[activePlayer.color].bg}
          />

          {!isMyTurn && game.phase !== 'finished' && (
            <p className="text-center text-xs text-slate-500">
              Waiting for {activePlayer.name}...
            </p>
          )}
        </aside>
      </div>

      <RulesModal open={rulesOpen} onClose={() => setRulesOpen(false)} />
    </main>
  );
}
export default function RoomPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center p-6">
          <p className="text-sm font-semibold">Loading room...</p>
        </main>
      }
    >
      <RoomContent />
    </Suspense>
  );
}