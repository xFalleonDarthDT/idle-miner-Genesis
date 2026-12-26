import { useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  Check,
  Coins,
  Gem,
  Lock,
  UserCheck,
  Zap,
} from 'lucide-react';
import {
  QUESTS,
  STATIONS,
  UPGRADES,
  calcMaxAffordable,
  calcPendingPrestigeStars,
  calcUpgradeCost,
  formatDuration,
  formatMoney,
  getMilestoneMultiplier,
  getNextMilestone,
  getPrestigeMultiplier,
  getStationDiscount,
  getStationIncomePerSec,
  type BuyMode,
  type TycoonSaveState,
} from '../tycoon/economy';
import { ManagerAvatar } from './ManagerAvatar';

export type PanelTab = 'stations' | 'managers' | 'upgrades' | 'prestige';

interface ManagementPanelProps {
  state: TycoonSaveState;
  buyMode: BuyMode;
  onUpgradeStation: (stationId: string) => void;
  onUnlockStation: (stationId: string) => void;
  onRunStation: (stationId: string) => void;
  onHireManager: (stationId: string) => void;
  onActivateManagerBoost: (stationId: string) => void;
  onBuyUpgrade: (upgradeId: string) => void;
  onClaimQuest: (questId: string) => void;
  onActivateGlobalBoost: () => void;
  onPrestige: () => void;
}

