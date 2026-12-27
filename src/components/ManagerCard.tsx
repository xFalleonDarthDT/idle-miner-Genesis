import { ShieldCheck, Sparkles, Tag, Zap } from 'lucide-react';
import { formatMoney, type StationDef, type TycoonSaveState } from '../tycoon/economy';
import { getStationCardSkin } from '../tycoon/cardSkins';
import { ManagerAvatar } from './ManagerAvatar';

interface ManagerCardProps {
  def: StationDef;
  idx: number;
  state: TycoonSaveState;
  onHire: (stationId: string) => void;
  onBoost: (stationId: string) => void;
}

export function ManagerCard({ def, idx, state, onHire, onBoost }: ManagerCardProps) {
  const prog = state.stations[def.id];
  const unlocked = Boolean(prog?.unlocked);
  const hired = Boolean(prog?.hasManager);
  const canHire = unlocked && !hired && state.cash + 1e-9 >= def.managerCost;
  const hirePct = Math.min(100, Math.max(0, (state.cash / Math.max(0.01, def.managerCost)) * 100));
  const boostActive = (prog?.boostRemaining ?? 0) > 0;
  const boostCooldown = prog?.boostCooldown ?? 0;
  const canBoost = hired && !boostActive && boostCooldown <= 0;
  const skin = getStationCardSkin(idx, def.accentColor, boostActive);

  // Specialty visual frame — genuinely distinct silhouette & motif per role!
  const specialty =
    def.managerPerk === 'speed'
      ? {
          frameClass: 'mgr-frame-speed',
          badgeText: 'СКОРОСТЬ',
          badgeColor: '#38bdf8',
          icon: Zap,
          borderAccent: '#38bdf8',
          decorGlyph: '⚡',
        }
      : def.managerPerk === 'discount'
      ? {
          frameClass: 'mgr-frame-discount',
          badgeText: 'СКИДКА',
          badgeColor: '#4ade80',
          icon: Tag,
          borderAccent: '#4ade80',
          decorGlyph: '◈',
        }
      : {
          frameClass: 'mgr-frame-profit',
          badgeText: 'ПРИБЫЛЬ',
          badgeColor: '#facc15',
          icon: Sparkles,
          borderAccent: '#facc15',
          decorGlyph: '✦',
        };

  const SpecialtyIcon = specialty.icon;
  const cdPct =
    hired && !boostActive && boostCooldown > 0
      ? Math.max(0, Math.min(100, ((55 - boostCooldown) / 55) * 100))
      : boostActive
      ? Math.max(0, Math.min(100, ((prog?.boostRemaining ?? 0) / 20) * 100))
      : 100;

  return (
    <div
      style={{
        ...skin.style,
        borderColor: boostActive ? '#fde047' : specialty.borderAccent,
      }}
      className={`station-card-fx ${specialty.frameClass} relative flex flex-col gap-2 rounded-2xl border-2 p-3 shadow-lg`}
    >
      {/* Floating specialty micro-particles */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[1]">
        {[0, 1, 2, 3].map((p) => (
          <span
            key={p}
            className="card-pt-twinkle absolute select-none text-[10px]"
            style={{
              left: `${12 + ((idx * 17 + p * 23) % 78)}%`,
              top: `${16 + ((idx * 11 + p * 19) % 68)}%`,
              color: p % 2 === 0 ? specialty.badgeColor : skin.secondaryColor,
              animationDuration: `${2.1 + p * 0.6}s`,
              animationDelay: `${((idx + p) * 0.35).toFixed(2)}s`,
            }}
          >
            {specialty.decorGlyph}
          </span>
        ))}
      </div>

      {/* Diagonal specialty ribbon corner */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 z-10 rounded-bl-lg px-2 py-0.5 text-[9px] font-black tracking-wider text-black/85 shadow"
        style={{ backgroundColor: specialty.badgeColor }}
      >
        {specialty.badgeText}
      </span>

      <div className="relative z-10 flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-3">
          {/* Glowing Avatar Frame */}
          <div
            className={`relative shrink-0 rounded-full p-[2px] ${boostActive ? 'energy-pulse' : ''}`}
            style={{
              background: `conic-gradient(${specialty.badgeColor}, ${skin.glowColor}, ${skin.secondaryColor}, ${specialty.badgeColor})`,
              boxShadow: `0 0 12px ${boostActive ? '#fde047' : specialty.badgeColor}77`,
            }}
          >
            <div className="rounded-full bg-[#091821] p-[1px]">
              <ManagerAvatar
                kind={def.managerAvatar}
                name={def.managerName}
                accentColor={specialty.badgeColor}
              />
            </div>
            {hired && (
              <span
                className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border border-white/80 bg-emerald-500 text-white"
                title="В штате"
              >
                <ShieldCheck className="h-2.5 w-2.5" />
              </span>
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-white truncate drop-shadow">
              <span>{skin.charmEmoji}</span>
              <span className="truncate">#{idx + 1} {def.managerName}</span>
            </div>
            <div className="text-[11px] text-white/80 truncate">
              {def.name} · {def.managerRole}
            </div>
            <div
              className="mt-1 inline-flex items-center gap-1 rounded bg-black/40 border border-white/15 px-1.5 py-0.5 text-[10px] font-extrabold"
              style={{ color: specialty.badgeColor }}
            >
              <SpecialtyIcon className="h-3 w-3 shrink-0" />
              <span className="truncate">{def.managerPerkLabel}</span>
            </div>
          </div>
        </div>

        {!unlocked ? (
          <span
            className="shrink-0 rounded-md bg-black/45 px-2.5 py-1.5 text-[11px] font-bold whitespace-nowrap"
            style={{ color: def.crateColor }}
          >
            Нужен цех
          </span>
        ) : !hired ? (
          <button
            type="button"
            disabled={!canHire}
            onClick={() => onHire(def.id)}
            className={`relative overflow-hidden min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap ${
              canHire ? 'xmas-btn-green' : 'xmas-btn-dark opacity-75 cursor-not-allowed'
            }`}
          >
            <span className="relative z-10">Нанять · {formatMoney(def.managerCost)}</span>
            {!canHire && (
              <span
                className="pointer-events-none absolute bottom-0 left-0 h-1 bg-emerald-400/80"
                style={{ width: `${hirePct}%` }}
              />
            )}
          </button>
        ) : (
          <button
            type="button"
            disabled={!canBoost}
            onClick={() => onBoost(def.id)}
            className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap ${
              boostActive
                ? 'xmas-btn-red'
                : canBoost
                ? 'xmas-btn-gold'
                : 'xmas-btn-dark opacity-75 cursor-not-allowed'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            {boostActive
              ? `x${def.boostMultiplier} · ${Math.ceil(prog.boostRemaining)}с`
              : boostCooldown > 0
              ? `КД ${Math.ceil(boostCooldown)}с`
              : `Буст x${def.boostMultiplier}`}
          </button>
        )}
      </div>

      {/* Cooldown / Boost live charge strip */}
      {hired && (
        <div className="relative z-10 h-1.5 w-full overflow-hidden rounded-full bg-black/50">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${cdPct}%`,
              background: boostActive
                ? 'linear-gradient(90deg, #fde047, #f97316)'
                : `linear-gradient(90deg, ${specialty.badgeColor}, ${skin.secondaryColor})`,
            }}
          />
        </div>
      )}
    </div>
  );
}
