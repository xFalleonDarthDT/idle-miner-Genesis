/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Coins, Flame, Gem, Pause, Settings, Star, Volume2, VolumeX, Zap } from 'lucide-react';
import {
  QUESTS,
  STATIONS,
  UPGRADES,
  calcDroneReward,
  calcMaxAffordable,
  calcOfflineEarnings,
  calcUpgradeCost,
  createInitialSaveState,
  formatDuration,
  formatMoney,
  getComboMultiplier,
  getManualTapReward,
  getMilestoneMultiplier,
  getPrestigeMultiplier,
  getStationDiscount,
  getTotalAutoIncomePerSec,
  performPrestigeReset,
  stepTycoonSimulation,
  type BuyMode,
  type GraphicsQuality,
  type TycoonSaveState,
} from './tycoon/economy';
import { tycoonAudio } from './tycoon/audio';
import { FactoryCanvas } from './components/FactoryCanvas';
import { ManagementPanel } from './components/ManagementPanel';
import { TitleScreen } from './components/TitleScreen';
import { OfflineModal, PauseModal } from './components/GameModals';
import { SettingsModal } from './components/SettingsModal';

type GamePhase = 'title' | 'playing' | 'paused';

const STORAGE_KEY = 'mega_factory_tycoon_v1';
const GFX_STORAGE_KEY = 'mega_factory_gfx_v1';

function loadSavedState(): { state: TycoonSaveState; hasSave: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: createInitialSaveState(), hasSave: false };
    const parsed = JSON.parse(raw) as Partial<TycoonSaveState>;
    const base = createInitialSaveState(Date.now());
    const mergedStations = { ...base.stations };
    if (parsed.stations && typeof parsed.stations === 'object') {
      for (const def of STATIONS) {
        const s = parsed.stations[def.id];
        if (s && typeof s === 'object') {
          mergedStations[def.id] = {
            unlocked: Boolean(s.unlocked ?? (def.floorIndex === 0)),
            level: Number.isFinite(s.level) ? Math.max(0, Number(s.level)) : def.floorIndex === 0 ? 1 : 0,
            hasManager: Boolean(s.hasManager),
            cycleProgress: Number.isFinite(s.cycleProgress) ? Math.max(0, Math.min(1, Number(s.cycleProgress))) : 0,
            boostRemaining: Number.isFinite(s.boostRemaining) ? Math.max(0, Number(s.boostRemaining)) : 0,
            boostCooldown: Number.isFinite(s.boostCooldown) ? Math.max(0, Number(s.boostCooldown)) : 0,
          };
        }
      }
    }
    const merged: TycoonSaveState = {
      cash: Number.isFinite(parsed.cash) ? Math.max(0, Number(parsed.cash)) : 0,
      lifetimeCash: Number.isFinite(parsed.lifetimeCash) ? Math.max(0, Number(parsed.lifetimeCash)) : 0,
      gems: Number.isFinite(parsed.gems) ? Math.max(0, Number(parsed.gems)) : 10,
      prestigeStars: Number.isFinite(parsed.prestigeStars) ? Math.max(0, Number(parsed.prestigeStars)) : 0,
      totalClicks: Number.isFinite(parsed.totalClicks) ? Math.max(0, Number(parsed.totalClicks)) : 0,
      adBoostRemaining: Number.isFinite(parsed.adBoostRemaining) ? Math.max(0, Number(parsed.adBoostRemaining)) : 0,
      purchasedUpgrades: Array.isArray(parsed.purchasedUpgrades) ? parsed.purchasedUpgrades.filter((x) => typeof x === 'string') : [],
      claimedQuests: Array.isArray(parsed.claimedQuests) ? parsed.claimedQuests.filter((x) => typeof x === 'string') : [],
      stations: mergedStations,
      lastSavedAt: Number.isFinite(parsed.lastSavedAt) ? Number(parsed.lastSavedAt) : Date.now(),
    };
    const hasProgress = merged.lifetimeCash > 0 || merged.prestigeStars > 0 || (merged.stations.quarry?.level ?? 1) > 1;
    return { state: merged, hasSave: hasProgress };
  } catch {
    return { state: createInitialSaveState(), hasSave: false };
  }
}