export function ManagementPanel({
  state,
  buyMode,
  onUpgradeStation,
  onUnlockStation,
  onRunStation,
  onHireManager,
  onActivateManagerBoost,
  onBuyUpgrade,
  onClaimQuest,
  onActivateGlobalBoost,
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

  return (
    <section
      aria-label="Управление заводом"
      className="flex h-full flex-col border-t border-white/10 bg-[#181c23] lg:border-t-0 lg:border-l"
    >
      {/* Segmented Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Разделы управления"
        className="grid shrink-0 grid-cols-4 gap-1 border-b border-white/10 bg-[#14171c] p-1.5"
      >
        {(
          [
            { id: 'stations', label: 'Цеха' },
            { id: 'managers', label: 'Менеджеры' },
            { id: 'upgrades', label: claimableQuestsCount > 0 ? `Улучшения (${claimableQuestsCount})` : 'Улучшения' },
            { id: 'prestige', label: pendingStars > 0 ? `Престиж (+${pendingStars})` : 'Престиж' },
          ] as const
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
              className={`min-h-[40px] rounded-md px-2 py-2 text-xs font-bold whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-amber-400 ${
                active
                  ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-[#0f1318] border-b-2 border-amber-800 shadow'
                  : 'bg-[#1e232c] text-stone-300 hover:bg-[#272e3a] hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content Area */}
      <div className="tycoon-scroll flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
        {tab === 'stations' && (
          <div className="space-y-3">
            {STATIONS.map((def, idx) => {
              const prog = state.stations[def.id];
              if (!prog?.unlocked) {
                const canUnlock = state.cash >= def.unlockCost;
                const pct = Math.min(100, Math.max(0, (state.cash / Math.max(1, def.unlockCost)) * 100));
                return (
                  <div
                    key={def.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#1d222b] p-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-bold text-stone-200">
                        <Lock className="h-4 w-4 shrink-0 text-emerald-400" />
                        <span className="truncate">Этаж {idx + 1}. {def.name}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-stone-400 truncate">{def.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      disabled={!canUnlock}
                      onClick={() => onUnlockStation(def.id)}
                      className={`relative overflow-hidden min-h-[44px] shrink-0 rounded-lg px-4 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap border ${
                        canUnlock
                          ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-[#051610] border-emerald-200/70 border-b-[3px] border-b-emerald-900 shadow-lg shadow-emerald-500/20 hover:brightness-110 active:translate-y-[1px]'
                          : 'cursor-not-allowed bg-gradient-to-b from-[#172b25] to-[#13201c] text-emerald-300 border-emerald-500/40 border-b-[3px] border-b-emerald-950'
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
              const milestoneMult = getMilestoneMultiplier(prog.level);
              const { prev, next } = getNextMilestone(prog.level);
              const milestonePct = Math.min(
                100,
                Math.max(0, ((prog.level - prev) / Math.max(1, next - prev)) * 100),
              );

              return (
                <div
                  key={def.id}
                  className="rounded-lg border border-white/10 bg-[#1d222b] p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold text-white truncate">
                        {def.name}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-stone-300 font-mono-num">
                        <span>Ур. {prog.level}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-300">{formatMoney(rate)}/с</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-stone-400">Бонус x{milestoneMult}</span>
                        {prog.hasManager && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-400">Авто</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!prog.hasManager && (
                        <button
                          type="button"
                          onClick={() => onRunStation(def.id)}
                          className="min-h-[44px] rounded-lg border border-sky-400/50 border-b-[3px] border-b-sky-800 bg-gradient-to-b from-sky-500 to-sky-700 px-3 py-2 text-xs font-extrabold text-white whitespace-nowrap shadow-md shadow-sky-500/20 hover:brightness-110 active:translate-y-[1px]"
                        >
                          Запуск
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => onUpgradeStation(def.id)}
                        className={`relative overflow-hidden flex min-h-[44px] flex-col items-end justify-center rounded-lg px-3.5 py-1.5 font-mono-num whitespace-nowrap border ${
                          canBuy
                            ? 'bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 text-[#0f1318] border-amber-200/80 border-b-[3px] border-b-amber-800 shadow-lg shadow-amber-500/25 hover:brightness-110 active:translate-y-[1px]'
                            : 'cursor-not-allowed bg-gradient-to-b from-[#2b2317] to-[#1e1a15] text-amber-200 border-amber-500/40 border-b-[3px] border-b-amber-900/80'
                        }`}
                      >
                        <span className="relative z-10 text-xs font-extrabold leading-tight">
                          Улучшить +{displayCount}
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
                  </div>

                  {/* Milestone progress toward next x2 output multiplier */}
                  <div className="mt-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-stone-400 font-mono-num">
                      <span>Веха ур. {prog.level}/{next}</span>
                      <span>След. награда: x2 доход</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/40">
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
            <p className="text-xs text-stone-400">
              Менеджеры запускают цеха автоматически и открывают активное ускорение производства.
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
                  className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#1d222b] p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <ManagerAvatar
                      kind={def.managerAvatar}
                      name={def.managerName}
                      accentColor={def.accentColor}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{def.managerName}</div>
                      <div className="text-xs text-stone-400 truncate">
                        {def.name} · {def.managerRole}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-emerald-400 truncate">
                        {def.managerPerkLabel}
                      </div>
                    </div>
                  </div>

                  {!unlocked ? (
                    <span className="shrink-0 text-xs font-medium text-stone-400 whitespace-nowrap">
                      Цех закрыт
                    </span>
                  ) : !hired ? (
                    <button
                      type="button"
                      disabled={!canHire}
                      onClick={() => onHireManager(def.id)}
                      className={`relative overflow-hidden min-h-[44px] shrink-0 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap border ${
                        canHire
                          ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-[#051610] border-emerald-200/70 border-b-[3px] border-b-emerald-900 shadow-lg shadow-emerald-500/20 hover:brightness-110 active:translate-y-[1px]'
                          : 'cursor-not-allowed bg-gradient-to-b from-[#172b25] to-[#13201c] text-emerald-300 border-emerald-500/40 border-b-[3px] border-b-emerald-950'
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
                          : 'cursor-not-allowed bg-gradient-to-b from-[#1e2736] to-[#171d27] text-sky-300 border-sky-500/35 border-b-[3px] border-b-sky-950'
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
            {/* Global 2x Overdrive Card */}
            <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
              <div className="min-w-0">
                <div className="text-sm font-bold text-amber-300">
                  Турбо-смена x2 на 2 минуты
                </div>
                <p className="mt-0.5 text-xs text-stone-300">
                  {state.adBoostRemaining > 0
                    ? `Активно ещё ${formatDuration(state.adBoostRemaining)} — вся выручка удвоена`
                    : 'Удваивает доход всех цехов и кликов бесплатно'}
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
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Задания за кристаллы
              </h3>
              {QUESTS.map((q) => {
                const claimed = state.claimedQuests.includes(q.id);
                const { current, target } = q.check(state);
                const done = current >= target;
                const pct = Math.min(100, Math.round((current / target) * 100));

                return (
                  <div
                    key={q.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#1d222b] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">{q.title}</div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/40">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="font-mono-num text-[11px] text-stone-400 shrink-0">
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
                            : 'cursor-not-allowed bg-gradient-to-b from-[#172b25] to-[#13201c] text-emerald-300 border-emerald-500/40 border-b-[3px] border-b-emerald-950'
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

            {/* Tech Upgrades */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-400">
                Технологии завода
              </h3>
              {UPGRADES.map((upg) => {
                const owned = state.purchasedUpgrades.includes(upg.id);
                const balance = upg.currency === 'gems' ? state.gems : state.cash;
                const canAfford = !owned && balance >= upg.cost;
                const pct = Math.min(100, Math.max(0, (balance / Math.max(1, upg.cost)) * 100));

                return (
                  <div
                    key={upg.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-white/10 bg-[#1d222b] p-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white truncate">{upg.name}</div>
                      <div className="text-xs text-stone-400">{upg.effectLabel}</div>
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
                            ? 'cursor-not-allowed bg-gradient-to-b from-[#172b25] to-[#13201c] text-emerald-300 border-emerald-500/40 border-b-[3px] border-b-emerald-950'
                            : 'cursor-not-allowed bg-gradient-to-b from-[#2b2317] to-[#1e1a15] text-amber-200 border-amber-500/40 border-b-[3px] border-b-amber-900/80'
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
            <div className="rounded-lg border border-white/10 bg-[#1d222b] p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <Award className="h-6 w-6 text-amber-400 shrink-0" />
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    Реинвест империи (Престиж)
                  </h3>
                  <p className="text-xs text-stone-400">
                    Обнулите цеха и деньги, чтобы получить постоянные Звёзды Престижа (+25% к доходу за каждую ★) и +10 кристаллов.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-3 font-mono-num">
                <div>
                  <div className="text-[11px] text-stone-400">Ваши звёзды</div>
                  <div className="text-lg font-bold text-white">
                    ★ {state.prestigeStars} (x{getPrestigeMultiplier(state.prestigeStars).toFixed(2)})
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-stone-400">Получите сейчас</div>
                  <div className="text-lg font-bold text-amber-400">
                    +{pendingStars} ★
                  </div>
                </div>
              </div>

              <div className="text-xs text-stone-300 font-mono-num">
                Всего заработано за карьеру: {formatMoney(state.lifetimeCash)}
              </div>

              {pendingStars <= 0 ? (
                <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2.5 text-xs text-amber-200">
                  Заработайте минимум 100K ₽ за карьеру, чтобы получить первую звезду престижа.
                </div>
              ) : !confirmPrestige ? (
                <button
                  type="button"
                  onClick={() => setConfirmPrestige(true)}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-amber-200/80 border-b-[3px] border-b-amber-800 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-600 px-4 py-2.5 text-sm font-extrabold text-[#0f1318] shadow-lg shadow-amber-500/25 hover:brightness-110 active:translate-y-[1px]"
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  Перезапустить за +{pendingStars} ★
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
                    Подтвердить (+{pendingStars} ★ и +10 💎)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmPrestige(false)}
                    className="min-h-[44px] rounded-lg border border-white/15 bg-[#262d3a] px-4 py-2.5 text-xs font-semibold text-stone-200 hover:bg-[#313a4a]"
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
