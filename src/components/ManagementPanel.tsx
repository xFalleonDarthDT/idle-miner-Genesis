import { useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  Check,
  Coins,
  Flame,
  Gauge,
  Gem,
  Lock,
  PackageOpen,
  Power,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import {
  PRESTIGE_RUBY_REWARD,
  QUESTS,
  RUBY_CHEATS,
  STATIONS,
  UPGRADES,
  calcMaxAffordable,
  calcPendingPrestigeStars,
  calcUpgradeCost,
  formatCompactNumber,
  formatDuration,
  formatMoney,
  formatMultiplier,
  formatRubies,
  getMilestoneMultiplier,
  getNextMilestone,
  getPrestigeMultiplier,
  getStationDiscount,
  getStationEffectiveCycleSeconds,
  getStationIncomePerSec,
  getTycoonRank,
  type BuyMode,
  type CrateOutcome,
  type TycoonSaveState,
} from '../tycoon/economy';
import { ManagerAvatar } from './ManagerAvatar';

export type PanelTab = 'stations' | 'managers' | 'upgrades' | 'prestige';

interface ManagementPanelProps {
  state: TycoonSaveState;
  buyMode: BuyMode;
  lastCrateDrop: Pick<CrateOutcome, 'kind' | 'label' | 'detail'> | null;
  onUpgradeStation: (stationId: string) => void;
  onUnlockStation: (stationId: string) => void;
  onHireManager: (stationId: string) => void;
  onActivateManagerBoost: (stationId: string) => void;
  onBuyUpgrade: (upgradeId: string) => void;
  onBuyRubyCheat: (cheatId: string) => void;
  onToggleAutoUpgrader: () => void;
  onClaimQuest: (questId: string) => void;
  onActivateGlobalBoost: () => void;
  onOpenCrate: () => void;
  onPrestige: () => void;
}

export function ManagementPanel({
  state,
  buyMode,
  lastCrateDrop,
  onUpgradeStation,
  onUnlockStation,
  onHireManager,
  onActivateManagerBoost,
  onBuyUpgrade,
  onBuyRubyCheat,
  onToggleAutoUpgrader,
  onClaimQuest,
  onActivateGlobalBoost,
  onOpenCrate,
  onPrestige,
}: ManagementPanelProps) {
  const [tab, setTab] = useState<PanelTab>('stations');
  const [confirmPrestige, setConfirmPrestige] = useState(false);

  const claimableQuestsCount = QUESTS.filter((q) => {
    if (state.claimedQuests.includes(q.id)) return false;
    const { current, target } = q.check(state);
    return current >= target;
  }).length;

  const pendingStars = calcPendingPrestigeStars(state.lifetimeCash, state.prestigeStars);
  const rankInfo = getTycoonRank(state);
  const now = Date.now();
  const freeCrateReady = now >= state.nextFreeCrateAt;
  const freeCrateWaitSec = Math.max(0, Math.ceil((state.nextFreeCrateAt - now) / 1000));
  const canOpenCrate = freeCrateReady || state.gems >= 5;

  return (
    <section
      aria-label="Управление заводом"
      className="workspace-iridescent flex h-full flex-col border-t border-cyan-400/20 lg:border-t-0 lg:border-l"
    >
      {/* Segmented Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Разделы управления"
        className="workspace-bar-iridescent grid shrink-0 grid-cols-4 gap-1 border-b border-cyan-400/20 p-1.5"
      >
        {(
          [
            { id: 'stations', label: 'Цеха (12)' },
            { id: 'managers', label: 'Менеджеры' },
            {
              id: 'upgrades',
              label: 'Улучшения',
              badge: claimableQuestsCount + (freeCrateReady ? 1 : 0),
            },
            {
              id: 'prestige',
              label: 'Престиж',
              badge: pendingStars > 0 ? formatCompactNumber(pendingStars) : undefined,
            },
          ] as { id: PanelTab; label: string; badge?: string | number }[]
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTab(item.id);
                setConfirmPrestige(false);
              }}
              className={`flex min-h-[40px] items-center justify-center gap-1 rounded-md px-1 sm:px-2 py-2 text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                active
                  ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-[#0f1318] border-b-2 border-amber-800 shadow'
                  : 'border border-cyan-400/20 bg-[#121e3b] text-cyan-100 hover:bg-[#1a2b52] hover:text-white'
              }`}
            >
              <span>{item.label}</span>
              {Boolean(item.badge) && (
                <span
                  className={`rounded px-1 py-0.2 font-mono-num text-[10px] font-extrabold ${
                    active ? 'bg-[#0f1318]/20 text-[#0f1318]' : 'bg-rose-500 text-white'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content Area */}
      <div className="tycoon-scroll flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
        {tab === 'stations' && (
          <div className="space-y-3">
            {/* Tycoon Rank Progression Card */}
            <div className="flex items-center justify-between gap-2 rounded-lg border border-cyan-400/30 bg-gradient-to-r from-cyan-500/15 via-[#131e3b] to-fuchsia-500/15 px-3 py-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-cyan-200 truncate">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>Ранг: {rankInfo.title}</span>
                </div>
                <div className="text-[11px] text-cyan-100/75 truncate">
                  След. цель: {rankInfo.nextHint}
                </div>
              </div>
              <span className="shrink-0 rounded-md border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 font-mono-num text-[11px] font-extrabold text-emerald-300">
                +{rankInfo.bonusPercent}% доход
              </span>
            </div>

            {STATIONS.map((def, idx) => {
              const prog = state.stations[def.id];
              const cardBg = {
                background: `linear-gradient(135deg, ${def.accentColor}26 0%, rgba(16, 25, 52, 0.92) 55%, rgba(28, 17, 56, 0.92) 100%)`,
                borderColor: `${def.accentColor}55`,
              };

              if (!prog?.unlocked) {
                const canUnlock = state.cash >= def.unlockCost;
                const pct = Math.min(100, Math.max(0, (state.cash / Math.max(1, def.unlockCost)) * 100));
                return (
                  <div
                    key={def.id}
                    style={cardBg}
                    className="flex items-center justify-between gap-3 rounded-lg border p-3 shadow-sm"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-bold text-white">
                        <Lock className="h-4 w-4 shrink-0" style={{ color: def.accentColor }} />
                        <span className="truncate">Этаж {idx + 1}. {def.name}</span>
                      </div>
                      <p className="mt-0.5 text-xs truncate" style={{ color: def.crateColor }}>
                        {def.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={!canUnlock}
                      onClick={() => onUnlockStation(def.id)}
                      className={`relative overflow-hidden min-h-[44px] shrink-0 rounded-lg px-4 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap border ${
                        canUnlock
                          ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-[#051610] border-emerald-200/70 border-b-[3px] border-b-emerald-900 shadow-lg shadow-emerald-500/20 hover:brightness-110 active:translate-y-[1px]'
                          : 'cursor-not-allowed bg-gradient-to-b from-[#112c2c] to-[#0d1f26] text-emerald-300 border-emerald-500/40 border-b-[3px] border-b-emerald-950'
                      }`}
                    >
                      <span className="relative z-10">Открыть · {formatMoney(def.unlockCost)}</span>
                      {!canUnlock && (
                        <span
                          className="pointer-events-none absolute bottom-0 left-0 h-1 bg-emerald-400/80"
                          style={{ width: `${pct}%` }}
                        />
                      )}
                    </button>
                  </div>
                );
              }

              const discount = getStationDiscount(def, prog);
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
              const canBuy = state.cash >= displayCost && displayCount > 0;
              const affordPct = Math.min(100, Math.max(0, (state.cash / Math.max(1, displayCost)) * 100));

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
                  key={def.id}
                  style={{
                    background: `linear-gradient(135deg, ${def.accentColor}28 0%, rgba(16, 25, 52, 0.94) 55%, rgba(28, 17, 56, 0.94) 100%)`,
                    borderColor: prog.boostRemaining > 0 || state.feverRemaining > 0 ? '#38bdf8' : `${def.accentColor}66`,
                  }}
                  className="rounded-lg border p-3 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-white truncate">
                        {idx + 1}. {def.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-cyan-100 font-mono-num">
                        <span>Ур. {prog.level}</span>
                        <span aria-hidden="true">·</span>
                        <span style={{ color: def.crateColor }} className="font-bold">
                          +{formatMoney(rate)}/с
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="flex items-center gap-0.5 text-emerald-300 font-semibold">
                          <Gauge className="h-3 w-3" /> {cycleSec.toFixed(2)}с
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-sky-300">x{milestoneMult}</span>
                      </div>
                    </div>

                    {/* Pure Auto-Production: Only Upgrade button (increases both speed & profit!) */}
                    <button
                      type="button"
                      disabled={!canBuy}
                      onClick={() => onUpgradeStation(def.id)}
                      className={`relative overflow-hidden flex min-h-[44px] shrink-0 flex-col items-end justify-center rounded-lg px-3.5 py-1.5 font-mono-num whitespace-nowrap border ${
                        canBuy
                          ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-[#0f1318] border-amber-200/80 border-b-[3px] border-b-amber-800 shadow-lg shadow-amber-500/25 hover:brightness-110 active:translate-y-[1px]'
                          : 'cursor-not-allowed bg-gradient-to-b from-[#2b2016] to-[#1d1720] text-amber-200 border-amber-500/40 border-b-[3px] border-b-amber-900/80'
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
                          className="pointer-events-none absolute bottom-0 left-0 h-1 bg-amber-400/85"
                          style={{ width: `${affordPct}%` }}
                        />
                      )}
                    </button>
                  </div>

                  {/* Milestone progress toward next x2 output multiplier */}
                  <div className="mt-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-cyan-200/85 font-mono-num">
                      <span>Авто-работа · Веха ур. {prog.level}/{next}</span>
                      <span>+скорость и x2 доход</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/45">
                      <div
                        className="h-full"
                        style={{
                          width: `${milestonePct}%`,
                          backgroundColor: def.accentColor,
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'managers' && (
          <div className="space-y-3">
            <p className="text-xs text-cyan-200/85">
              Цеха работают сами, а 12 менеджеров дают постоянные бонусы (скорость, скидку или прибыль) и мощное ускорение!
            </p>
            {STATIONS.map((def) => {
              const prog = state.stations[def.id];
              const unlocked = Boolean(prog?.unlocked);
              const hired = Boolean(prog?.hasManager);
              const canHire = unlocked && !hired && state.cash >= def.managerCost;
              const hirePct = Math.min(100, Math.max(0, (state.cash / Math.max(1, def.managerCost)) * 100));
              const boostActive = (prog?.boostRemaining ?? 0) > 0;
              const boostCooldown = prog?.boostCooldown ?? 0;
              const canBoost = hired && !boostActive && boostCooldown <= 0;

              return (
                <div
                  key={def.id}
                  style={{
                    background: `linear-gradient(135deg, ${def.accentColor}22 0%, rgba(16, 25, 52, 0.94) 60%, rgba(28, 17, 56, 0.94) 100%)`,
                    borderColor: `${def.accentColor}50`,
                  }}
                  className="flex items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <ManagerAvatar
                      kind={def.managerAvatar}
                      name={def.managerName}
                      accentColor={def.accentColor}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{def.managerName}</div>
                      <div className="text-xs text-cyan-100/80 truncate">
                        {def.name} · {def.managerRole}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-emerald-400 truncate">
                        {def.managerPerkLabel}
                      </div>
                    </div>
                  </div>

                  {!unlocked ? (
                    <span
                      className="shrink-0 text-xs font-bold whitespace-nowrap"
                      style={{ color: def.crateColor }}
                    >
                      Нужен этаж
                    </span>
                  ) : !hired ? (
                    <button
                      type="button"
                      disabled={!canHire}
                      onClick={() => onHireManager(def.id)}
                      className={`relative overflow-hidden min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap border ${
                        canHire
                          ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-[#051610] border-emerald-200/70 border-b-[3px] border-b-emerald-900 shadow-lg shadow-emerald-500/20 hover:brightness-110 active:translate-y-[1px]'
                          : 'cursor-not-allowed bg-gradient-to-b from-[#112c2c] to-[#0d1f26] text-emerald-300 border-emerald-500/40 border-b-[3px] border-b-emerald-950'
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
                      onClick={() => onActivateManagerBoost(def.id)}
                      className={`flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap border ${
                        boostActive
                          ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-[#0f1318] border-amber-100/80 border-b-[3px] border-b-amber-800'
                          : canBoost
                          ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-[#0f1318] border-amber-200/80 border-b-[3px] border-b-amber-800 shadow-md shadow-amber-500/25 hover:brightness-110 active:translate-y-[1px]'
                          : 'cursor-not-allowed bg-gradient-to-b from-[#132140] to-[#0f172e] text-sky-300 border-sky-500/35 border-b-[3px] border-b-sky-950'
                      }`}
                    >
                      <Zap className="h-3.5 w-3.5" />
                      {boostActive
                        ? `x${def.boostMultiplier} · ${Math.ceil(prog.boostRemaining)}с`
                        : boostCooldown > 0
                        ? `КД ${Math.ceil(boostCooldown)}с`
                        : `Ускорить x${def.boostMultiplier}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'upgrades' && (
          <div className="space-y-4">
            {/* V3.0 RUBY BLACK MARKET (CHEAT-TIER UPGRADES) */}
            <div
              data-testid="ruby-cheat-shop"
              className="rounded-xl border border-rose-400/50 bg-gradient-to-br from-rose-600/22 via-[#241138] to-fuchsia-600/20 p-3.5 space-y-2.5 shadow-lg shadow-rose-950/40"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-rose-200">
                  <Flame className="h-4 w-4 text-rose-400" />
                  <span>Рубиновый Чёрный Рынок (Чит-бусты)</span>
                </div>
                <span className="font-mono-num text-xs font-extrabold text-rose-300">
                  ♦ {formatRubies(state.rubies)} Руб.
                </span>
              </div>
              <p className="text-[11px] text-rose-100/80">
                Редкие Рубины выпадают с дронов, контейнеров, престижа и торговли заводами. Эти улучшения дают читерскую мощь!
              </p>

              <div className="space-y-2">
                {RUBY_CHEATS.map((rc) => {
                  const owned = state.rubyUpgrades.includes(rc.id);
                  const canAfford = !owned && state.rubies >= rc.rubyCost;
                  return (
                    <div
                      key={rc.id}
                      className="flex items-center justify-between gap-2.5 rounded-lg border border-rose-400/30 bg-black/30 p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">{rc.name}</div>
                        <div className="text-[11px] text-rose-200/85">{rc.effectLabel}</div>
                      </div>
                      {owned ? (
                        rc.kind === 'auto_upgrader' ? (
                          <button
                            type="button"
                            onClick={onToggleAutoUpgrader}
                            className={`flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg px-3 py-1 text-xs font-extrabold ${
                              state.autoUpgradeEnabled
                                ? 'bg-emerald-500 text-[#051610]'
                                : 'border border-white/20 bg-white/10 text-stone-200'
                            }`}
                          >
                            <Power className="h-3.5 w-3.5" />
                            <span>{state.autoUpgradeEnabled ? 'ВКЛ' : 'ВЫКЛ'}</span>
                          </button>
                        ) : (
                          <span className="flex items-center gap-1 text-xs font-bold text-emerald-300 shrink-0 whitespace-nowrap">
                            <Check className="h-4 w-4" /> Активно
                          </span>
                        )
                      ) : (
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyRubyCheat(rc.id)}
                          className={`min-h-[40px] shrink-0 rounded-lg px-3 py-1.5 font-mono-num text-xs font-extrabold whitespace-nowrap border ${
                            canAfford
                              ? 'bg-gradient-to-b from-rose-400 to-rose-600 text-white border-rose-200/70 border-b-[3px] border-b-rose-950 shadow-md shadow-rose-500/30 hover:brightness-110'
                              : 'cursor-not-allowed bg-[#241328] text-rose-300/70 border-rose-500/35 border-b-[3px] border-b-rose-950'
                          }`}
                        >
                          ♦ {rc.rubyCost} Руб.
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Lucky Supply Crates */}
            <div className="rounded-lg border border-fuchsia-400/45 bg-gradient-to-br from-fuchsia-500/20 via-[#1d1c3d] to-sky-500/18 p-3 space-y-2.5 shadow-md">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-extrabold text-fuchsia-200">
                    <PackageOpen className="h-4 w-4 shrink-0 text-fuchsia-300" />
                    <span>Контейнер Удачи</span>
                  </div>
                  <p className="mt-0.5 text-xs text-cyan-100/85">
                    Джекпот ₽, +10 💎, редкий ♦ Рубин или Мега-Лихорадка x5!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canOpenCrate}
                  onClick={onOpenCrate}
                  data-testid="open-crate-btn"
                  className={`min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap border ${
                    canOpenCrate
                      ? 'bg-gradient-to-b from-fuchsia-400 to-purple-600 text-white border-fuchsia-200/70 border-b-[3px] border-b-purple-950 shadow-lg shadow-fuchsia-500/25 hover:brightness-110 active:translate-y-[1px]'
                      : 'cursor-not-allowed bg-[#231d3d] text-fuchsia-300/70 border-fuchsia-500/30 border-b-[3px] border-b-purple-950'
                  }`}
                >
                  {freeCrateReady ? 'Открыть БЕСПЛАТНО!' : `Открыть · 5 💎 (${freeCrateWaitSec}с)`}
                </button>
              </div>
              {lastCrateDrop && (
                <div className="flex items-center justify-between rounded-md border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    Выпало: {lastCrateDrop.label}
                  </span>
                  <span className="font-mono-num text-emerald-300">{lastCrateDrop.detail}</span>
                </div>
              )}
            </div>

            {/* Global 2x Overdrive Card */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/45 bg-gradient-to-r from-amber-500/20 to-orange-500/12 p-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-amber-300">
                  Турбо-смена x2 на 2 минуты
                </div>
                <p className="mt-0.5 text-xs text-cyan-100/85">
                  {state.adBoostRemaining > 0
                    ? `Активно ещё ${formatDuration(state.adBoostRemaining)} — вся выручка удвоена`
                    : 'Удваивает авто-доход всех 12 цехов бесплатно'}
                </p>
              </div>
              <button
                type="button"
                onClick={onActivateGlobalBoost}
                className="min-h-[44px] shrink-0 rounded-lg border border-amber-200/80 border-b-[3px] border-b-amber-800 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 px-4 py-2 text-xs font-extrabold text-[#0f1318] whitespace-nowrap shadow-lg shadow-amber-500/20 hover:brightness-110 active:translate-y-[1px]"
              >
                {state.adBoostRemaining > 0 ? '+2 мин' : 'Включить x2'}
              </button>
            </div>

            {/* Milestones / Quests */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Задания за кристаллы и рубины
              </h3>
              {QUESTS.map((q) => {
                const claimed = state.claimedQuests.includes(q.id);
                const { current, target } = q.check(state);
                const done = current >= target;
                const pct = Math.min(100, Math.round((current / target) * 100));

                return (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-gradient-to-r from-[#102633] to-[#171d3a] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">{q.title}</div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/45">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-[11px] text-emerald-300 shrink-0">
                          {pct}%
                        </span>
                      </div>
                    </div>

                    {claimed ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0 whitespace-nowrap">
                        <Check className="h-4 w-4" /> Забрано
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!done}
                        onClick={() => onClaimQuest(q.id)}
                        className={`relative overflow-hidden flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 font-mono-num text-xs font-extrabold whitespace-nowrap border ${
                          done
                            ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-[#051610] border-emerald-200/70 border-b-[3px] border-b-emerald-900 shadow-md shadow-emerald-500/20 hover:brightness-110 active:translate-y-[1px]'
                            : 'cursor-not-allowed bg-gradient-to-b from-[#112c2c] to-[#0d1f26] text-emerald-300 border-emerald-500/40 border-b-[3px] border-b-emerald-950'
                        }`}
                      >
                        <Gem className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">
                          +{q.rewardGems}
                          {q.rewardRubies ? ` · +${q.rewardRubies}♦` : ''}
                        </span>
                        {!done && (
                          <span
                            className="pointer-events-none absolute bottom-0 left-0 h-1 bg-emerald-400/80"
                            style={{ width: `${pct}%` }}
                          />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Tech Upgrades */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
                Технологии завода (12 цехов)
              </h3>
              {UPGRADES.map((upg) => {
                const owned = state.purchasedUpgrades.includes(upg.id);
                const balance = upg.currency === 'gems' ? state.gems : state.cash;
                const canAfford = !owned && balance >= upg.cost;
                const pct = Math.min(100, Math.max(0, (balance / Math.max(1, upg.cost)) * 100));

                return (
                  <div
                    key={upg.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-sky-400/30 bg-gradient-to-r from-[#132242] to-[#1d173c] p-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{upg.name}</div>
                      <div className="text-xs text-sky-200/85">{upg.effectLabel}</div>
                    </div>
                    {owned ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0 whitespace-nowrap">
                        <UserCheck className="h-4 w-4" /> Куплено
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onBuyUpgrade(upg.id)}
                        className={`relative overflow-hidden flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap border ${
                          canAfford
                            ? upg.currency === 'gems'
                              ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-[#051610] border-emerald-200/70 border-b-[3px] border-b-emerald-900 shadow-lg shadow-emerald-500/20 hover:brightness-110 active:translate-y-[1px]'
                              : 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-[#0f1318] border-amber-200/80 border-b-[3px] border-b-amber-800 shadow-lg shadow-amber-500/25 hover:brightness-110 active:translate-y-[1px]'
                            : upg.currency === 'gems'
                            ? 'cursor-not-allowed bg-gradient-to-b from-[#112c2c] to-[#0d1f26] text-emerald-300 border-emerald-500/40 border-b-[3px] border-b-emerald-950'
                            : 'cursor-not-allowed bg-gradient-to-b from-[#2b2016] to-[#1d1720] text-amber-200 border-amber-500/40 border-b-[3px] border-b-amber-900/80'
                        }`}
                      >
                        <span className="relative z-10 flex items-center gap-1.5">
                          {upg.currency === 'gems' ? (
                            <>
                              <Gem className="h-3.5 w-3.5" /> {upg.cost}
                            </>
                          ) : (
                            <>
                              <Coins className="h-3.5 w-3.5" /> {formatMoney(upg.cost)}
                            </>
                          )}
                        </span>
                        {!canAfford && (
                          <span
                            className={`pointer-events-none absolute bottom-0 left-0 h-1 ${
                              upg.currency === 'gems' ? 'bg-emerald-400/80' : 'bg-amber-400/85'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'prestige' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-400/40 bg-gradient-to-br from-amber-500/18 via-[#191d3a] to-rose-500/14 p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <Award className="h-6 w-6 text-amber-400 shrink-0" />
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Реинвест империи (Престиж V4.0)
                  </h3>
                  <p className="text-xs text-cyan-100/85">
                    Обнулите цеха и монеты, чтобы получить Звёзды Престижа (+25% за ★), +10 💎 и +{formatRubies(PRESTIGE_RUBY_REWARD)} ♦ Рубина для Чёрного Рынка!
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-3 font-mono-num">
                <div>
                  <div className="text-[11px] text-cyan-200/80">Ваши звёзды</div>
                  <div className="text-base sm:text-lg font-bold text-white truncate">
                    ★ {formatCompactNumber(state.prestigeStars)} (x{formatMultiplier(getPrestigeMultiplier(state.prestigeStars))})
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-cyan-200/80">Награда сейчас</div>
                  <div className="text-base sm:text-lg font-bold text-amber-400 truncate">
                    +{formatCompactNumber(pendingStars)} ★ · +{pendingStars >= 1 ? formatRubies(PRESTIGE_RUBY_REWARD) : '0'} ♦
                  </div>
                </div>
              </div>

              <div className="text-xs text-cyan-100 font-mono-num">
                Всего заработано за карьеру: {formatMoney(state.lifetimeCash)}
              </div>

              {pendingStars <= 0 ? (
                <div className="rounded-lg border border-amber-500/35 bg-amber-500/12 px-3 py-2.5 text-xs text-amber-200">
                  Заработайте минимум 100K ₽ за карьеру, чтобы получить первую звезду престижа и +{formatRubies(PRESTIGE_RUBY_REWARD)} ♦.
                </div>
              ) : !confirmPrestige ? (
                <button
                  type="button"
                  onClick={() => setConfirmPrestige(true)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-amber-200/80 border-b-[3px] border-b-amber-800 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 px-4 py-2.5 text-sm font-extrabold text-[#0f1318] shadow-lg shadow-amber-500/25 hover:brightness-110 active:translate-y-[1px]"
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  Перезапустить за +{formatCompactNumber(pendingStars)} ★ и +{formatRubies(PRESTIGE_RUBY_REWARD)} ♦
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmPrestige(false);
                      onPrestige();
                    }}
                    className="min-h-[44px] flex-1 rounded-lg border border-emerald-200/70 border-b-[3px] border-b-emerald-900 bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2.5 text-xs font-extrabold text-[#051610] hover:brightness-110"
                  >
                    Подтвердить (+{formatCompactNumber(pendingStars)} ★, +10 💎, +{formatRubies(PRESTIGE_RUBY_REWARD)} ♦)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmPrestige(false)}
                    className="min-h-[44px] rounded-lg border border-white/15 bg-[#1c2847] px-4 py-2.5 text-xs font-semibold text-stone-200 hover:bg-[#26355e]"
                  >
                    Отмена
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