function loadGraphicsQuality(): GraphicsQuality {
  try {
    const val = localStorage.getItem(GFX_STORAGE_KEY);
    if (val === 'low' || val === 'medium' || val === 'ultra') return val;
  } catch {}
  return 'ultra';
}

export default function App() {
  const initialLoad = useRef(loadSavedState());
  const [phase, setPhase] = useState<GamePhase>(() => {
    const auto = new URLSearchParams(window.location.search).get('autostart') === '1';
    return auto ? 'playing' : 'title';
  });
  const [state, setState] = useState<TycoonSaveState>(initialLoad.current.state);
  const [buyMode, setBuyMode] = useState<BuyMode>(1);
  const [muted, setMuted] = useState(false);
  const [graphicsQuality, setGraphicsQuality] = useState<GraphicsQuality>(loadGraphicsQuality);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [tapStreak, setTapStreak] = useState(0);
  const comboExpiryRef = useRef(0);

  const [offlineData, setOfflineData] = useState<{ open: boolean; secondsAway: number; earned: number }>(() => {
    const off = calcOfflineEarnings(initialLoad.current.state, Date.now());
    return { open: off.earned > 0, secondsAway: off.secondsAway, earned: off.earned };
  });

  const pulseEventRef = useRef<((stationId: string, amount: number, isUpgrade?: boolean) => void) | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const tapStreakRef = useRef(tapStreak);
  tapStreakRef.current = tapStreak;

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const handleChangeGraphics = useCallback((q: GraphicsQuality) => {
    setGraphicsQuality(q);
    try {
      localStorage.setItem(GFX_STORAGE_KEY, q);
    } catch {}
  }, []);

  const saveNow = useCallback(() => {
    try {
      const payload: TycoonSaveState = { ...stateRef.current, lastSavedAt: Date.now() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }, []);

  useEffect(() => {
    const saveTimer = window.setInterval(saveNow, 2000);
    const onHide = () => saveNow();
    window.addEventListener('beforeunload', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(saveTimer);
      window.removeEventListener('beforeunload', onHide);
      document.removeEventListener('visibilitychange', onHide);
      saveNow();
    };
  }, [saveNow]);

  // 10Hz Economy Simulation Loop + Combo decay
  useEffect(() => {
    let last = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      if (tapStreakRef.current > 0 && now > comboExpiryRef.current) {
        setTapStreak(0);
      }
      if (phaseRef.current !== 'playing') return;
      setState((prev) => {
        const res = stepTycoonSimulation(prev, dt);
        return res.next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  const handleStart = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setPhase('playing');
  }, []);

  const bumpCombo = useCallback(() => {
    comboExpiryRef.current = performance.now() + 2100;
    setTapStreak((prev) => Math.min(40, prev + 1));
  }, []);

  const handleTapFloor = useCallback((stationId: string) => {
    const def = STATIONS.find((s) => s.id === stationId);
    if (!def) return;
    tycoonAudio.playTap();
    bumpCombo();
    const comboMult = getComboMultiplier(tapStreakRef.current + 1);
    setState((prev) => {
      const prog = prev.stations[stationId];
      if (!prog?.unlocked) return prev;
      const gain = getManualTapReward(def, prev) * comboMult;
      const nextProgress = prog.hasManager ? prog.cycleProgress : Math.min(0.99, prog.cycleProgress + 0.34);
      return {
        ...prev,
        cash: prev.cash + gain,
        lifetimeCash: prev.lifetimeCash + gain,
        totalClicks: prev.totalClicks + 1,
        stations: {
          ...prev.stations,
          [stationId]: {
            ...prog,
            cycleProgress: nextProgress,
          },
        },
      };
    });
  }, [bumpCombo]);

  const handleCatchDrone = useCallback(() => {
    const reward = calcDroneReward(stateRef.current);
    tycoonAudio.playMilestone();
    setState((prev) => ({
      ...prev,
      cash: prev.cash + reward.cash,
      lifetimeCash: prev.lifetimeCash + reward.cash,
      gems: prev.gems + reward.gems,
    }));
    return reward;
  }, []);

  const handleRunStation = useCallback((stationId: string) => {
    const def = STATIONS.find((s) => s.id === stationId);
    if (!def) return;
    tycoonAudio.playTap();
    bumpCombo();
    const comboMult = getComboMultiplier(tapStreakRef.current + 1);
    setState((prev) => {
      const prog = prev.stations[stationId];
      if (!prog?.unlocked) return prev;
      const gain = getManualTapReward(def, prev) * comboMult;
      pulseEventRef.current?.(stationId, gain, false);
      return {
        ...prev,
        cash: prev.cash + gain,
        lifetimeCash: prev.lifetimeCash + gain,
        totalClicks: prev.totalClicks + 1,
        stations: {
          ...prev.stations,
          [stationId]: {
            ...prog,
            cycleProgress: Math.max(prog.cycleProgress, 0.05),
          },
        },
      };
    });
  }, [bumpCombo]);

  const handleUnlockStation = useCallback((stationId: string) => {
    const def = STATIONS.find((s) => s.id === stationId);
    if (!def) return;
    setState((prev) => {
      const prog = prev.stations[stationId];
      if (!prog || prog.unlocked || prev.cash < def.unlockCost) return prev;
      tycoonAudio.playMilestone();
      return {
        ...prev,
        cash: prev.cash - def.unlockCost,
        stations: {
          ...prev.stations,
          [stationId]: {
            ...prog,
            unlocked: true,
            level: 1,
            cycleProgress: 0,
          },
        },
      };
    });
  }, []);

  const handleUpgradeStation = useCallback((stationId: string) => {
    const def = STATIONS.find((s) => s.id === stationId);
    if (!def) return;
    setState((prev) => {
      const prog = prev.stations[stationId];
      if (!prog || !prog.unlocked) return prev;
      const discount = getStationDiscount(def, prog);
      const plan =
        buyMode === 'max'
          ? calcMaxAffordable(def, prog.level, prev.cash, discount)
          : {
              count: buyMode,
              totalCost: calcUpgradeCost(def, prog.level, buyMode, discount),
            };
      if (plan.count <= 0 || prev.cash < plan.totalCost) return prev;

      const oldMult = getMilestoneMultiplier(prog.level);
      const nextLevel = prog.level + plan.count;
      const newMult = getMilestoneMultiplier(nextLevel);
      if (newMult > oldMult) {
        tycoonAudio.playMilestone();
      } else {
        tycoonAudio.playUpgrade();
      }
      pulseEventRef.current?.(stationId, 0, true);

      return {
        ...prev,
        cash: prev.cash - plan.totalCost,
        stations: {
          ...prev.stations,
          [stationId]: {
            ...prog,
            level: nextLevel,
          },
        },
      };
    });
  }, [buyMode]);

  const handleHireManager = useCallback((stationId: string) => {
    const def = STATIONS.find((s) => s.id === stationId);
    if (!def) return;
    setState((prev) => {
      const prog = prev.stations[stationId];
      if (!prog || !prog.unlocked || prog.hasManager || prev.cash < def.managerCost) return prev;
      tycoonAudio.playMilestone();
      return {
        ...prev,
        cash: prev.cash - def.managerCost,
        stations: {
          ...prev.stations,
          [stationId]: {
            ...prog,
            hasManager: true,
          },
        },
      };
    });
  }, []);

  const handleActivateManagerBoost = useCallback((stationId: string) => {
    setState((prev) => {
      const prog = prev.stations[stationId];
      if (!prog || !prog.hasManager || prog.boostRemaining > 0 || prog.boostCooldown > 0) return prev;
      tycoonAudio.playUpgrade();
      return {
        ...prev,
        stations: {
          ...prev.stations,
          [stationId]: {
            ...prog,
            boostRemaining: 20,
            boostCooldown: 55,
          },
        },
      };
    });
  }, []);

  const handleBuyUpgrade = useCallback((upgradeId: string) => {
    const upg = UPGRADES.find((u) => u.id === upgradeId);
    if (!upg) return;
    setState((prev) => {
      if (prev.purchasedUpgrades.includes(upgradeId)) return prev;
      if (upg.currency === 'gems') {
        if (prev.gems < upg.cost) return prev;
        tycoonAudio.playMilestone();
        return {
          ...prev,
          gems: prev.gems - upg.cost,
          purchasedUpgrades: [...prev.purchasedUpgrades, upgradeId],
        };
      }
      if (prev.cash < upg.cost) return prev;
      tycoonAudio.playUpgrade();
      return {
        ...prev,
        cash: prev.cash - upg.cost,
        purchasedUpgrades: [...prev.purchasedUpgrades, upgradeId],
      };
    });
  }, []);

  const handleClaimQuest = useCallback((questId: string) => {
    const q = QUESTS.find((x) => x.id === questId);
    if (!q) return;
    setState((prev) => {
      if (prev.claimedQuests.includes(questId)) return prev;
      const { current, target } = q.check(prev);
      if (current < target) return prev;
      tycoonAudio.playMilestone();
      return {
        ...prev,
        gems: prev.gems + q.rewardGems,
        claimedQuests: [...prev.claimedQuests, questId],
      };
    });
  }, []);

  const handleActivateGlobalBoost = useCallback(() => {
    tycoonAudio.playMilestone();
    setState((prev) => ({
      ...prev,
      adBoostRemaining: Math.min(600, prev.adBoostRemaining + 120),
    }));
  }, []);

  const handlePrestige = useCallback(() => {
    tycoonAudio.playMilestone();
    setState((prev) => performPrestigeReset(prev, Date.now()));
  }, []);

  const handleResetSave = useCallback(() => {
    const fresh = createInitialSaveState(Date.now());
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {}
    setPhase('playing');
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      tycoonAudio.setMuted(next);
      return next;
    });
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (e.code === 'Escape' && settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phaseRef.current === 'playing') {
          setPhase('paused');
        } else if (phaseRef.current === 'paused') {
          setPhase('playing');
        }
      } else if (e.code === 'KeyM') {
        toggleMute();
      } else if (e.code === 'Space' && phaseRef.current === 'playing') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        handleRunStation('quarry');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleRunStation, handleStart, settingsOpen, toggleMute]);

  const autoIncomePerSec = getTotalAutoIncomePerSec(state);
  const prestigeMult = getPrestigeMultiplier(state.prestigeStars);
  const comboMult = getComboMultiplier(tapStreak);

  return (
    <div className="flex h-full w-full flex-col overflow-hidden bg-[#14171c]">
      {/* TITLE SCREEN */}
      {phase === 'title' && (
        <TitleScreen
          hasSave={initialLoad.current.hasSave}
          savedCash={state.cash}
          savedStars={state.prestigeStars}
          onStart={handleStart}
        />
      )}

      {/* TOP COMPACT TYCOON RESOURCE BAR */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#14171c] px-2.5 py-2 sm:px-4">
        <div className="flex items-center gap-2.5 sm:gap-4 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Coins className="h-5 w-5 shrink-0 text-amber-400" />
            <div>
              <div
                data-testid="cash-readout"
                className="font-mono-num text-sm sm:text-lg font-extrabold leading-none text-white whitespace-nowrap"
              >
                {formatMoney(state.cash)}
              </div>
              <div
                data-testid="income-rate"
                className="mt-0.5 font-mono-num text-[11px] font-semibold leading-none text-emerald-400 whitespace-nowrap"
              >
                +{formatMoney(autoIncomePerSec)}/с
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 border-l border-white/10 pl-2 sm:pl-3 font-mono-num text-[11px] sm:text-xs">
            <span className="flex items-center gap-1 text-emerald-300 whitespace-nowrap">
              <Gem className="h-3.5 w-3.5" /> {state.gems}
            </span>
            <span className="text-stone-500 hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:flex items-center gap-1 text-amber-300 whitespace-nowrap">
              <Star className="h-3.5 w-3.5" /> {state.prestigeStars} (x{prestigeMult.toFixed(2)})
            </span>
            {state.adBoostRemaining > 0 && (
              <>
                <span className="text-stone-500 hidden md:inline" aria-hidden="true">·</span>
                <span className="hidden md:flex items-center gap-1 text-amber-400 font-bold whitespace-nowrap">
                  <Zap className="h-3.5 w-3.5" /> x2 {formatDuration(state.adBoostRemaining)}
                </span>
              </>
            )}
          </div>
        </div>

        {/* Right Controls: Buy Multiplier + Audio + Settings + Pause */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <div className="flex items-center rounded-lg border border-white/10 bg-[#1d222b] p-0.5" role="group" aria-label="Множитель покупки">
            {([1, 10, 'max'] as BuyMode[]).map((m) => (
              <button
                key={String(m)}
                type="button"
                onClick={() => setBuyMode(m)}
                className={`min-h-[34px] rounded-md px-2 sm:px-2.5 py-1 font-mono-num text-xs font-bold whitespace-nowrap ${
                  buyMode === m
                    ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-[#0f1318] shadow'
                    : 'text-stone-300 hover:text-white'
                }`}
              >
                {m === 'max' ? 'MAX' : `x${m}`}
              </button>
            ))}
          </div>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Включить звук' : 'Выключить звук'}
            onClick={(e) => {
              e.currentTarget.blur();
              toggleMute();
            }}
            className="hidden sm:flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1d222b] text-stone-200 hover:border-amber-400/50 hover:text-amber-300"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="settings-btn"
            aria-label="Настройки, графика и экспорт HTML"
            onClick={(e) => {
              e.currentTarget.blur();
              setSettingsOpen(true);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1d222b] text-stone-200 hover:border-amber-400/50 hover:text-amber-300"
          >
            <Settings className="h-4 w-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Пауза и статистика"
            onClick={(e) => {
              e.currentTarget.blur();
              setPhase('paused');
            }}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1d222b] text-stone-200 hover:border-amber-400/50 hover:text-amber-300"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* MAIN SPLIT WORKSPACE */}
      <main className="grid flex-1 min-h-0 grid-rows-[46%_54%] lg:grid-rows-1 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative min-h-0 overflow-hidden bg-[#12151a]">
          <FactoryCanvas
            state={state}
            graphicsQuality={graphicsQuality}
            comboMultiplier={comboMult}
            onTapFloor={handleTapFloor}
            onUnlockFloor={handleUnlockStation}
            onCatchDrone={handleCatchDrone}
            onPulseEventRef={pulseEventRef}
          />
          {comboMult > 1 && (
            <div className="pointer-events-none absolute top-2.5 left-2.5 flex items-center gap-1.5 rounded-lg border border-amber-400/60 bg-[#0f1318]/90 px-2.5 py-1 font-mono-num text-xs font-extrabold text-amber-300 shadow-lg">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span>КОМБО x{comboMult.toFixed(2)}</span>
            </div>
          )}
          <div className="pointer-events-none hidden lg:block absolute bottom-1.5 left-3 text-[11px] font-medium text-stone-300/90 tycoon-stroke">
            Нажимайте на любой цех, чтобы ускорить производство · Ловите золотых дронов в небе!
          </div>
        </div>

        <div className="min-h-0 overflow-hidden">
          <ManagementPanel
            state={state}
            buyMode={buyMode}
            onUpgradeStation={handleUpgradeStation}
            onUnlockStation={handleUnlockStation}
            onRunStation={handleRunStation}
            onHireManager={handleHireManager}
            onActivateManagerBoost={handleActivateManagerBoost}
            onBuyUpgrade={handleBuyUpgrade}
            onClaimQuest={handleClaimQuest}
            onActivateGlobalBoost={handleActivateGlobalBoost}
            onPrestige={handlePrestige}
          />
        </div>
      </main>

      {/* OFFLINE EARNINGS MODAL */}
      <OfflineModal
        open={phase === 'playing' && offlineData.open}
        secondsAway={offlineData.secondsAway}
        earned={offlineData.earned}
        onClaim={(mult) => {
          tycoonAudio.playMilestone();
          setState((prev) => ({
            ...prev,
            cash: prev.cash + offlineData.earned * mult,
            lifetimeCash: prev.lifetimeCash + offlineData.earned * mult,
          }));
          setOfflineData({ open: false, secondsAway: 0, earned: 0 });
        }}
      />

      {/* SETTINGS & HTML EXPORT MODAL */}
      <SettingsModal
        open={settingsOpen}
        graphicsQuality={graphicsQuality}
        muted={muted}
        onChangeGraphics={handleChangeGraphics}
        onToggleMute={toggleMute}
        onClose={() => setSettingsOpen(false)}
      />

      {/* PAUSE & STATS MODAL */}
      <PauseModal
        open={phase === 'paused'}
        cash={state.cash}
        lifetimeCash={state.lifetimeCash}
        prestigeStars={state.prestigeStars}
        totalClicks={state.totalClicks}
        onResume={() => setPhase('playing')}
        onOpenSettings={() => {
          setPhase('playing');
          setSettingsOpen(true);
        }}
        onResetSave={handleResetSave}
        onBackToTitle={() => setPhase('title')}
      />
    </div>
  );
}
