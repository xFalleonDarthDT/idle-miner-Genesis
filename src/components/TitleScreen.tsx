import { Play } from 'lucide-react';
import backdropUrl from '../assets/images/tycoon_valley_backdrop_1798313297556.jpg';
import emblemUrl from '../assets/images/tycoon_emblem_coin_1798313300371.jpg';
import { formatCompactNumber, formatMoney } from '../tycoon/economy';

interface TitleScreenProps {
  hasSave: boolean;
  savedCash: number;
  savedStars: number;
  onStart: () => void;
}

export function TitleScreen({ hasSave, savedCash, savedStars, onStart }: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between overflow-hidden bg-[#041421]">
      <img
        src={backdropUrl}
        alt="Индустриальная долина"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#041421]/95 via-[#072a25]/82 to-transparent"
      />

      <div className="relative z-10 flex flex-1 items-center px-6 py-10 md:px-14">
        <div className="max-w-lg space-y-6">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 border-amber-300/80 bg-[#0b2520] shadow-lg shadow-amber-500/25">
              <img
                src={emblemUrl}
                alt="Эмблема Мега Завода"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>

            <svg
              viewBox="0 0 380 88"
              className="w-[min(340px,70vw)]"
              role="img"
              aria-label="Мега Завод — Новогодний Тайкун"
            >
              <polygon points="0,12 12,12 6,72 0,72" fill="#ef4444" />
              <text
                x="22"
                y="44"
                fill="#ffffff"
                fontFamily="'Outfit', sans-serif"
                fontSize="38"
                fontWeight="800"
                letterSpacing="1"
              >
                МЕГА ЗАВОД
              </text>
              <text
                x="22"
                y="72"
                fill="#fde047"
                fontFamily="'JetBrains Mono', monospace"
                fontSize="14"
                fontWeight="800"
                letterSpacing="2"
              >
                🎄 НОВОГОДНИЙ СЕЗОН · 50 ЦЕХОВ
              </text>
            </svg>
          </div>

          <p className="max-w-md text-sm leading-relaxed text-emerald-50 md:text-base">
            Классические прокручиваемые карьеры и цеха: 50 производств, 50 менеджеров, рождественский снегопад, налоги государству, реалистичные настройки и перерождения за рубинами!
          </p>

          {hasSave && (
            <div className="flex items-center gap-3 text-xs font-mono-num text-amber-200">
              <span>Сохранение: {formatMoney(savedCash)}</span>
              <span aria-hidden="true">·</span>
              <span>Престиж ★ {formatCompactNumber(savedStars)}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="xmas-btn-red xmas-snow-cap flex min-h-[48px] items-center gap-2.5 rounded-lg px-8 py-3 font-display text-base font-extrabold focus-visible:outline-2 focus-visible:outline-white"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>{hasSave ? 'Продолжить империю' : 'Начать игру'}</span>
            </button>
          </div>
        </div>
      </div>

      <footer className="relative z-10 px-6 pb-5 md:px-14">
        <p className="text-xs font-medium text-emerald-100/85">
          ❄️ Авто-добыча 24/7 · Ловите подарочных дронов · Рубины только с перерождений · Enter — старт
        </p>
      </footer>
    </div>
  );
}
