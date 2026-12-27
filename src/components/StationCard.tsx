import { Gauge, Lock } from 'lucide-react';
import {
  calcMaxAffordable,
  calcUpgradeCost,
  formatCompactNumber,
  formatMoney,
  getMilestoneMultiplier,
  getNextMilestone,
  getStationDiscount,
  getStationEffectiveCycleSeconds,
  getStationIncomePerSec,
  type BuyMode,
  type StationDef,
  type TycoonSaveState,
} from '../tycoon/economy';
import {
  getStationCardSkin,
  type CardParticleKind,
  type CardSvgMotif,
} from '../tycoon/cardSkins';

interface StationCardProps {
  def: StationDef;
  idx: number;
  state: TycoonSaveState;
  buyMode: BuyMode;
  onUnlock: (stationId: string) => void;
  onUpgrade: (stationId: string) => void;
}

function CardParticles({
  kind,
  seed,
  color,
  accent,
}: {
  kind: CardParticleKind;
  seed: number;
  color: string;
  accent: string;
}) {
  const dots = [0, 1, 2, 3, 4].map((i) => {
    const left = 8 + ((seed * 19 + i * 21) % 84);
    const top = 14 + ((seed * 13 + i * 17) % 72);
    const dur = 2.4 + ((seed + i * 3) % 5) * 0.65;
    const delay = ((seed * 0.31 + i * 0.72) % 3.2).toFixed(2);
    const size = 4 + ((seed + i) % 3) * 2;
    const col = i % 2 === 0 ? color : accent;
    return { left, top, dur, delay, size, col, i };
  });

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[1]">
      {dots.map((d) => {
        if (kind === 'snow' || kind === 'leaves' || kind === 'petals') {
          return (
            <span
              key={d.i}
              className="card-pt-drift absolute select-none leading-none"
              style={{
                left: `${d.left}%`,
                top: `${(d.i * 15) % 45}%`,
                fontSize: `${d.size + 4}px`,
                color: kind === 'snow' ? '#e0f2fe' : d.col,
                textShadow: `0 0 6px ${d.col}`,
                animationDuration: `${d.dur + 1.2}s`,
                animationDelay: `${d.delay}s`,
              }}
            >
              {kind === 'snow' ? '❄' : kind === 'leaves' ? '✦' : '✿'}
            </span>
          );
        }
        if (kind === 'stars') {
          return (
            <span
              key={d.i}
              className="card-pt-twinkle absolute select-none leading-none"
              style={{
                left: `${d.left}%`,
                top: `${d.top}%`,
                fontSize: `${d.size + 5}px`,
                color: d.col,
                textShadow: `0 0 8px ${d.col}`,
                animationDuration: `${d.dur * 0.85}s`,
                animationDelay: `${d.delay}s`,
              }}
            >
              ★
            </span>
          );
        }
        if (kind === 'bolts') {
          return (
            <span
              key={d.i}
              className="card-pt-bolt absolute rounded-full"
              style={{
                left: `${d.left}%`,
                top: `${d.top}%`,
                width: '2px',
                height: `${d.size + 8}px`,
                backgroundColor: d.col,
                boxShadow: `0 0 8px ${d.col}`,
                animationDuration: `${d.dur * 0.75}s`,
                animationDelay: `${d.delay}s`,
              }}
            />
          );
        }
        if (kind === 'bits') {
          return (
            <span
              key={d.i}
              className="card-pt-rise absolute font-mono text-[9px] font-black opacity-75"
              style={{
                left: `${d.left}%`,
                bottom: '6px',
                color: d.col,
                textShadow: `0 0 6px ${d.col}`,
                animationDuration: `${d.dur + 0.6}s`,
                animationDelay: `${d.delay}s`,
              }}
            >
              {d.i % 2 === 0 ? '1' : '0'}
            </span>
          );
        }
        if (kind === 'orbs' || kind === 'bubbles') {
          return (
            <span
              key={d.i}
              className="card-pt-orb absolute rounded-full"
              style={{
                left: `${d.left}%`,
                top: `${d.top}%`,
                width: `${d.size + 4}px`,
                height: `${d.size + 4}px`,
                border: kind === 'bubbles' ? `1.5px solid ${d.col}` : 'none',
                background:
                  kind === 'bubbles'
                    ? 'rgba(255,255,255,0.12)'
                    : `radial-gradient(circle, ${d.col} 0%, transparent 72%)`,
                animationDuration: `${d.dur}s`,
                animationDelay: `${d.delay}s`,
              }}
            />
          );
        }
        // sparks / embers
        return (
          <span
            key={d.i}
            className="card-pt-rise absolute rounded-full"
            style={{
              left: `${d.left}%`,
              bottom: '8px',
              width: `${d.size}px`,
              height: `${d.size}px`,
              backgroundColor: d.col,
              boxShadow: `0 0 8px ${d.col}`,
              animationDuration: `${d.dur}s`,
              animationDelay: `${d.delay}s`,
            }}
          />
        );
      })}
    </div>
  );
}

