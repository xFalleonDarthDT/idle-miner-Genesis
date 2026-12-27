import { useEffect, useRef } from 'react';
import { ArrowLeft, Coins, Flame, Gauge, ShieldAlert, Zap } from 'lucide-react';
import { formatMoney } from '../tycoon/economy';
import {
  POWER_PLANTS,
  calcPowerPlantCost,
  formatPowerKw,
  type PowerPlantDef,
  type PowerState,
} from '../tycoon/power';

interface EnergyShopSceneProps {
  open: boolean;
  cash: number;
  power: PowerState;
  capacityKw: number;
  demandKw: number;
  upkeepPerSec: number;
  boostMult: number;
  hasPower: boolean;
  efficiencyPct: number;
  onBuyPlant: (plantId: string) => void;
  onClose: () => void;
}

function PlantIconSvg({ def }: { def: PowerPlantDef }) {
  const c1 = def.primaryColor;
  const c2 = def.secondaryColor;
  switch (def.visual) {
    case 'wind':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
          <line x1="32" y1="30" x2="32" y2="58" stroke="#cbd5e1" strokeWidth="4" strokeLinecap="round" />
          <g className="power-blade-spin" style={{ transformOrigin: '32px 28px' }}>
            <path d="M32 28 L28 6 L35 6 Z" fill={c1} />
            <path d="M32 28 L52 38 L48 44 Z" fill={c2} />
            <path d="M32 28 L12 38 L16 44 Z" fill="#e0f2fe" />
          </g>
          <circle cx="32" cy="28" r="4" fill="#fff" />
        </svg>
      );
    case 'solar':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
          <circle cx="46" cy="16" r="8" fill={c1} className="energy-pulse" />
          <polygon points="10,48 22,26 52,26 42,48" fill="#0f2b47" stroke={c2} strokeWidth="2.5" />
          <line x1="20" y1="37" x2="48" y2="37" stroke={c2} strokeWidth="1.5" />
          <line x1="31" y1="26" x2="26" y2="48" stroke={c2} strokeWidth="1.5" />
          <line x1="41" y1="26" x2="36" y2="48" stroke={c2} strokeWidth="1.5" />
          <rect x="24" y="48" width="12" height="6" rx="2" fill="#94a3b8" />
        </svg>
      );
    case 'hydro':
    case 'tidal':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
          <path d="M8 28 Q20 14 32 28 T56 28" fill="none" stroke={c1} strokeWidth="4" strokeLinecap="round" className="motif-bob" />
          <path d="M8 40 Q20 26 32 40 T56 40" fill="none" stroke={c2} strokeWidth="4" strokeLinecap="round" />
          <path d="M8 52 Q20 38 32 52 T56 52" fill="none" stroke="#bae6fd" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'nuclear':
    case 'fusion':
    case 'antimatter':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
          <ellipse cx="32" cy="32" rx="25" ry="10" fill="none" stroke={c1} strokeWidth="2.5" className="motif-spin" />
          <ellipse cx="32" cy="32" rx="25" ry="10" fill="none" stroke={c2} strokeWidth="2.5" className="motif-spin-rev" transform="rotate(60 32 32)" />
          <ellipse cx="32" cy="32" rx="25" ry="10" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="2" transform="rotate(-60 32 32)" />
          <circle cx="32" cy="32" r="7" fill={c1} className="energy-pulse" />
        </svg>
      );
    case 'plasma':
    case 'quantum':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
          <polygon points="32,6 54,20 54,44 32,58 10,44 10,20" fill={c1} fillOpacity="0.2" stroke={c2} strokeWidth="2.5" className="motif-spin" />
          <polygon points="32,14 46,24 46,40 32,50 18,40 18,24" fill={c2} fillOpacity="0.3" stroke={c1} strokeWidth="2" className="motif-spin-rev" />
          <circle cx="32" cy="32" r="6" fill="#fff" className="energy-pulse" />
        </svg>
      );
    case 'dyson':
    case 'orbital':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
          <circle cx="32" cy="32" r="11" fill={c1} className="energy-pulse" />
          <ellipse cx="32" cy="32" rx="27" ry="9" fill="none" stroke={c2} strokeWidth="2.8" className="motif-spin" />
          <ellipse cx="32" cy="32" rx="24" ry="8" fill="none" stroke="#fde047" strokeWidth="2" transform="rotate(50 32 32)" />
          <circle cx="56" cy="32" r="3.2" fill="#fff" />
        </svg>
      );
    case 'geo':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
          <polygon points="8,54 32,14 56,54" fill="#3b1d1d" stroke={c1} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M26 24 Q32 34 38 24" fill={c2} stroke={c1} strokeWidth="2" />
          <circle cx="32" cy="12" r="4" fill={c2} className="energy-pulse" />
        </svg>
      );
    case 'bio':
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
          <path d="M32 54 C14 44 12 22 32 10 C52 22 50 44 32 54Z" fill={c1} fillOpacity="0.4" stroke={c2} strokeWidth="2.5" className="motif-bob" />
          <line x1="32" y1="54" x2="32" y2="20" stroke={c2} strokeWidth="2.5" />
          <path d="M32 34 L22 26 M32 42 L42 32" stroke="#dcfce7" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    default:
      // pedal / diesel / gas
      return (
        <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0">
          <rect x="12" y="20" width="40" height="30" rx="6" fill={c1} fillOpacity="0.28" stroke={c1} strokeWidth="2.5" />
          <polygon points="34,24 22,38 31,38 28,48 42,32 33,32" fill={c2} className="energy-pulse" />
          <rect x="20" y="14" width="24" height="6" rx="2" fill={c2} fillOpacity="0.7" />
        </svg>
      );
  }
}

