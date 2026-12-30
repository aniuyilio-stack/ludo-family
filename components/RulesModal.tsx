'use client';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export default function RulesModal({ open, onClose }: RulesModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-800">
        <h2 className="mb-3 text-xl font-bold text-slate-900 dark:text-white">Game Rules</h2>
        <ul className="space-y-2 text-sm text-slate-700 dark:text-slate-200">
          <li>• Roll a 6 to move a token out of the yard.</li>
          <li>• Roll a 6 to get a bonus roll.</li>
          <li>• Three 6s in a row void the third roll. Your turn ends.</li>
          <li>• Move a token if a legal move exists.</li>
          <li>• Capture an opponent token to send it home. Get a bonus roll.</li>
          <li>• Star squares and home columns are safe squares.</li>
          <li>• Two tokens of one color on a square make a safe zone.</li>
          <li>• Opponents cannot capture a safe zone. They can pass over it.</li>
          <li>• In 2v2 mode, teammates never capture each other.</li>
          <li>• Land exactly on the final square to finish a token.</li>
        </ul>
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white dark:bg-white dark:text-slate-900"
        >
          Close
        </button>
      </div>
    </div>
  );
}