function CardMotifSvg({
  motif,
  color,
  accent,
}: {
  motif: CardSvgMotif;
  color: string;
  accent: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className="pointer-events-none absolute -right-1 -bottom-1 z-[1] h-20 w-20 opacity-[0.28]"
    >
      {motif === 'gear' && (
        <g className="motif-spin" stroke={accent} strokeWidth="2.5" fill="none">
          <circle cx="32" cy="32" r="14" stroke={color} />
          <circle cx="32" cy="32" r="6" fill={accent} fillOpacity="0.45" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect
              key={a}
              x="29"
              y="8"
              width="6"
              height="9"
              rx="1.5"
              fill={color}
              transform={`rotate(${a} 32 32)`}
            />
          ))}
        </g>
      )}
      {motif === 'crystal' && (
        <g className="motif-bob">
          <polygon points="32,6 50,24 32,58 14,24" fill={color} fillOpacity="0.35" stroke={accent} strokeWidth="2" />
          <polygon points="32,6 42,24 32,58" fill={accent} fillOpacity="0.32" />
          <line x1="14" y1="24" x2="50" y2="24" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.5" />
        </g>
      )}
      {motif === 'flame' && (
        <g className="motif-flame">
          <path d="M32 6 C46 22 52 34 46 48 C41 56 23 56 18 48 C12 34 20 22 32 6Z" fill={color} fillOpacity="0.55" stroke={accent} strokeWidth="1.8" />
          <path d="M32 22 C40 31 42 39 38 48 C35 52 29 52 26 48 C22 39 25 31 32 22Z" fill={accent} fillOpacity="0.8" />
        </g>
      )}
      {motif === 'bolt' && (
        <g className="motif-bob">
          <polygon points="36,4 14,34 30,34 24,60 50,26 34,26" fill={accent} stroke={color} strokeWidth="2" strokeLinejoin="round" />
        </g>
      )}
      {motif === 'rocket' && (
        <g className="motif-bob" stroke={accent} strokeWidth="2" fill="none">
          <path d="M32 6 C42 16 44 30 42 44 L22 44 C20 30 22 16 32 6Z" fill={color} fillOpacity="0.45" />
          <circle cx="32" cy="24" r="5" fill={accent} />
          <path d="M22 36 L14 48 L22 44Z" fill={accent} />
          <path d="M42 36 L50 48 L42 44Z" fill={accent} />
        </g>
      )}
      {motif === 'atom' && (
        <g stroke={accent} strokeWidth="1.8" fill="none">
          <ellipse cx="32" cy="32" rx="26" ry="10" className="motif-spin" />
          <ellipse cx="32" cy="32" rx="26" ry="10" className="motif-spin-rev" transform="rotate(60 32 32)" />
          <ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(-60 32 32)" stroke={color} />
          <circle cx="32" cy="32" r="5.5" fill={color} />
        </g>
      )}
      {motif === 'tree' && (
        <g className="motif-bob">
          <polygon points="32,8 16,28 48,28" fill={color} stroke={accent} strokeWidth="1.6" />
          <polygon points="32,20 12,42 52,42" fill={color} fillOpacity="0.8" stroke={accent} strokeWidth="1.6" />
          <polygon points="32,32 8,54 56,54" fill={color} fillOpacity="0.6" stroke={accent} strokeWidth="1.6" />
          <rect x="28" y="54" width="8" height="7" fill={accent} />
        </g>
      )}
      {motif === 'crown' && (
        <g className="motif-bob">
          <path d="M8 46 L12 18 L24 30 L32 10 L40 30 L52 18 L56 46 Z" fill={color} fillOpacity="0.6" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="10" y="48" width="44" height="6" rx="2" fill={accent} />
        </g>
      )}
      {motif === 'wave' && (
        <g stroke={accent} strokeWidth="2.8" fill="none" strokeLinecap="round">
          <path d="M4 26 Q18 10 32 26 T60 26" className="motif-bob" />
          <path d="M4 38 Q18 22 32 38 T60 38" stroke={color} />
          <path d="M4 50 Q18 34 32 50 T60 50" strokeOpacity="0.7" />
        </g>
      )}
      {motif === 'radar' && (
        <g fill="none" stroke={accent} strokeWidth="2">
          <circle cx="32" cy="32" r="22" strokeOpacity="0.55" />
          <circle cx="32" cy="32" r="14" className="motif-radar" stroke={color} />
          <line x1="32" y1="32" x2="32" y2="10" className="motif-spin-fast" stroke={accent} strokeWidth="2.5" />
          <circle cx="32" cy="32" r="4" fill={color} />
        </g>
      )}
    </svg>
  );
}

