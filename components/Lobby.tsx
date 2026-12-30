'use client';

import { useEffect, useState } from 'react';
import { GameMode, PlayMode, TeamId } from '@/lib/game/types';

export interface SeatDraft {
  id: string;
  name: string;
  avatar: string;
  isAI: boolean;
  team?: TeamId;
}

const AVATARS = ['🦊', '🐼', '🦁', '🐸', '🦉', '🐨'];

interface LobbyProps {
  initialCode?: string;
  onStartGame: (params: {
    roomCode: string;
    playMode: PlayMode;
    gameMode: GameMode;
    seats: SeatDraft[];
  }) => void;
  onResumeLocal?: () => void;
  hasSavedLocal?: boolean;
}

export default function Lobby({
  initialCode,
  onStartGame,
  onResumeLocal,
  hasSavedLocal,
}: LobbyProps) {
  const [playMode, setPlayMode] = useState<PlayMode>(initialCode ? 'online' : 'local');
  const [gameMode, setGameMode] = useState<GameMode>('ffa');
  const [playerCount, setPlayerCount] = useState<number>(4);
  const [roomCode, setRoomCode] = useState<string>(
  (initialCode || '').toUpperCase()
);

useEffect(() => {
  if (!initialCode) {
    setRoomCode(Math.random().toString(36).slice(2, 6).toUpperCase());
  }
}, [initialCode]);
  const [names, setNames] = useState<string[]>(['Player 1', 'Player 2', 'Player 3', 'Player 4']);
  const [teams, setTeams] = useState<TeamId[]>(['A', 'B', 'A', 'B']);
  const [fillWithAI, setFillWithAI] = useState<boolean>(false);
  const [aiCount, setAiCount] = useState<number>(0);

  const effectiveCount = gameMode === 'team' ? 4 : playerCount;
  const openSeats = Math.max(0, 4 - effectiveCount);
  const safeAiCount = fillWithAI ? Math.min(aiCount, openSeats) : 0;

  function handleStart() {
    const seats: SeatDraft[] = [];

    for (let i = 0; i < effectiveCount; i++) {
      seats.push({
        id: `p-${i + 1}`,
        name: names[i]?.trim() || `Player ${i + 1}`,
        avatar: AVATARS[i % AVATARS.length],
        isAI: false,
        team: gameMode === 'team' ? teams[i] : undefined,
      });
    }

    for (let j = 0; j < safeAiCount; j++) {
      const idx = effectiveCount + j;
      const team: TeamId | undefined =
        gameMode === 'team'
          ? seats.filter((s) => s.team === 'A').length < 2
            ? 'A'
            : 'B'
          : undefined;

      seats.push({
        id: `ai-${j + 1}`,
        name: `Bot ${j + 1}`,
        avatar: AVATARS[(idx + 2) % AVATARS.length],
        isAI: true,
        team,
      });
    }

    onStartGame({ roomCode, playMode, gameMode, seats });
  }

  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/room/${roomCode}` : `/room/${roomCode}`;
const [copied, setCopied] = useState(false);

async function handleCopyLink() {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(shareUrl);
    } else {
      throw new Error('Clipboard API unavailable');
    }
  } catch {
    const input = document.createElement('input');
    input.value = shareUrl;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
  }
  setCopied(true);
  setTimeout(() => setCopied(false), 2000);
}

  return (
    <div className="mx-auto max-w-2xl space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:p-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Family Ludo Setup</h1>

      {hasSavedLocal && onResumeLocal && (
        <div className="flex items-center justify-between rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40">
          <span className="text-sm text-amber-900 dark:text-amber-200">
            You have a saved local game.
          </span>
          <button
            type="button"
            onClick={onResumeLocal}
            className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-bold text-white"
          >
            Resume Game
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setPlayMode('local')}
          className={`rounded-xl border p-3 text-sm font-bold ${
            playMode === 'local'
              ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200'
              : 'border-slate-300 dark:border-slate-600'
          }`}
        >
          Couch Co-op
        </button>
        <button
          type="button"
          onClick={() => setPlayMode('online')}
          className={`rounded-xl border p-3 text-sm font-bold ${
            playMode === 'online'
              ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-200'
              : 'border-slate-300 dark:border-slate-600'
          }`}
        >
          Online Room
        </button>
      </div>

      {playMode === 'online' && (
        <div className="space-y-2 rounded-xl bg-slate-100 p-3 dark:bg-slate-900">
          <label className="block text-xs font-bold uppercase text-slate-500">Room Code</label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase().slice(0, 6))}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className={`rounded-lg px-3 py-2 text-sm font-bold text-white transition ${
                copied
                  ? 'bg-emerald-600'
                  : 'bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600'
              }`}
            >
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
          <p className="truncate text-xs text-slate-500">{shareUrl}</p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setGameMode('ffa')}
          className={`rounded-xl border p-3 text-sm font-bold ${
            gameMode === 'ffa'
              ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200'
              : 'border-slate-300 dark:border-slate-600'
          }`}
        >
          Free-for-All
        </button>
        <button
          type="button"
          onClick={() => {
            setGameMode('team');
            setPlayerCount(4);
          }}
          className={`rounded-xl border p-3 text-sm font-bold ${
            gameMode === 'team'
              ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-200'
              : 'border-slate-300 dark:border-slate-600'
          }`}
        >
          2v2 Teams
        </button>
      </div>

      {gameMode === 'ffa' && (
        <div className="flex items-center gap-3">
          <span className="text-sm font-semibold">Players:</span>
          {[2, 3, 4].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPlayerCount(n)}
              className={`rounded-lg px-3 py-1.5 text-sm font-bold ${
                playerCount === n ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-200 dark:bg-slate-700'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2">
        {Array.from({ length: effectiveCount }, (_, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="text-lg">{AVATARS[i % AVATARS.length]}</span>
            <input
              value={names[i] ?? ''}
              onChange={(e) => {
                const next = [...names];
                next[i] = e.target.value;
                setNames(next);
              }}
              placeholder={`Player ${i + 1}`}
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            />
            {gameMode === 'team' && (
              <select
                value={teams[i]}
                onChange={(e) => {
                  const next = [...teams];
                  next[i] = e.target.value as TeamId;
                  setTeams(next);
                }}
                className="rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
              >
                <option value="A">Team A</option>
                <option value="B">Team B</option>
              </select>
            )}
          </div>
        ))}
      </div>

      {openSeats > 0 && (
        <div className="space-y-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
          <label className="flex items-center gap-2 text-sm font-semibold">
            <input
              type="checkbox"
              checked={fillWithAI}
              onChange={(e) => setFillWithAI(e.target.checked)}
            />
            Fill empty seats with AI players? ({openSeats} open)
          </label>
          {fillWithAI && (
            <div className="flex items-center gap-2">
              <span className="text-sm">How many AI players:</span>
              <select
                value={safeAiCount}
                onChange={(e) => setAiCount(Number(e.target.value))}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm dark:bg-slate-900"
              >
                {Array.from({ length: openSeats + 1 }, (_, n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      <p className="text-xs text-slate-500">
        Colors are assigned at random when the game starts. In 2v2, teammates get opposite colors.
      </p>

      <button
        type="button"
        onClick={handleStart}
        className="w-full rounded-xl bg-blue-600 py-3 text-base font-bold text-white shadow hover:bg-blue-700"
      >
        Start Game
      </button>
    </div>
  );
}