export function EnergyShopScene({
  open,
  cash,
  power,
  capacityKw,
  demandKw,
  upkeepPerSec,
  boostMult,
  hasPower,
  efficiencyPct,
  onBuyPlant,
  onClose,
}: EnergyShopSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const orbs = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 97) % 100) / 100,
      y: ((i * 53) % 100) / 100,
      r: 1.5 + (i % 4) * 1.4,
      speed: 0.008 + (i % 5) * 0.004,
      phase: i * 0.7,
      hue: i % 3 === 0 ? '#22d3ee' : i % 3 === 1 ? '#34d399' : '#c084fc',
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (time: number) => {
      const t = time * 0.001;
      // Calm deep ocean-aurora backdrop
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#04121f');
      grad.addColorStop(0.45, '#072230');
      grad.addColorStop(1, '#0e132b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Smooth flowing aurora waves
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        const baseY = height * (0.28 + w * 0.22);
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= width; x += 28) {
          const y =
            baseY +
            Math.sin(x * 0.004 + t * (0.35 + w * 0.12) + w * 2) * (34 + w * 12) +
            Math.cos(x * 0.009 - t * 0.25) * 18;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        const wg = ctx.createLinearGradient(0, baseY - 40, 0, baseY + 180);
        if (w === 0) {
          wg.addColorStop(0, 'rgba(34, 211, 238, 0.08)');
          wg.addColorStop(1, 'rgba(34, 211, 238, 0)');
        } else if (w === 1) {
          wg.addColorStop(0, 'rgba(52, 211, 153, 0.07)');
          wg.addColorStop(1, 'rgba(52, 211, 153, 0)');
        } else {
          wg.addColorStop(0, 'rgba(167, 139, 250, 0.08)');
          wg.addColorStop(1, 'rgba(167, 139, 250, 0)');
        }
        ctx.fillStyle = wg;
        ctx.fill();
      }

      // Subtle floating glowing grid perspective at bottom
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 10; i++) {
        const y = height * 0.65 + i * (height * 0.04);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Calm drifting energy motes
      for (const orb of orbs) {
        const px = ((orb.x + Math.sin(t * 0.2 + orb.phase) * 0.03) * width + width) % width;
        const py = ((orb.y - t * orb.speed) % 1 + 1) % 1 * height;
        const alpha = 0.28 + 0.35 * Math.sin(t * 1.4 + orb.phase);
        ctx.beginPath();
        ctx.arc(px, py, orb.r, 0, Math.PI * 2);
        ctx.fillStyle = orb.hue;
        ctx.globalAlpha = Math.max(0.08, alpha);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [open]);

  if (!open) return null;

  const surplusKw = capacityKw - demandKw;
  const totalOwnedUnits = Object.values(power.owned).reduce((a, b) => a + b, 0);

  return (
    <div
      data-testid="energy-shop-scene"
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#04121f]"
    >
      <canvas ref={canvasRef} className="pointer-events-none fixed inset-0 z-0" />

      {/* Calm Floating Shop Header */}
      <header className="relative z-10 flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-cyan-300/25 bg-[#061829]/80 px-3 py-3 backdrop-blur-md sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            data-testid="energy-shop-back-btn"
            onClick={onClose}
            className="xmas-btn-ice flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold whitespace-nowrap"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Вернуться на завод</span>
          </button>
          <div>
            <h1 className="flex items-center gap-1.5 font-display text-base sm:text-xl font-extrabold text-cyan-100">
              <Zap className="h-5 w-5 text-amber-300" />
              <span>Энерго-Магазин · 30 источников</span>
            </h1>
            <p className="text-[11px] text-cyan-200/80">
              Куплено установок: {totalOwnedUnits} · Без электричества завод останавливается!
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono-num text-xs">
          <span className="flex items-center gap-1 rounded-lg border border-amber-300/40 bg-black/40 px-2.5 py-1.5 font-extrabold text-amber-300">
            <Coins className="h-3.5 w-3.5" /> {formatMoney(cash)}
          </span>
          <span
            className={`flex items-center gap-1 rounded-lg border px-2.5 py-1.5 font-extrabold ${
              hasPower
                ? 'border-emerald-400/50 bg-emerald-950/60 text-emerald-300'
                : 'border-rose-400/70 bg-rose-950/75 text-rose-200 animate-pulse'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            {formatPowerKw(capacityKw)} / {formatPowerKw(demandKw)} ({efficiencyPct}%)
          </span>
          <span className="flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-950/50 px-2.5 py-1.5 font-bold text-cyan-200">
            <Flame className="h-3.5 w-3.5 text-orange-300" />
            Счёт: {formatMoney(upkeepPerSec)}/с
          </span>
        </div>
      </header>

      {/* Low Power Alert Strip inside Shop */}
      {!hasPower && (
        <div className="relative z-10 flex shrink-0 items-center justify-center gap-2 border-b border-rose-400/50 bg-rose-900/60 px-4 py-2 text-xs font-extrabold text-rose-100">
          <ShieldAlert className="h-4 w-4 text-amber-300" />
          <span>Нехватка мощности! Купите генератор ниже, чтобы вновь запустить все цеха завода.</span>
        </div>
      )}

      {/* Calm Status Summary Row */}
      <div className="relative z-10 mx-auto w-full max-w-6xl px-3 pt-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-300/20 bg-[#081f33]/75 px-4 py-2.5 text-xs backdrop-blur-sm">
          <div className="flex items-center gap-2 text-cyan-100">
            <span className="h-2.5 w-2.5 rounded-full bg-cyan-300 energy-pulse" />
            <span>
              Запас сети:{' '}
              <b className={surplusKw >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                {surplusKw >= 0 ? `+${formatPowerKw(surplusKw)}` : `-${formatPowerKw(Math.abs(surplusKw))}`}
              </b>
            </span>
          </div>
          {boostMult > 1 && (
            <span className="rounded bg-amber-400/20 px-2 py-0.5 font-mono-num font-bold text-amber-200">
              Бонус улучшений к мощности: x{boostMult.toFixed(2)}
            </span>
          )}
          <span className="text-[11px] text-cyan-200/75">
            Плата за электричество списывается мягко во время работы (без долга в минус).
          </span>
        </div>
      </div>

      {/* 30 Distinct Animated Electricity Generator Cards */}
      <div className="tycoon-scroll relative z-10 flex-1 overflow-y-auto px-3 py-4 sm:px-6">
        <div className="mx-auto grid max-w-6xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {POWER_PLANTS.map((def) => {
            const ownedCount = power.owned[def.id] ?? 0;
            const cost = calcPowerPlantCost(def, ownedCount);
            const canBuy = cash + 1e-9 >= cost;
            const effKw = def.powerKw * boostMult;
            const progressPct = Math.min(100, Math.max(0, (cash / Math.max(0.01, cost)) * 100));

            return (
              <div
                key={def.id}
                data-testid={`power-card-${def.id}`}
                style={{
                  background: `linear-gradient(135deg, ${def.primaryColor}24 0%, rgba(7, 25, 42, 0.88) 48%, ${def.secondaryColor}26 100%)`,
                  borderColor: ownedCount > 0 ? def.primaryColor : `${def.primaryColor}66`,
                  boxShadow: ownedCount > 0
                    ? `0 8px 24px -8px ${def.primaryColor}66, inset 0 1px 0 rgba(255,255,255,0.22)`
                    : 'inset 0 1px 0 rgba(255,255,255,0.12)',
                }}
                className="station-card-fx group relative flex flex-col justify-between gap-3 rounded-2xl border-2 p-3.5 backdrop-blur-sm"
              >
                {/* Floating calm energy spark */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 right-2.5 font-mono-num text-[10px] font-black text-white/60"
                >
                  #{def.index + 1}/30
                </span>

                <div className="flex items-start gap-3">
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/25 bg-black/35 shadow-inner"
                    style={{ boxShadow: `0 0 16px -4px ${def.primaryColor}aa` }}
                  >
                    <PlantIconSvg def={def} />
                  </div>
                  <div className="min-w-0 flex-1 pr-8">
                    <div className="flex items-center gap-1.5">
                      <span>{def.badgeEmoji}</span>
                      <h3 className="font-display text-sm font-extrabold text-white truncate">
                        {def.name}
                      </h3>
                    </div>
                    <p className="mt-0.5 text-[11px] text-cyan-100/75 leading-snug">
                      {def.desc}
                    </p>
                  </div>
                </div>

                {/* Power specs readout */}
                <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-white/10 bg-black/35 p-2 font-mono-num text-[11px]">
                  <div>
                    <div className="text-[10px] text-cyan-200/70">Мощность</div>
                    <div className="font-extrabold text-emerald-300 truncate">
                      +{formatPowerKw(effKw)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-cyan-200/70">Счёт/с</div>
                    <div className="font-bold text-amber-200 truncate">
                      {formatMoney(def.upkeepPerSec)}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] text-cyan-200/70">В сети</div>
                    <div className="font-extrabold text-white">{ownedCount} шт.</div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canBuy}
                  onClick={() => onBuyPlant(def.id)}
                  className={`relative overflow-hidden flex min-h-[42px] w-full items-center justify-between rounded-xl px-3.5 py-2 font-mono-num text-xs font-extrabold ${
                    canBuy ? 'xmas-btn-green' : 'xmas-btn-dark opacity-75 cursor-not-allowed'
                  }`}
                >
                  <span className="relative z-10">Купить +{formatPowerKw(effKw)}</span>
                  <span className="relative z-10">{formatMoney(cost)}</span>
                  {!canBuy && (
                    <span
                      className="pointer-events-none absolute bottom-0 left-0 h-1"
                      style={{
                        width: `${progressPct}%`,
                        background: `linear-gradient(90deg, ${def.primaryColor}, ${def.secondaryColor})`,
                      }}
                    />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