export function StationCard({
  def,
  idx,
  state,
  buyMode,
  onUnlock,
  onUpgrade,
}: StationCardProps) {
  const prog = state.stations[def.id];
  const isBoosted = (prog?.boostRemaining ?? 0) > 0 || state.feverRemaining > 0;
  const skin = getStationCardSkin(idx, def.accentColor, isBoosted);

  const frameClip =
    skin.frameStyle === 'chamfer'
      ? { clipPath: 'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))' }
      : undefined;

  if (!prog?.unlocked) {
    const canUnlock = state.cash >= def.unlockCost;
    const pct = Math.min(100, Math.max(0, (state.cash / Math.max(0.01, def.unlockCost)) * 100));
    return (
      <div
        data-testid={`station-card-${def.id}`}
        style={{ ...skin.style, ...frameClip }}
        className={`station-card-fx ${skin.textureClass} flex items-center justify-between gap-3 rounded-xl border-2 p-3 opacity-95`}
      >
        <CardParticles kind={skin.particleKind} seed={idx + 3} color={skin.glowColor} accent={skin.secondaryColor} />
        <CardMotifSvg motif={skin.svgMotif} color={skin.glowColor} accent={skin.secondaryColor} />

        <div aria-hidden="true" className="pointer-events-none absolute top-0 left-3 right-3 z-10 flex items-center justify-between opacity-75">
          {skin.garlandColors.map((col, gIdx) => (
            <span
              key={gIdx}
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: col, boxShadow: `0 0 6px ${col}` }}
            />
          ))}
        </div>

        <div className="relative z-10 min-w-0">
          <div className="flex items-center gap-2 text-sm font-extrabold text-white drop-shadow">
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/40 text-sm shadow-md"
              style={{ background: skin.badgeGradient }}
            >
              {skin.charmEmoji}
            </span>
            <Lock className="h-3.5 w-3.5 shrink-0 text-white/90" />
            <span className="truncate">#{idx + 1} {def.name}</span>
          </div>
          <p className="mt-1 text-xs truncate font-semibold" style={{ color: skin.secondaryColor }}>
            {def.subtitle}
          </p>
        </div>

        <button
          type="button"
          disabled={!canUnlock}
          onClick={() => onUnlock(def.id)}
          className={`relative z-10 overflow-hidden min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap ${
            canUnlock ? 'xmas-btn-green' : 'xmas-btn-dark opacity-85 cursor-not-allowed'
          }`}
        >
          <span className="relative z-10">Открыть · {formatMoney(def.unlockCost)}</span>
          {!canUnlock && (
            <span
              className="pointer-events-none absolute bottom-0 left-0 h-1"
              style={{ width: `${pct}%`, background: skin.barGradient }}
            />
          )}
        </button>
      </div>
    );
  }

  const discount = getStationDiscount(def, prog, state);
  const buyPlan =
    buyMode === 'max'
      ? calcMaxAffordable(def, prog.level, state.cash, discount)
      : {
          count: buyMode,
          totalCost: calcUpgradeCost(def, prog.level, buyMode, discount),
        };
  const displayCount = Math.max(1, buyPlan.count);
  const displayCost =
    buyPlan.count > 0
      ? buyPlan.totalCost
      : calcUpgradeCost(def, prog.level, 1, discount);
  const canBuy = state.cash + 1e-9 >= displayCost && displayCount > 0;
  const affordPct = Math.min(100, Math.max(0, (state.cash / Math.max(0.01, displayCost)) * 100));

  const rate = getStationIncomePerSec(def, state);
  const cycleSec = getStationEffectiveCycleSeconds(def, prog, state);
  const milestoneMult = getMilestoneMultiplier(prog.level);
  const { prev, next } = getNextMilestone(prog.level);
  const milestonePct = Math.min(
    100,
    Math.max(0, ((prog.level - prev) / Math.max(1, next - prev)) * 100),
  );

  return (
    <div
      data-testid={`station-card-${def.id}`}
      style={{ ...skin.style, ...frameClip }}
      className={`station-card-fx ${skin.textureClass} ${
        skin.isLegendary ? 'station-card-legendary' : ''
      } rounded-xl border-2 p-3 pt-3.5`}
    >
      {/* Live unique particle layer */}
      <CardParticles kind={skin.particleKind} seed={idx + 1} color={skin.glowColor} accent={skin.secondaryColor} />

      {/* Animated SVG silhouette motif unique per card */}
      <CardMotifSvg motif={skin.svgMotif} color={skin.glowColor} accent={skin.secondaryColor} />

      {/* Optional animated scanline bar */}
      {skin.frameStyle === 'scanline' && <div aria-hidden="true" className="card-scanline-bar z-[1]" />}

      {/* Corner glow brackets */}
      {skin.frameStyle === 'corner-glow' && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 left-1 z-10 h-3 w-3 rounded-tl border-t-2 border-l-2"
            style={{ borderColor: skin.secondaryColor }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-1 right-1 z-10 h-3 w-3 rounded-br border-b-2 border-r-2"
            style={{ borderColor: skin.accentLineColor }}
          />
        </>
      )}

      {/* Glowing top garland ornaments */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1 left-3 right-3 z-10 flex items-center justify-between"
      >
        {skin.garlandColors.map((col, gIdx) => (
          <span
            key={gIdx}
            className="xmas-bulb h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: col,
              boxShadow: `0 0 8px ${col}`,
              animationDelay: `${gIdx * 0.32}s`,
            }}
          />
        ))}
      </div>

      {/* Left neon strip */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-2.5 bottom-2.5 left-0.5 z-10 w-1 rounded-full"
        style={{
          background: `linear-gradient(180deg, ${skin.glowColor}, ${skin.secondaryColor}, ${skin.accentLineColor})`,
          boxShadow: `0 0 10px ${skin.glowColor}`,
        }}
      />

      {/* Main row */}
      <div className="relative z-10 flex items-start justify-between gap-2 pl-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/45 text-sm shadow-md"
              style={{ background: skin.badgeGradient }}
            >
              {skin.charmEmoji}
            </span>
            <h3 className="font-display text-sm font-extrabold text-white truncate drop-shadow">
              #{idx + 1} {def.name}
            </h3>
            <span
              className="hidden sm:inline-flex shrink-0 rounded px-1.5 py-0.5 text-[9px] font-black tracking-wide text-black/85 shadow-sm"
              style={{ backgroundColor: skin.secondaryColor }}
            >
              {skin.tierLabel}
            </span>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs font-mono-num">
            <span className="rounded bg-black/45 border border-white/10 px-1.5 py-0.5 text-white font-bold">
              Ур. {prog.level}
            </span>
            <span
              style={{ color: skin.secondaryColor }}
              className="rounded bg-black/30 px-1.5 py-0.5 font-extrabold drop-shadow"
            >
              +{formatMoney(rate)}/с
            </span>
            <span className="flex items-center gap-0.5 rounded bg-black/30 px-1.5 py-0.5 text-emerald-200 font-bold">
              <Gauge className="h-3 w-3" /> {cycleSec.toFixed(2)}с
            </span>
            <span className="rounded bg-white/15 px-1.5 py-0.5 text-sky-200 font-bold">
              x{formatCompactNumber(milestoneMult)}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={!canBuy}
          onClick={() => onUpgrade(def.id)}
          className={`relative overflow-hidden flex min-h-[44px] shrink-0 flex-col items-end justify-center rounded-lg px-3.5 py-1.5 font-mono-num whitespace-nowrap shadow-lg ${
            canBuy ? 'xmas-btn-gold' : 'xmas-btn-dark opacity-85 cursor-not-allowed'
          }`}
        >
          <span className="relative z-10 text-xs font-extrabold leading-tight">
            Качать +{displayCount}
          </span>
          <span className="relative z-10 text-[11px] font-bold leading-tight opacity-95">
            {formatMoney(displayCost)}
          </span>
          {!canBuy && (
            <span
              className="pointer-events-none absolute bottom-0 left-0 h-1"
              style={{ width: `${affordPct}%`, background: skin.barGradient }}
            />
          )}
        </button>
      </div>

      {/* Milestone Bar */}
      <div className="relative z-10 mt-2.5 space-y-1 pl-2">
        <div className="flex items-center justify-between text-[11px] text-white/90 font-mono-num font-semibold">
          <span>Авто-добыча · Веха {prog.level}/{next}</span>
          <span style={{ color: skin.secondaryColor }}>{skin.cornerEmoji} +скорость и x2</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full border border-white/25 bg-black/50 p-[1px]">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${milestonePct}%`,
              background: skin.barGradient,
              boxShadow: `0 0 12px ${skin.glowColor}`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
