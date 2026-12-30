'use client';

interface DiceProps {
  value: number | null;
  rolling: boolean;
  canRoll: boolean;
  onRoll: () => void;
  colorClass: string;
}

const DOT_POSITIONS: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export default function Dice({ value, rolling, canRoll, onRoll, colorClass }: DiceProps) {
  const dots = value ? DOT_POSITIONS[value] : [];

  return (
    <div className="flex flex-col items-center gap-3">
      <div
        className={`grid h-16 w-16 grid-cols-3 grid-rows-3 gap-1 rounded-2xl border-2 border-slate-300 bg-white p-2 shadow-md transition-transform dark:border-slate-600 dark:bg-slate-800 ${
          rolling ? 'animate-spin' : ''
        }`}
        aria-label={value ? `Dice shows ${value}` : 'Dice ready to roll'}
      >
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="flex items-center justify-center">
            {dots.includes(i) && (
              <span className="h-2.5 w-2.5 rounded-full bg-slate-900 dark:bg-slate-100" />
            )}
          </div>
        ))}
      </div>

      <button
        type="button"
        onClick={onRoll}
        disabled={!canRoll || rolling}
        className={`w-full rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${colorClass}`}
      >
        {rolling ? 'Rolling...' : 'Roll Dice'}
      </button>
    </div>
  );
}