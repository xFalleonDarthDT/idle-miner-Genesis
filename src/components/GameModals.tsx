import { useState } from 'react';
import { Coins, Play, RotateCcw, Sparkles } from 'lucide-react';
import { formatCompactNumber, formatDuration, formatMoney } from '../tycoon/economy';

interface OfflineModalProps {
  open: boolean;
  secondsAway: number;
  earned: number;
  onClaim: (multiplier: number) => void;
}

export function OfflineModal({ open, secondsAway, earned, onClaim }: OfflineModalProps) {
  if (!open || earned <= 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="offline-title"
        className="w-full max-w-sm rounded-xl border border-white/15 bg-[#181c23] p-6 text-center shadow-2xl"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
          <Coins className="h-6 w-6" />
        </div>
        <h2 id="offline-title" className="mt-3 font-display text-xl font-bold text-white">
          Заводы работали без вас!
        </h2>
        <p className="mt-1 text-xs text-stone-400">
          Вы отсутствовали {formatDuration(secondsAway)}
        </p>

        <div className="my-4 rounded-lg border border-white/10 bg-[#12151a] py-3 font-mono-num text-2xl font-extrabold text-amber-400">
          +{formatMoney(earned)}
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onClaim(2)}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2.5 text-sm font-bold text-[#0f1318] hover:bg-amber-400"
          >
            <Sparkles className="h-4 w-4" />
            <span>Забрать x2 ({formatMoney(earned * 2)})</span>
          </button>
          <button
            type="button"
            onClick={() => onClaim(1)}
            className="min-h-[44px] rounded-lg border border-white/15 bg-white/8 px-4 py-2.5 text-xs font-semibold text-stone-200 hover:bg-white/15"
          >
            Забрать обычно
          </button>
        </div>
      </div>
    </div>
  );
}

interface PauseModalProps {
  open: boolean;
  cash: number;
  lifetimeCash: number;
  prestigeStars: number;
  totalClicks: number;
  onResume: () => void;
  onOpenSettings: () => void;
  onResetSave: () => void;
  onBackToTitle: () => void;
}

export function PauseModal({
  open,
  cash,
  lifetimeCash,
  prestigeStars,
  totalClicks,
  onResume,
  onOpenSettings,
  onResetSave,
  onBackToTitle,
}: PauseModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="w-full max-w-sm rounded-xl border border-white/15 bg-[#181c23] p-6 text-center shadow-2xl"
      >
        <h2 id="pause-title" className="font-display text-2xl font-bold text-white">
          Пауза и статистика
        </h2>

        <div className="mt-4 grid grid-cols-3 gap-2 border-y border-white/10 py-3 font-mono-num">
          <div>
            <div className="text-[11px] text-stone-400">Капитал</div>
            <div className="text-sm font-bold text-amber-400">{formatMoney(cash)}</div>
          </div>
          <div>
            <div className="text-[11px] text-stone-400">Карьера</div>
            <div className="text-sm font-bold text-white">{formatMoney(lifetimeCash)}</div>
          </div>
          <div>
            <div className="text-[11px] text-stone-400">Клики · ★</div>
            <div className="text-sm font-bold text-emerald-400 truncate">
              {formatCompactNumber(totalClicks)} · ★{formatCompactNumber(prestigeStars)}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onResume();
            }}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-amber-200/80 border-b-[3px] border-b-amber-800 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 px-4 py-2.5 text-sm font-extrabold text-[#0f1318] hover:brightness-110"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>Продолжить</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onOpenSettings();
            }}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-emerald-300/60 border-b-[3px] border-b-emerald-900 bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2.5 text-xs font-extrabold text-[#051610] hover:brightness-110"
          >
            <span>Настройки, Графика и Облако</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/8 px-4 py-2.5 text-xs font-semibold text-stone-200 hover:bg-white/15"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Начать новую игру</span>
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetSave();
                }}
                className="min-h-[44px] flex-1 rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500"
              >
                Удалить сейв
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-stone-300"
              >
                Отмена
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onBackToTitle();
            }}
            className="min-h-[40px] rounded-lg px-4 py-2 text-xs font-medium text-stone-400 hover:text-white"
          >
            На главный экран
          </button>
        </div>
      </div>
    </div>
  );
}
