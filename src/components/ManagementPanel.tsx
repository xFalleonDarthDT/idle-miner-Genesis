import { useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Flame,
  Gem,
  Landmark,
  Layers,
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
  calcPendingPrestigeStars,
  formatCompactNumber,
  formatDuration,
  formatMoney,
  formatMultiplier,
  formatOnlineCountdown,
  formatRubies,
  getPrestigeMultiplier,
  getTaxStatus,
  getTotalAutoIncomePerSec,
  getTycoonRank,
  hasUpgradeAllUnlocked,
  type BuyMode,
  type CrateOutcome,
  type TycoonSaveState,
} from '../tycoon/economy';
import { formatPowerKw } from '../tycoon/power';
import { ActivitiesTab } from './ActivitiesTab';
import { StationCard } from './StationCard';
import { ManagerCard } from './ManagerCard';
import type { ActivitiesState, ResourceId } from '../tycoon/activities';

export type PanelTab = 'stations' | 'managers' | 'upgrades' | 'activities' | 'prestige';

interface ManagementPanelProps {
  state: TycoonSaveState;
  activities: ActivitiesState;
  buyMode: BuyMode;
  powerInfo: {
    capacityKw: number;
    demandKw: number;
    upkeepPerSec: number;
    hasPower: boolean;
    efficiencyPct: number;
  };
  lastCrateDrop: Pick<CrateOutcome, 'kind' | 'label' | 'detail'> | null;
  lastVaultSummary: string | null;
  onUpgradeStation: (stationId: string) => void;
  onUpgradeAllStations: () => void;
  onUnlockStation: (stationId: string) => void;
  onHireManager: (stationId: string) => void;
  onActivateManagerBoost: (stationId: string) => void;
  onBuyUpgrade: (upgradeId: string) => void;
  onBuyRubyCheat: (cheatId: string) => void;
  onToggleAutoUpgrader: () => void;
  onClaimQuest: (questId: string) => void;
  onActivateGlobalBoost: () => void;
  onOpenCrate: () => void;
  onOpenEnergyShop: () => void;
  onPayTax: () => void;
  onPrestige: () => void;
  onBuyResource: (resourceId: ResourceId, qty: number) => void;
  onSellResource: (resourceId: ResourceId, qty: number) => void;
  onStartExpedition: (expeditionId: string) => void;
  onClaimExpedition: (expeditionId: string) => void;
  onOpenVault: () => void;
}

export function ManagementPanel({
  state,
  activities,
  buyMode,
  powerInfo,
  lastCrateDrop,
  lastVaultSummary,
  onUpgradeStation,
  onUpgradeAllStations,
  onUnlockStation,
  onHireManager,
  onActivateManagerBoost,
  onBuyUpgrade,
  onBuyRubyCheat,
  onToggleAutoUpgrader,
  onClaimQuest,
  onActivateGlobalBoost,
  onOpenCrate,
  onOpenEnergyShop,
  onPayTax,
  onPrestige,
  onBuyResource,
  onSellResource,
  onStartExpedition,
  onClaimExpedition,
  onOpenVault,
}: ManagementPanelProps) {
  const [tab, setTab] = useState<PanelTab>('stations');
  const [confirmPrestige, setConfirmPrestige] = useState(false);
  const [showAllStations, setShowAllStations] = useState(false);
  const [showAllManagers, setShowAllManagers] = useState(false);

  const claimableQuestsCount = QUESTS.filter((q) => {
    if (state.claimedQuests.includes(q.id)) return false;
    const { current, target } = q.check(state);
    return current >= target;
  }).length;

  const pendingStars = calcPendingPrestigeStars(state.lifetimeCash, state.prestigeStars);
  const rankInfo = getTycoonRank(state);
  const taxInfo = getTaxStatus(state);
  const rawTaxOwed = Math.max(0, state.taxOwed ?? 0);
  const taxOwed = rawTaxOwed < 10 ? Number(rawTaxOwed.toFixed(2)) : Math.floor(rawTaxOwed);
  const upgradeAllUnlocked = hasUpgradeAllUnlocked(state);
  const now = Date.now();
  const freeCrateReady = now >= state.nextFreeCrateAt;
  const freeCrateWaitSec = Math.max(0, Math.ceil((state.nextFreeCrateAt - now) / 1000));
  const canOpenCrate = freeCrateReady || state.gems >= 5;
  const readyExpeditionsCount = Object.values(activities.activeExpeditions).filter(
    (ex) => now >= ex.endsAt,
  ).length;
  const vaultReady = now >= activities.nextVaultAt;
  const activitiesBadge = readyExpeditionsCount + (vaultReady ? 1 : 0);
  const autoIncomePerSec = getTotalAutoIncomePerSec(state);

  const unlockedCount = STATIONS.filter((s) => state.stations[s.id]?.unlocked).length;
  const hiredCount = STATIONS.filter((s) => state.stations[s.id]?.hasManager).length;

  // Keep DOM snappy by showing all unlocked + next 6 locked unless user expands all 50
  const maxVisibleIdx = Math.min(STATIONS.length, unlockedCount + 6);
  const visibleStations = showAllStations ? STATIONS : STATIONS.slice(0, maxVisibleIdx);
  const visibleManagers = showAllManagers ? STATIONS : STATIONS.slice(0, maxVisibleIdx);

  return (
    <section
      aria-label="Управление заводом"
      className="workspace-iridescent flex h-full flex-col border-t border-amber-300/25 lg:border-t-0 lg:border-l"
    >
      {/* Festive Segmented Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Разделы управления"
        className="workspace-bar-iridescent grid shrink-0 grid-cols-5 gap-1 border-b border-amber-300/25 p-1.5"
      >
        {(
          [
            { id: 'stations', label: 'Карьеры' },
            { id: 'managers', label: 'Менедж.' },
            {
              id: 'upgrades',
              label: 'Улучш.',
              badge: claimableQuestsCount + (freeCrateReady ? 1 : 0),
            },
            {
              id: 'activities',
              label: 'Биржа',
              badge: activitiesBadge > 0 ? activitiesBadge : undefined,
            },
            {
              id: 'prestige',
              label: 'Престиж',
              badge:
                pendingStars > 0
                  ? pendingStars >= 1000
                    ? '★!'
                    : formatCompactNumber(pendingStars)
                  : undefined,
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
              data-testid={`tab-${item.id}`}
              onClick={() => {
                setTab(item.id);
                setConfirmPrestige(false);
              }}
              className={`flex min-h-[40px] items-center justify-center gap-0.5 sm:gap-1 rounded-md px-0.5 sm:px-1.5 py-2 text-[10px] sm:text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                active ? 'xmas-btn-red' : 'xmas-btn-dark'
              }`}
            >
              <span className="truncate">{item.label}</span>
              {Boolean(item.badge) && (
                <span
                  className={`rounded px-1 font-mono-num text-[9px] sm:text-[10px] font-extrabold ${
                    active ? 'bg-amber-300 text-[#1c1003]' : 'bg-rose-500 text-white'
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
            <div className="flex items-center justify-between gap-2 rounded-lg border border-amber-300/35 bg-gradient-to-r from-emerald-900/50 via-[#0d2424] to-rose-950/45 px-3 py-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-200 truncate">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span>Ранг: {rankInfo.title}</span>
                </div>
                <div className="text-[11px] text-emerald-100/80 truncate">
                  Открыто: {unlockedCount}/{STATIONS.length} · След. цель: {rankInfo.nextHint}
                </div>
              </div>
              <span className="shrink-0 rounded-md border border-emerald-400/45 bg-emerald-500/20 px-2 py-1 font-mono-num text-[11px] font-extrabold text-emerald-300">
                +{rankInfo.bonusPercent}%
              </span>
            </div>

            {/* Power Status + Energy Shop Teleport Strip */}
            <div
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                powerInfo.hasPower
                  ? 'border-cyan-400/40 bg-gradient-to-r from-[#072638]/90 via-[#0a2f32]/85 to-[#18173d]/90'
                  : 'border-rose-400/80 bg-rose-950/75 animate-pulse'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                  <Zap className={`h-3.5 w-3.5 shrink-0 ${powerInfo.hasPower ? 'text-cyan-300' : 'text-rose-300'}`} />
                  <span className="truncate">
                    Энергия: {formatPowerKw(powerInfo.capacityKw)} / {formatPowerKw(powerInfo.demandKw)} ({powerInfo.efficiencyPct}%)
                  </span>
                </div>
                <div className="text-[11px] font-semibold text-cyan-200/85 truncate">
                  {powerInfo.hasPower
                    ? `Счёт за свет: ${formatMoney(powerInfo.upkeepPerSec)}/с`
                    : 'Завод остановлен! Купите генератор в Магазине.'}
                </div>
              </div>
              <button
                type="button"
                data-testid="panel-open-shop-btn"
                onClick={onOpenEnergyShop}
                className={`min-h-[36px] shrink-0 rounded-lg px-3 py-1 text-xs font-extrabold whitespace-nowrap ${
                  powerInfo.hasPower ? 'xmas-btn-ice' : 'xmas-btn-red'
                }`}
              >
                Магазин
              </button>
            </div>

            {/* State Factory Tax Card with ONLINE-ONLY 30-day foreclosure countdown */}
            <div
              data-testid="tax-card"
              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
                taxInfo.status === 'overdue'
                  ? 'border-rose-400/70 bg-rose-950/55'
                  : taxInfo.status === 'clean'
                  ? 'border-emerald-400/60 bg-emerald-950/45'
                  : 'border-amber-300/40 bg-amber-950/35'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-white">
                  <Landmark className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span className="truncate">Гос. налог: {formatMoney(taxOwed)}</span>
                </div>
                <div
                  className={`text-[11px] font-semibold truncate ${
                    taxInfo.status === 'overdue'
                      ? 'text-rose-300'
                      : taxInfo.status === 'clean'
                      ? 'text-emerald-300'
                      : 'text-amber-200/85'
                  }`}
                >
                  {taxInfo.label}
                  {taxOwed >= 0.01
                    ? ` · сброс (в сети): ${formatOnlineCountdown(taxInfo.secondsToForeclosure)}`
                    : ' · оффлайн не тикает'}
                </div>
              </div>
              <button
                type="button"
                data-testid="pay-tax-btn"
                disabled={taxOwed <= 0 || state.cash <= 0}
                onClick={onPayTax}
                className={`min-h-[38px] shrink-0 rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap ${
                  taxOwed > 0 && state.cash >= taxOwed
                    ? 'xmas-btn-green'
                    : taxOwed > 0 && state.cash > 0
                    ? 'xmas-btn-gold'
                    : 'xmas-btn-dark opacity-50 cursor-not-allowed'
                }`}
              >
                {taxOwed <= 0 ? 'Оплачено' : state.cash >= taxOwed ? 'Оплатить' : 'Часть'}
              </button>
            </div>

            {/* Upgrade All Workshops Button (unlocked for 400 gems in Upgrades tab!) */}
            {upgradeAllUnlocked ? (
              <button
                type="button"
                data-testid="upgrade-all-btn"
                disabled={state.cash <= 0}
                onClick={onUpgradeAllStations}
                className="xmas-btn-gold flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold shadow-lg disabled:opacity-60"
              >
                <Layers className="h-4 w-4" />
                <span>Прокачать все карьеры разом!</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setTab('upgrades')}
                className="flex min-h-[36px] w-full items-center justify-between gap-2 rounded-xl border border-sky-400/35 bg-[#091f34]/80 px-3 py-1.5 text-[11px] font-bold text-sky-200 hover:border-sky-300"
              >
                <span className="flex items-center gap-1.5 truncate">
                  <Layers className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                  <span>Пульт «Прокачать все карьеры»</span>
                </span>
                <span className="shrink-0 rounded bg-sky-500/20 px-2 py-0.5 font-mono-num text-sky-200">
                  💎 400 в Улучш.
                </span>
              </button>
            )}

            {visibleStations.map((def, idx) => (
              <StationCard
                key={def.id}
                def={def}
                idx={idx}
                state={state}
                buyMode={buyMode}
                onUnlock={onUnlockStation}
                onUpgrade={onUpgradeStation}
              />
            ))}

            {STATIONS.length > maxVisibleIdx && (
              <button
                type="button"
                onClick={() => setShowAllStations((v) => !v)}
                className="xmas-btn-ice flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold"
              >
                {showAllStations ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                <span>
                  {showAllStations
                    ? 'Скрыть дальние закрытые цеха'
                    : `Показать все ${STATIONS.length} карьеров и цехов`}
                </span>
              </button>
            )}
          </div>
        )}

        {tab === 'managers' && (
          <div className="space-y-3">
            <p className="text-xs text-emerald-100/85">
              Всего {STATIONS.length} уникальных менеджеров (нанято {hiredCount}): особые рамки по роли — <b>Скорость</b>, <b>Скидка</b>, <b>Прибыль</b>!
            </p>
            {visibleManagers.map((def, idx) => (
              <ManagerCard
                key={def.id}
                def={def}
                idx={idx}
                state={state}
                onHire={onHireManager}
                onBoost={onActivateManagerBoost}
              />
            ))}

            {STATIONS.length > maxVisibleIdx && (
              <button
                type="button"
                onClick={() => setShowAllManagers((v) => !v)}
                className="xmas-btn-ice flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold"
              >
                {showAllManagers ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                <span>
                  {showAllManagers
                    ? 'Скрыть менеджеров закрытых цехов'
                    : `Показать всех ${STATIONS.length} менеджеров`}
                </span>
              </button>
            )}
          </div>
        )}

        {tab === 'upgrades' && (
          <div className="space-y-4">
            {/* Rebalanced Ruby Black Market */}
            <div
              data-testid="ruby-cheat-shop"
              className="rounded-xl border border-rose-400/55 bg-gradient-to-br from-rose-900/45 via-[#1f1024] to-emerald-950/35 p-3.5 space-y-2.5 shadow-lg"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-sm font-extrabold text-rose-100">
                  <Flame className="h-4 w-4 text-rose-400" />
                  <span>Рубиновый Рынок (Сбалансирован)</span>
                </div>
                <span className="font-mono-num text-xs font-extrabold text-amber-300">
                  ♦ {formatRubies(state.rubies)} Руб.
                </span>
              </div>
              <p className="text-[11px] text-rose-100/90">
                ♦ Рубины больше НЕ падают бесплатно — получить их можно <b>только с Перерождений (+{formatRubies(PRESTIGE_RUBY_REWARD)} ♦)</b>.
              </p>

              <div className="space-y-2">
                {RUBY_CHEATS.map((rc) => {
                  const owned = state.rubyUpgrades.includes(rc.id);
                  const canAfford = !owned && state.rubies >= rc.rubyCost;
                  return (
                    <div
                      key={rc.id}
                      className="flex items-center justify-between gap-2.5 rounded-lg border border-rose-400/30 bg-black/35 p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-white truncate">{rc.name}</div>
                        <div className="text-[11px] text-rose-100/80">{rc.effectLabel}</div>
                      </div>
                      {owned ? (
                        rc.kind === 'auto_upgrader' ? (
                          <button
                            type="button"
                            onClick={onToggleAutoUpgrader}
                            className={`flex min-h-[36px] shrink-0 items-center gap-1 rounded-lg px-3 py-1 text-xs font-extrabold ${
                              state.autoUpgradeEnabled ? 'xmas-btn-green' : 'xmas-btn-dark'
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
                          className={`min-h-[40px] shrink-0 rounded-lg px-3 py-1.5 font-mono-num text-xs font-extrabold whitespace-nowrap ${
                            canAfford ? 'xmas-btn-red' : 'xmas-btn-dark opacity-65 cursor-not-allowed'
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

            {/* Lucky Christmas Gift Crate (NO free rubies!) */}
            <div className="rounded-lg border border-amber-300/45 bg-gradient-to-br from-rose-900/35 via-[#0e2826] to-emerald-900/35 p-3 space-y-2.5 shadow-md">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-extrabold text-amber-200">
                    <PackageOpen className="h-4 w-4 shrink-0 text-amber-300" />
                    <span>🎁 Подарочный Контейнер</span>
                  </div>
                  <p className="mt-0.5 text-xs text-emerald-100/85">
                    Джекпот ₽, +10–15 💎, Турбо x2 или Мега-Лихорадка x5!
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!canOpenCrate}
                  onClick={onOpenCrate}
                  data-testid="open-crate-btn"
                  className={`min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap ${
                    canOpenCrate ? 'xmas-btn-red' : 'xmas-btn-dark opacity-70 cursor-not-allowed'
                  }`}
                >
                  {freeCrateReady ? 'Открыть!' : `Открыть · 5 💎 (${freeCrateWaitSec}с)`}
                </button>
              </div>
              {lastCrateDrop && (
                <div className="flex items-center justify-between rounded-md border border-amber-300/45 bg-black/35 px-3 py-1.5 text-xs font-bold text-amber-200">
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                    Выпало: {lastCrateDrop.label}
                  </span>
                  <span className="font-mono-num text-emerald-300">{lastCrateDrop.detail}</span>
                </div>
              )}
            </div>

            {/* Global 2x Overdrive Card */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-400/45 bg-gradient-to-r from-amber-900/35 to-emerald-950/35 p-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-amber-300">
                  Турбо-смена x2 на 2 минуты
                </div>
                <p className="mt-0.5 text-xs text-emerald-100/85">
                  {state.adBoostRemaining > 0
                    ? `Активно ещё ${formatDuration(state.adBoostRemaining)} — выручка удвоена`
                    : `Удваивает авто-доход всех ${STATIONS.length} цехов`}
                </p>
              </div>
              <button
                type="button"
                onClick={onActivateGlobalBoost}
                className="xmas-btn-gold min-h-[44px] shrink-0 rounded-lg px-4 py-2 text-xs font-extrabold whitespace-nowrap"
              >
                {state.adBoostRemaining > 0 ? '+2 мин' : 'Включить x2'}
              </button>
            </div>

            {/* Quests (gems only) */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Задания за кристаллы ({QUESTS.length})
              </h3>
              {QUESTS.map((q) => {
                const claimed = state.claimedQuests.includes(q.id);
                const { current, target } = q.check(state);
                const done = current >= target;
                const pct = Math.min(100, Math.round((current / target) * 100));

                return (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-emerald-500/30 bg-[#0b2323]/90 p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">{q.title}</div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/45">
                          <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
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
                        className={`relative overflow-hidden flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 font-mono-num text-xs font-extrabold whitespace-nowrap ${
                          done ? 'xmas-btn-green' : 'xmas-btn-dark opacity-70 cursor-not-allowed'
                        }`}
                      >
                        <Gem className="relative z-10 h-3.5 w-3.5" />
                        <span className="relative z-10">+{q.rewardGems}</span>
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

            {/* Tech & Christmas Upgrades */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Технологии и новогодние улучшения ({UPGRADES.length})
              </h3>
              {UPGRADES.map((upg) => {
                const owned = state.purchasedUpgrades.includes(upg.id);
                const balance = upg.currency === 'gems' ? state.gems : state.cash;
                const canAfford = !owned && balance >= upg.cost;
                const pct = Math.min(100, Math.max(0, (balance / Math.max(1, upg.cost)) * 100));

                return (
                  <div
                    key={upg.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-amber-300/25 bg-[#0e2226]/90 p-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{upg.name}</div>
                      <div className="text-xs text-emerald-100/80">{upg.effectLabel}</div>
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
                        className={`relative overflow-hidden flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap ${
                          canAfford
                            ? upg.currency === 'gems'
                              ? 'xmas-btn-ice'
                              : 'xmas-btn-gold'
                            : 'xmas-btn-dark opacity-70 cursor-not-allowed'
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
                              upg.currency === 'gems' ? 'bg-sky-400/80' : 'bg-amber-400/85'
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

        {tab === 'activities' && (
          <ActivitiesTab
            activities={activities}
            cash={state.cash}
            incomePerSec={autoIncomePerSec}
            lastVaultSummary={lastVaultSummary}
            onBuyResource={onBuyResource}
            onSellResource={onSellResource}
            onStartExpedition={onStartExpedition}
            onClaimExpedition={onClaimExpedition}
            onOpenVault={onOpenVault}
          />
        )}

        {tab === 'prestige' && (
          <div className="space-y-4">
            <div className="rounded-lg border border-amber-300/45 bg-gradient-to-br from-rose-950/45 via-[#0e2624] to-emerald-950/45 p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <Award className="h-6 w-6 text-amber-300 shrink-0" />
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    🎄 Перерождение империи (Престиж)
                  </h3>
                  <p className="text-xs text-emerald-100/85">
                    Единственный способ добыть Рубины ♦! Сбросьте цеха и получите Звёзды (+25% за ★), +10 💎 и <b>+{formatRubies(PRESTIGE_RUBY_REWARD)} ♦</b>.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-white/15 py-3 font-mono-num">
                <div>
                  <div className="text-[11px] text-emerald-100/80">Ваши звёзды</div>
                  <div className="text-base sm:text-lg font-bold text-white truncate">
                    ★ {formatCompactNumber(state.prestigeStars)} (x{formatMultiplier(getPrestigeMultiplier(state.prestigeStars))})
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-emerald-100/80">Награда сейчас</div>
                  <div className="text-base sm:text-lg font-bold text-amber-300 truncate">
                    +{formatCompactNumber(pendingStars)} ★ · +{pendingStars >= 1 ? formatRubies(PRESTIGE_RUBY_REWARD) : '0'} ♦
                  </div>
                </div>
              </div>

              <div className="text-xs text-emerald-100 font-mono-num">
                Всего заработано за карьеру: {formatMoney(state.lifetimeCash)}
              </div>

              {pendingStars <= 0 ? (
                <div className="rounded-lg border border-amber-400/35 bg-amber-950/40 px-3 py-2.5 text-xs text-amber-200">
                  Заработайте минимум 100K ₽ за карьеру, чтобы получить первую звезду престижа и +{formatRubies(PRESTIGE_RUBY_REWARD)} ♦.
                </div>
              ) : !confirmPrestige ? (
                <button
                  type="button"
                  onClick={() => setConfirmPrestige(true)}
                  className="xmas-btn-red flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-extrabold"
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  Переродиться (+{formatCompactNumber(pendingStars)} ★ и +{formatRubies(PRESTIGE_RUBY_REWARD)} ♦)
                </button>
              ) : (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmPrestige(false);
                      onPrestige();
                    }}
                    className="xmas-btn-green min-h-[44px] flex-1 rounded-lg px-4 py-2.5 text-xs font-extrabold"
                  >
                    Подтвердить (+{formatCompactNumber(pendingStars)} ★, +{formatRubies(PRESTIGE_RUBY_REWARD)} ♦)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmPrestige(false)}
                    className="xmas-btn-dark min-h-[44px] rounded-lg px-4 py-2.5 text-xs font-semibold"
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
