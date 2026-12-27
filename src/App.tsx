/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Cloud,
  CloudOff,
  Coins,
  Flame,
  Gauge,
  Gem,
  Mail,
  Pause,
  Settings,
  Star,
  Trophy,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { auth } from './firebase';
import {
  formatAuthErrorRu,
  loadCloudSave,
  parseCloudPayload,
  saveCloudState,
  signInWithGoogle,
  signOutGoogle,
} from './tycoon/cloudSave';
import {
  DEFAULT_REALISTIC_SETTINGS,
  DRONE_COOLDOWN_MS,
  QUESTS,
  RUBY_CHEATS,
  STATIONS,
  THEME_BACKGROUNDS,
  UPGRADES,
  activateMegaFever,
  addFeverEnergy,
  applyAutoUpgradeTick,
  applyFactorySnapshotToState,
  calcDroneReward,
  calcMaxAffordable,
  calcOfflineEarnings,
  calcUpgradeCost,
  createInitialSaveState,
  formatCompactNumber,
  formatMoney,
  formatMultiplier,
  formatRubies,
  getMilestoneMultiplier,
  getPowerBoostMultiplier,
  getPowerSaveMultiplier,
  getPresetRealisticSettings,
  getPrestigeMultiplier,
  getStationDiscount,
  getTaxStatus,
  getTotalAutoIncomePerSec,
  openLuckyCrate,
  payFactoryTax,
  performPrestigeReset,
  performTaxForeclosureReset,
  rollFactoryLiveEvent,
  roundRubies,
  stepTycoonSimulation,
  upgradeAllAffordableStations,
  type ActiveFactoryEvent,
  type BuyMode,
  type CrateOutcome,
  type FpsLimit,
  type GraphicsQuality,
  type RealisticSettings,
  type ThemeBackgroundId,
  type TycoonSaveState,
} from './tycoon/economy';
import {
  buyPowerPlant,
  createInitialPowerState,
  getFactoryPowerDemandKw,
  getPowerEfficiency,
  getTotalPowerCapacityKw,
  getTotalPowerUpkeepPerSec,
  sanitizePowerState,
  type PowerState,
} from './tycoon/power';
import {
  subscribeFriendships,
  subscribeIncomingMail,
  syncPublicPlayerProfile,
  updateTradeOfferStatus,
  type FriendshipDoc,
  type MailMessage,
} from './tycoon/socialService';
import { tycoonAudio } from './tycoon/audio';
import {
  MARKET_TICK_MS,
  buyResourceShares,
  claimExpeditionReward,
  createInitialActivitiesState,
  openShiftVault,
  sanitizeActivitiesState,
  sellResourceShares,
  startExpedition,
  tickMarketPrices,
  type ActivitiesState,
  type ResourceId,
} from './tycoon/activities';
import { AnimatedBackground } from './components/AnimatedBackground';
import { ChristmasDecorations } from './components/ChristmasDecorations';
import { EnergyShopScene } from './components/EnergyShopScene';
import { FactoryCanvas, type FloatingTextEvent } from './components/FactoryCanvas';
import { ManagementPanel } from './components/ManagementPanel';
import { TitleScreen } from './components/TitleScreen';
import { TutorialRobot4D } from './components/TutorialRobot4D';
import { OfflineModal, PauseModal } from './components/GameModals';
import { SettingsModal } from './components/SettingsModal';
import { SocialHubModal, type SocialTab } from './components/SocialHubModal';

type GamePhase = 'title' | 'playing' | 'paused';

const STORAGE_KEY = 'mega_factory_tycoon_v1';
const GFX_STORAGE_KEY = 'mega_factory_gfx_v5';
const REALISTIC_STORAGE_KEY = 'mega_factory_realistic_v5';
const FPS_LIMIT_KEY = 'mega_factory_fps_limit_v5';
const SHOW_FPS_KEY = 'mega_factory_show_fps_v5';
const THEME_STORAGE_KEY = 'mega_factory_theme_v5';
const ACTIVITIES_STORAGE_KEY = 'mega_factory_activities_v5';
const POWER_STORAGE_KEY = 'mega_factory_power_v5';
const TUTORIAL_DONE_KEY = 'mega_factory_tutorial_v5_done';

function loadPowerState(): PowerState {
  try {
    const raw = localStorage.getItem(POWER_STORAGE_KEY);
    if (!raw) return createInitialPowerState(Date.now());
    return sanitizePowerState(JSON.parse(raw), Date.now());
  } catch {
    return createInitialPowerState(Date.now());
  }
}

function loadTutorialDone(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_DONE_KEY) === '1';
  } catch {
    return false;
  }
}

function loadActivitiesState(): ActivitiesState {
  try {
    const raw = localStorage.getItem(ACTIVITIES_STORAGE_KEY);
    if (!raw) return createInitialActivitiesState(Date.now());
    return sanitizeActivitiesState(JSON.parse(raw), Date.now());
  } catch {
    return createInitialActivitiesState(Date.now());
  }
}

function loadSavedState(): { state: TycoonSaveState; hasSave: boolean } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: createInitialSaveState(), hasSave: false };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const merged = parseCloudPayload(parsed);
    const hasProgress =
      merged.lifetimeCash > 0 ||
      merged.prestigeStars > 0 ||
      (merged.stations.quarry?.level ?? 1) > 1;
    return { state: merged, hasSave: hasProgress };
  } catch {
    return { state: createInitialSaveState(), hasSave: false };
  }
}

function loadGraphicsQuality(): GraphicsQuality {
  try {
    const val = localStorage.getItem(GFX_STORAGE_KEY);
    if (val === 'low' || val === 'medium' || val === 'ultra' || val === 'realistic') return val;
  } catch {}
  return 'realistic';
}

function loadRealisticSettings(): RealisticSettings {
  try {
    const raw = localStorage.getItem(REALISTIC_STORAGE_KEY);
    if (!raw) return DEFAULT_REALISTIC_SETTINGS;
    const p = JSON.parse(raw) as Partial<RealisticSettings>;
    return {
      graphics: p.graphics ?? true,
      particles: p.particles ?? true,
      shadows: p.shadows ?? true,
      effects: p.effects ?? true,
      shimmer: p.shimmer ?? true,
    };
  } catch {
    return DEFAULT_REALISTIC_SETTINGS;
  }
}

function loadFpsLimit(): FpsLimit {
  try {
    const val = Number(localStorage.getItem(FPS_LIMIT_KEY));
    if (val === 60 || val === 120 || val === 240) return val;
  } catch {}
  return 60;
}

function loadShowFps(): boolean {
  try {
    return localStorage.getItem(SHOW_FPS_KEY) === '1';
  } catch {}
  return false;
}

function loadThemeBackground(): ThemeBackgroundId {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (THEME_BACKGROUNDS.some((t) => t.id === val)) return val as ThemeBackgroundId;
  } catch {}
  return 'christmas';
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
  const [realistic, setRealistic] = useState<RealisticSettings>(loadRealisticSettings);
  const [fpsLimit, setFpsLimit] = useState<FpsLimit>(loadFpsLimit);
  const [showFps, setShowFps] = useState<boolean>(loadShowFps);
  const [currentFps, setCurrentFps] = useState<number>(60);
  const [themeBg, setThemeBg] = useState<ThemeBackgroundId>(loadThemeBackground);
  const [activeEvent, setActiveEvent] = useState<ActiveFactoryEvent | null>(null);
  const [eventRewardBanner, setEventRewardBanner] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [socialModal, setSocialModal] = useState<{ open: boolean; tab: SocialTab }>({
    open: false,
    tab: 'leaderboard',
  });
  const [lastCrateDrop, setLastCrateDrop] = useState<Pick<CrateOutcome, 'kind' | 'label' | 'detail'> | null>(null);
  const [activities, setActivities] = useState<ActivitiesState>(loadActivitiesState);
  const [power, setPower] = useState<PowerState>(loadPowerState);
  const [shopOpen, setShopOpen] = useState(false);
  const [tutorialDone, setTutorialDone] = useState<boolean>(loadTutorialDone);
  const [lastVaultSummary, setLastVaultSummary] = useState<string | null>(null);
  const lastDroneCatchRef = useRef(0);

  // Firebase Auth, Cloud Sync & Social State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudBusy, setCloudBusy] = useState(false);
  const [cloudNote, setCloudNote] = useState<string | null>(null);
  const [mail, setMail] = useState<MailMessage[]>([]);
  const [friendships, setFriendships] = useState<FriendshipDoc[]>([]);
  const cloudDirtyRef = useRef(false);
  const lastCloudSyncRef = useRef(0);
  const settlingTradesRef = useRef<Set<string>>(new Set());

  const [offlineData, setOfflineData] = useState<{ open: boolean; secondsAway: number; earned: number }>(() => {
    const initPower = loadPowerState();
    const boost = getPowerBoostMultiplier(initialLoad.current.state);
    const cap = getTotalPowerCapacityKw(initPower, boost);
    const dem = getFactoryPowerDemandKw(initialLoad.current.state.stations);
    const eff = getPowerEfficiency(cap, dem).ratio;
    const off = calcOfflineEarnings(initialLoad.current.state, Date.now(), eff);
    return { open: off.earned > 0, secondsAway: off.secondsAway, earned: off.earned };
  });

  const floatingEventsRef = useRef<FloatingTextEvent[]>([]);
  const floatingIdRef = useRef(1);
  const stateRef = useRef(state);
  stateRef.current = state;
  const activitiesRef = useRef(activities);
  activitiesRef.current = activities;
  const powerRef = useRef(power);
  powerRef.current = power;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  const pushFloat = useCallback((floorIndex: number, text: string, color: string) => {
    floatingEventsRef.current.push({
      id: floatingIdRef.current++,
      floorIndex,
      text,
      color,
    });
  }, []);

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Listen for Firebase Auth readiness, sync save & public leaderboard profile
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        // Immediately register signed-in player in the leaderboard BEFORE/ALONGSIDE cloud save!
        void syncPublicPlayerProfile(nextUser, stateRef.current, true).catch(() => {});
        try {
          const remote = await loadCloudSave(nextUser.uid);
          if (remote) {
            const local = stateRef.current;
            const remoteScore = remote.prestigeStars * 1e9 + remote.lifetimeCash;
            const localScore = local.prestigeStars * 1e9 + local.lifetimeCash;
            if (remoteScore > localScore) {
              setState(remote);
              void syncPublicPlayerProfile(nextUser, remote, true).catch(() => {});
              setCloudNote('Прогресс загружен из облака ✓');
            } else {
              await saveCloudState(nextUser.uid, local);
              void syncPublicPlayerProfile(nextUser, local, true).catch(() => {});
              setCloudNote('Облако синхронизировано ✓');
            }
          } else {
            await saveCloudState(nextUser.uid, stateRef.current);
            void syncPublicPlayerProfile(nextUser, stateRef.current, true).catch(() => {});
            setCloudNote('Создано облачное сохранение ✓');
          }
          lastCloudSyncRef.current = Date.now();
          cloudDirtyRef.current = false;
        } catch {
          setCloudNote('Вход выполнен, игрок добавлен в рейтинг. Облако временно недоступно.');
        }
      } else {
        setMail([]);
        setFriendships([]);
      }
    });
    return unsub;
  }, []);

  // Real-time Mail & Friendships Listeners
  useEffect(() => {
    if (!authReady || !user) return;
    const unsubMail = subscribeIncomingMail(user.uid, setMail);
    const unsubFriends = subscribeFriendships(user.uid, setFriendships);
    return () => {
      unsubMail();
      unsubFriends();
    };
  }, [authReady, user]);

  // Auto-settle accepted Ruby factory sales/swaps when I am the seller
  useEffect(() => {
    if (!user) return;
    for (const pair of friendships) {
      const offer = pair.tradeOffer;
      if (
        offer.status === 'accepted' &&
        offer.sellerUid === user.uid &&
        !settlingTradesRef.current.has(pair.pairId)
      ) {
        settlingTradesRef.current.add(pair.pairId);
        const settle = async () => {
          try {
            let nextState: TycoonSaveState;
            if (offer.offerType === 'swap' && offer.buyerSnapshot) {
              nextState = applyFactorySnapshotToState(stateRef.current, offer.buyerSnapshot, offer.rubyPrice);
            } else {
              const fresh = createInitialSaveState(Date.now());
              nextState = {
                ...fresh,
                gems: stateRef.current.gems,
                rubies: roundRubies(stateRef.current.rubies + offer.rubyPrice),
                playTimeSeconds: stateRef.current.playTimeSeconds,
                rubyUpgrades: stateRef.current.rubyUpgrades,
                autoUpgradeEnabled: stateRef.current.autoUpgradeEnabled,
                claimedQuests: stateRef.current.claimedQuests,
                cratesOpened: stateRef.current.cratesOpened,
              };
            }
            setState(nextState);
            await saveCloudState(user.uid, nextState);
            await syncPublicPlayerProfile(user, nextState, true);
            await updateTradeOfferStatus(pair, 'completed');
            setCloudNote(`Сделка закрыта: получено +${offer.rubyPrice} ♦ Рубинов ✓`);
          } finally {
            settlingTradesRef.current.delete(pair.pairId);
          }
        };
        void settle();
      }
    }
  }, [friendships, user]);

  const handleChangeGraphics = useCallback((q: GraphicsQuality) => {
    setGraphicsQuality(q);
    const preset = getPresetRealisticSettings(q);
    setRealistic(preset);
    try {
      localStorage.setItem(GFX_STORAGE_KEY, q);
      localStorage.setItem(REALISTIC_STORAGE_KEY, JSON.stringify(preset));
    } catch {}
  }, []);

  const handleChangeRealistic = useCallback((next: RealisticSettings) => {
    setRealistic(next);
    try {
      localStorage.setItem(REALISTIC_STORAGE_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const handleChangeFpsLimit = useCallback((fps: FpsLimit) => {
    setFpsLimit(fps);
    try {
      localStorage.setItem(FPS_LIMIT_KEY, String(fps));
    } catch {}
  }, []);

  const handleToggleShowFps = useCallback(() => {
    setShowFps((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SHOW_FPS_KEY, next ? '1' : '0');
      } catch {}
      return next;
    });
  }, []);

  const handleChangeThemeBg = useCallback((t: ThemeBackgroundId) => {
    setThemeBg(t);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, t);
    } catch {}
  }, []);

  const saveNow = useCallback(() => {
    try {
      const payload: TycoonSaveState = { ...stateRef.current, lastSavedAt: Date.now() };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(ACTIVITIES_STORAGE_KEY, JSON.stringify(activities));
    } catch {}
  }, [activities]);

  useEffect(() => {
    try {
      localStorage.setItem(POWER_STORAGE_KEY, JSON.stringify(power));
    } catch {}
  }, [power]);

  // Resource Market price ticks every 12 seconds while playing
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (phaseRef.current !== 'playing') return;
      setActivities((prev) => tickMarketPrices(prev, Date.now()));
    }, MARKET_TICK_MS);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const saveTimer = window.setInterval(() => {
      saveNow();
      if (authReady && user && (cloudDirtyRef.current || Date.now() - lastCloudSyncRef.current >= 25000)) {
        lastCloudSyncRef.current = Date.now();
        cloudDirtyRef.current = false;
        void saveCloudState(user.uid, stateRef.current).catch(() => {});
        void syncPublicPlayerProfile(user, stateRef.current, true).catch(() => {});
      }
    }, 2000);
    const onHide = () => saveNow();
    window.addEventListener('beforeunload', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.clearInterval(saveTimer);
      window.removeEventListener('beforeunload', onHide);
      document.removeEventListener('visibilitychange', onHide);
      saveNow();
    };
  }, [authReady, saveNow, user]);

  // 10Hz Economy Auto-Production Loop + 5s balanced Auto-Upgrader
  useEffect(() => {
    let last = performance.now();
    let autoUpgraderAccum = 0;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      if (phaseRef.current !== 'playing') return;

      autoUpgraderAccum += dt;
      const runAutoUpg = autoUpgraderAccum >= 5.0;
      if (runAutoUpg) autoUpgraderAccum = 0;

      setState((prev) => {
        const curPower = powerRef.current;
        const capKw = getTotalPowerCapacityKw(curPower, getPowerBoostMultiplier(prev));
        const demKw = getFactoryPowerDemandKw(prev.stations);
        const eff = getPowerEfficiency(capKw, demKw).ratio;
        const upkeep = getTotalPowerUpkeepPerSec(curPower, getPowerSaveMultiplier(prev));

        const res = stepTycoonSimulation(prev, dt, eff, upkeep);
        let next = res.next;

        // Online-only 30-day Tax Foreclosure check! Never runs offline.
        const taxStatus = getTaxStatus(next);
        if (taxStatus.foreclosed) {
          tycoonAudio.playMilestone();
          setEventRewardBanner('⚠️ Налог не оплачен 30 дней в сети — завод конфискован и обнулён!');
          return performTaxForeclosureReset(next, Date.now());
        }

        if (runAutoUpg && eff > 0) {
          const upgRes = applyAutoUpgradeTick(next);
          if (upgRes.upgradedStationId) {
            const def = STATIONS.find((s) => s.id === upgRes.upgradedStationId);
            if (def) pushFloat(def.floorIndex, 'АВТО +1', '#fde047');
            next = upgRes.next;
          }
        }
        if (res.earned > 0) cloudDirtyRef.current = true;
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, [pushFloat]);

  // Christmas Live Events Loop (ZERO free rubies!)
  useEffect(() => {
    if (phase !== 'playing') return;
    const firstTimeout = window.setTimeout(() => {
      setActiveEvent((cur) => cur ?? rollFactoryLiveEvent(Date.now()));
    }, 6000);
    const interval = window.setInterval(() => {
      const now = Date.now();
      setActiveEvent((cur) => {
        if (cur && now < cur.expiresAt) return cur;
        return rollFactoryLiveEvent(now);
      });
    }, 34_000);
    const expirySweep = window.setInterval(() => {
      const now = Date.now();
      setActiveEvent((cur) => (cur && now >= cur.expiresAt ? null : cur));
    }, 1000);
    return () => {
      window.clearTimeout(firstTimeout);
      window.clearInterval(interval);
      window.clearInterval(expirySweep);
    };
  }, [phase]);

  const handleTapLiveEvent = useCallback(() => {
    setActiveEvent((cur) => {
      if (!cur) return null;
      const nextDone = cur.clicksDone + 1;
      if (nextDone < cur.clicksRequired) {
        tycoonAudio.playUpgrade();
        return { ...cur, clicksDone: nextDone };
      }

      tycoonAudio.playMilestone();
      cloudDirtyRef.current = true;
      const curState = stateRef.current;
      const autoPerSec = getTotalAutoIncomePerSec(curState);
      const hasMagnet = curState.rubyUpgrades.includes('cheat_ruby_magnet');
      const mult = hasMagnet ? 1.5 : 1;
      let summary = '';

      if (cur.kind === 'xmas_gifts') {
        const raw = Math.max(0.35, autoPerSec * 24 * mult);
        const cashGain = raw < 10 ? Number(raw.toFixed(2)) : Math.floor(raw);
        const gemGain = hasMagnet ? 4 : 3;
        setState((prev) => ({
          ...prev,
          cash: prev.cash + cashGain,
          lifetimeCash: prev.lifetimeCash + cashGain,
          gems: prev.gems + gemGain,
          totalClicks: prev.totalClicks + cur.clicksRequired,
        }));
        summary = `🎁 Подарки открыты: +${formatMoney(cashGain)} и +${gemGain} 💎!`;
      } else if (cur.kind === 'santa_sleigh') {
        setState((prev) => {
          const charged = addFeverEnergy(prev, 40);
          return {
            ...charged,
            gems: prev.gems + (hasMagnet ? 6 : 4),
            adBoostRemaining: Math.min(600, prev.adBoostRemaining + 25),
            totalClicks: prev.totalClicks + cur.clicksRequired,
          };
        });
        summary = '🛷 Сани Деда Мороза: +к Лихорадке, кристаллы 💎 и Турбо x2!';
      } else if (cur.kind === 'snow_globe') {
        const gemGain = hasMagnet ? 7 : 5;
        setState((prev) => {
          const charged = addFeverEnergy(prev, 35);
          return {
            ...charged,
            gems: prev.gems + gemGain,
            totalClicks: prev.totalClicks + cur.clicksRequired,
          };
        });
        summary = `❄️ Снежный шар: +${gemGain} 💎 и +35% к Лихорадке!`;
      } else {
        const raw = Math.max(0.55, autoPerSec * 34 * mult);
        const cashGain = raw < 10 ? Number(raw.toFixed(2)) : Math.floor(raw);
        const gemGain = hasMagnet ? 4 : 3;
        setState((prev) => ({
          ...prev,
          cash: prev.cash + cashGain,
          lifetimeCash: prev.lifetimeCash + cashGain,
          gems: prev.gems + gemGain,
          totalClicks: prev.totalClicks + 1,
        }));
        summary = `✨ Новогодняя жила: +${formatMoney(cashGain)} и +${gemGain} 💎!`;
      }

      setEventRewardBanner(summary);
      window.setTimeout(() => {
        setEventRewardBanner((p) => (p === summary ? null : p));
      }, 3600);
      return null;
    });
  }, []);

  const handleStart = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    setPhase('playing');
  }, []);

  const handleCatchDrone = useCallback((): boolean => {
    const now = Date.now();
    if (now - lastDroneCatchRef.current < DRONE_COOLDOWN_MS) {
      return false;
    }
    lastDroneCatchRef.current = now;
    const reward = calcDroneReward(stateRef.current);
    tycoonAudio.playMilestone();
    cloudDirtyRef.current = true;
    pushFloat(-1, `+${formatMoney(reward.cash)} · +${reward.gems}💎`, '#fde047');
    setState((prev) => {
      const charged = addFeverEnergy(prev, 20);
      return {
        ...charged,
        cash: prev.cash + reward.cash,
        lifetimeCash: prev.lifetimeCash + reward.cash,
        gems: prev.gems + reward.gems,
        totalClicks: prev.totalClicks + 1,
      };
    });
    return true;
  }, [pushFloat]);

  const handleBuyResource = useCallback((resourceId: ResourceId, qty: number) => {
    const curState = stateRef.current;
    const curAct = activitiesRef.current;
    const incomePerSec = getTotalAutoIncomePerSec(curState);
    const res = buyResourceShares(curAct, resourceId, qty, curState.cash, incomePerSec);
    if (res.bought <= 0) return;
    const spend = curState.cash - res.nextCash;
    tycoonAudio.playUpgrade();
    cloudDirtyRef.current = true;
    activitiesRef.current = res.nextAct;
    stateRef.current = { ...curState, cash: Math.max(0, curState.cash - spend) };
    setActivities(res.nextAct);
    setState((prev) => ({ ...prev, cash: Math.max(0, prev.cash - spend) }));
  }, []);

  const handleSellResource = useCallback((resourceId: ResourceId, qty: number) => {
    const curState = stateRef.current;
    const curAct = activitiesRef.current;
    const incomePerSec = getTotalAutoIncomePerSec(curState);
    const res = sellResourceShares(curAct, resourceId, qty, curState.cash, incomePerSec);
    if (res.sold <= 0) return;
    tycoonAudio.playMilestone();
    cloudDirtyRef.current = true;
    activitiesRef.current = res.nextAct;
    stateRef.current = {
      ...curState,
      cash: curState.cash + res.earned,
      lifetimeCash: curState.lifetimeCash + res.earned,
    };
    setActivities(res.nextAct);
    setState((prev) => ({
      ...prev,
      cash: prev.cash + res.earned,
      lifetimeCash: prev.lifetimeCash + res.earned,
    }));
  }, []);

  const handleStartExpedition = useCallback((expeditionId: string) => {
    const next = startExpedition(activitiesRef.current, expeditionId, Date.now());
    if (next === activitiesRef.current) return;
    tycoonAudio.playUpgrade();
    activitiesRef.current = next;
    setActivities(next);
  }, []);

  const handleClaimExpedition = useCallback((expeditionId: string) => {
    const incomePerSec = getTotalAutoIncomePerSec(stateRef.current);
    const res = claimExpeditionReward(activitiesRef.current, expeditionId, incomePerSec, Date.now());
    if (!res) return;
    tycoonAudio.playMilestone();
    cloudDirtyRef.current = true;
    activitiesRef.current = res.nextAct;
    setActivities(res.nextAct);
    setState((cur) => {
      const charged = res.bonusFeverCharge > 0 ? addFeverEnergy(cur, res.bonusFeverCharge) : cur;
      return {
        ...charged,
        cash: cur.cash + res.rewardCash,
        lifetimeCash: cur.lifetimeCash + res.rewardCash,
        gems: cur.gems + res.rewardGems,
        adBoostRemaining: Math.min(600, cur.adBoostRemaining + res.bonusTurboSec),
      };
    });
    const summary = `Экспедиция завершена: +${formatMoney(res.rewardCash)} и +${res.rewardGems} 💎!`;
    setEventRewardBanner(summary);
    window.setTimeout(() => {
      setEventRewardBanner((p) => (p === summary ? null : p));
    }, 3600);
  }, []);

  const handleOpenVault = useCallback(() => {
    const incomePerSec = getTotalAutoIncomePerSec(stateRef.current);
    const outcome = openShiftVault(activitiesRef.current, incomePerSec, Date.now());
    if (!outcome) return;
    tycoonAudio.playMilestone();
    cloudDirtyRef.current = true;
    activitiesRef.current = outcome.nextAct;
    setActivities(outcome.nextAct);
    setState((cur) => {
      const charged = outcome.feverCharge > 0 ? addFeverEnergy(cur, outcome.feverCharge) : cur;
      return {
        ...charged,
        cash: cur.cash + outcome.cash,
        lifetimeCash: cur.lifetimeCash + outcome.cash,
        gems: cur.gems + outcome.gems,
        adBoostRemaining: Math.min(600, cur.adBoostRemaining + outcome.turboSec),
      };
    });
    const parts: string[] = [];
    if (outcome.cash > 0) parts.push(`+${formatMoney(outcome.cash)}`);
    if (outcome.gems > 0) parts.push(`+${outcome.gems} 💎`);
    if (outcome.turboSec > 0) parts.push(`+${outcome.turboSec}с x2`);
    if (outcome.feverCharge > 0) parts.push(`+${outcome.feverCharge}% жар`);
    setLastVaultSummary(`${outcome.label}: ${parts.join(' · ')}`);
  }, []);

  const handleActivateFever = useCallback(() => {
    if (stateRef.current.feverEnergy < 100 || stateRef.current.feverRemaining > 0) return;
    tycoonAudio.playMilestone();
    cloudDirtyRef.current = true;
    setState((prev) => activateMegaFever(prev));
  }, []);

  const handleOpenCrate = useCallback(() => {
    const outcome = openLuckyCrate(stateRef.current, Date.now());
    if (!outcome) return;
    tycoonAudio.playMilestone();
    cloudDirtyRef.current = true;
    setState(outcome.next);
    setLastCrateDrop({ kind: outcome.kind, label: outcome.label, detail: outcome.detail });
  }, []);

  const handlePayTax = useCallback(() => {
    cloudDirtyRef.current = true;
    setState((prev) => {
      const res = payFactoryTax(prev);
      if (res.paidAmount <= 0) return prev;
      tycoonAudio.playMilestone();
      const summary = res.fullyPaid
        ? `Налог оплачен (${formatMoney(res.paidAmount)}) · Бонус +10% «Чистый бизнес»!`
        : `Внесена часть налога: ${formatMoney(res.paidAmount)}`;
      setEventRewardBanner(summary);
      window.setTimeout(() => {
        setEventRewardBanner((p) => (p === summary ? null : p));
      }, 3400);
      return res.next;
    });
  }, []);

  const handleUnlockStation = useCallback(
    (stationId: string) => {
      const def = STATIONS.find((s) => s.id === stationId);
      if (!def) return;
      cloudDirtyRef.current = true;
      setState((prev) => {
        const prog = prev.stations[stationId];
        if (!prog || prog.unlocked || prev.cash < def.unlockCost) return prev;
        tycoonAudio.playMilestone();
        pushFloat(def.floorIndex, 'ОТКРЫТО!', '#4ade80');
        const charged = addFeverEnergy(prev, 8);
        return {
          ...charged,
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
    },
    [pushFloat],
  );

  const handleUpgradeStation = useCallback(
    (stationId: string) => {
      const def = STATIONS.find((s) => s.id === stationId);
      if (!def) return;
      cloudDirtyRef.current = true;
      setState((prev) => {
        const prog = prev.stations[stationId];
        if (!prog || !prog.unlocked) return prev;
        const discount = getStationDiscount(def, prog, prev);
        const plan =
          buyMode === 'max'
            ? calcMaxAffordable(def, prog.level, prev.cash, discount)
            : {
                count: buyMode,
                totalCost: calcUpgradeCost(def, prog.level, buyMode, discount),
              };
        if (plan.count <= 0 || prev.cash + 1e-9 < plan.totalCost) return prev;

        const oldMult = getMilestoneMultiplier(prog.level);
        const nextLevel = prog.level + plan.count;
        const newMult = getMilestoneMultiplier(nextLevel);
        if (newMult > oldMult) {
          tycoonAudio.playMilestone();
          pushFloat(def.floorIndex, `ВЕХА x2! УР.${nextLevel}`, '#fde047');
        } else {
          tycoonAudio.playUpgrade();
          pushFloat(def.floorIndex, `+${plan.count} УР.`, '#7dd3fc');
        }
        const charged = addFeverEnergy(prev, 6);

        return {
          ...charged,
          cash: Math.max(0, prev.cash - plan.totalCost),
          stations: {
            ...prev.stations,
            [stationId]: {
              ...prog,
              level: nextLevel,
            },
          },
        };
      });
    },
    [buyMode, pushFloat],
  );

  const handleUpgradeAllStations = useCallback(() => {
    cloudDirtyRef.current = true;
    setState((prev) => {
      const res = upgradeAllAffordableStations(prev);
      if (res.totalLevelsAdded <= 0) return prev;
      tycoonAudio.playMilestone();
      const summary = `Прокачано ${res.stationsUpgraded} цехов (+${res.totalLevelsAdded} ур.)!`;
      setEventRewardBanner(summary);
      window.setTimeout(() => {
        setEventRewardBanner((p) => (p === summary ? null : p));
      }, 3000);
      return addFeverEnergy(res.next, 12);
    });
  }, []);

  const handleBuyPowerPlant = useCallback((plantId: string) => {
    const curState = stateRef.current;
    const curPower = powerRef.current;
    const res = buyPowerPlant(curPower, plantId, curState.cash);
    if (!res.bought) return;
    tycoonAudio.playMilestone();
    cloudDirtyRef.current = true;
    powerRef.current = res.nextPower;
    stateRef.current = { ...curState, cash: res.nextCash };
    setPower(res.nextPower);
    setState((prev) => ({ ...prev, cash: Math.min(prev.cash, res.nextCash) }));
  }, []);

  const handleFinishTutorial = useCallback(() => {
    setTutorialDone(true);
    try {
      localStorage.setItem(TUTORIAL_DONE_KEY, '1');
    } catch {}
  }, []);

  const handleHireManager = useCallback((stationId: string) => {
    const def = STATIONS.find((s) => s.id === stationId);
    if (!def) return;
    cloudDirtyRef.current = true;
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
    cloudDirtyRef.current = true;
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
    cloudDirtyRef.current = true;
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

  const handleBuyRubyCheat = useCallback((cheatId: string) => {
    const rc = RUBY_CHEATS.find((x) => x.id === cheatId);
    if (!rc) return;
    cloudDirtyRef.current = true;
    setState((prev) => {
      if (prev.rubyUpgrades.includes(cheatId) || prev.rubies < rc.rubyCost) return prev;
      tycoonAudio.playMilestone();
      return {
        ...prev,
        rubies: roundRubies(prev.rubies - rc.rubyCost),
        rubyUpgrades: [...prev.rubyUpgrades, cheatId],
      };
    });
  }, []);

  const handleToggleAutoUpgrader = useCallback(() => {
    setState((prev) => ({
      ...prev,
      autoUpgradeEnabled: !prev.autoUpgradeEnabled,
    }));
  }, []);

  const handleClaimQuest = useCallback((questId: string) => {
    const q = QUESTS.find((x) => x.id === questId);
    if (!q) return;
    cloudDirtyRef.current = true;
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
    cloudDirtyRef.current = true;
    setState((prev) => ({
      ...prev,
      adBoostRemaining: Math.min(600, prev.adBoostRemaining + 120),
    }));
  }, []);

  const handlePrestige = useCallback(() => {
    tycoonAudio.playMilestone();
    cloudDirtyRef.current = true;
    setState((prev) => performPrestigeReset(prev, Date.now()));
  }, []);

  const handleResetSave = useCallback(() => {
    const fresh = createInitialSaveState(Date.now());
    setState(fresh);
    cloudDirtyRef.current = true;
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

  const handleSignInGoogle = useCallback(async () => {
    setCloudBusy(true);
    setCloudNote(null);
    try {
      await signInWithGoogle();
      setCloudNote('Успешный вход через Google ✓');
    } catch (err) {
      setCloudNote(formatAuthErrorRu(err));
    } finally {
      setCloudBusy(false);
    }
  }, []);

  const handleSignOutGoogle = useCallback(async () => {
    setCloudBusy(true);
    try {
      if (user) {
        await syncPublicPlayerProfile(user, stateRef.current, false).catch(() => {});
      }
      await signOutGoogle();
      setCloudNote('Вы вышли из аккаунта');
    } finally {
      setCloudBusy(false);
    }
  }, [user]);

  const handlePushCloud = useCallback(async () => {
    if (!user) return;
    setCloudBusy(true);
    try {
      await saveCloudState(user.uid, stateRef.current);
      await syncPublicPlayerProfile(user, stateRef.current, true);
      lastCloudSyncRef.current = Date.now();
      cloudDirtyRef.current = false;
      setCloudNote('Сохранено в облако ✓');
    } catch {
      setCloudNote('Ошибка сохранения в облако — прогресс сохранён локально.');
    } finally {
      setCloudBusy(false);
    }
  }, [user]);

  const handlePullCloud = useCallback(async () => {
    if (!user) return;
    setCloudBusy(true);
    try {
      const remote = await loadCloudSave(user.uid);
      if (remote) {
        setState(remote);
        setCloudNote('Загружено из облака ✓');
      } else {
        setCloudNote('В облаке ещё нет сохранения');
      }
    } catch {
      setCloudNote('Ошибка загрузки из облака.');
    } finally {
      setCloudBusy(false);
    }
  }, [user]);

  const handleDownloadBackup = useCallback(() => {
    const payload = JSON.stringify({ ...stateRef.current, lastSavedAt: Date.now() }, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mega-factory-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleAcceptTradeAsBuyer = useCallback(
    async (pair: FriendshipDoc) => {
      const offer = pair.tradeOffer;
      if (!offer.sellerSnapshot) return;
      const updated = applyFactorySnapshotToState(stateRef.current, offer.sellerSnapshot, -offer.rubyPrice);
      setState(updated);
      cloudDirtyRef.current = true;
      if (user) {
        await saveCloudState(user.uid, updated);
        await syncPublicPlayerProfile(user, updated, true);
      }
    },
    [user],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (phaseRef.current === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (e.code === 'Escape') {
        if (shopOpen) {
          setShopOpen(false);
          return;
        }
        if (socialModal.open) {
          setSocialModal((p) => ({ ...p, open: false }));
          return;
        }
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
      }
      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (phaseRef.current === 'playing') {
          setPhase('paused');
        } else if (phaseRef.current === 'paused') {
          setPhase('playing');
        }
      } else if (e.code === 'KeyM') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleStart, settingsOpen, shopOpen, socialModal.open, toggleMute]);

  const powerBoostMult = getPowerBoostMultiplier(state);
  const powerSaveMult = getPowerSaveMultiplier(state);
  const powerCapacityKw = getTotalPowerCapacityKw(power, powerBoostMult);
  const powerDemandKw = getFactoryPowerDemandKw(state.stations);
  const powerUpkeepPerSec = getTotalPowerUpkeepPerSec(power, powerSaveMult);
  const powerEff = getPowerEfficiency(powerCapacityKw, powerDemandKw);
  const powerInfo = {
    capacityKw: powerCapacityKw,
    demandKw: powerDemandKw,
    upkeepPerSec: powerUpkeepPerSec,
    hasPower: powerEff.hasPower,
    efficiencyPct: Math.round(powerEff.ratio * 100),
  };

  const autoIncomePerSec = getTotalAutoIncomePerSec(state) * powerEff.ratio;
  const prestigeMult = getPrestigeMultiplier(state.prestigeStars);
  const taxInfo = getTaxStatus(state);
  const feverReady = state.feverEnergy >= 100 && state.feverRemaining <= 0;
  const feverActive = state.feverRemaining > 0;
  const unreadMailCount = mail.filter((m) => m.status === 'unread').length;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden">
      <AnimatedBackground themeBg={themeBg} fpsLimit={fpsLimit} />
      <ChristmasDecorations showSnow={realistic.particles} showEffects={realistic.effects} />

      <div className="relative z-10 flex h-full w-full flex-col overflow-hidden">
        {phase === 'title' && (
          <TitleScreen
            hasSave={initialLoad.current.hasSave}
            savedCash={state.cash}
            savedStars={state.prestigeStars}
            onStart={handleStart}
          />
        )}

        {/* TOP FESTIVE RESOURCE BAR */}
        <header className="workspace-bar-iridescent flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-amber-300/30 px-2.5 pt-3 pb-1.5 sm:flex-nowrap sm:gap-2 sm:px-4 sm:pt-3.5 sm:pb-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 overflow-hidden">
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <Coins className="h-5 w-5 shrink-0 text-amber-300" />
              <div>
                <div
                  data-testid="cash-readout"
                  className="font-mono-num text-sm sm:text-lg font-extrabold leading-none text-white whitespace-nowrap"
                >
                  {formatMoney(state.cash)}
                </div>
                <div
                  data-testid="income-rate"
                  className="mt-0.5 font-mono-num text-[11px] font-semibold leading-none text-emerald-300 whitespace-nowrap"
                >
                  +{formatMoney(autoIncomePerSec)}/с
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 border-l border-amber-300/25 pl-2 sm:pl-3 font-mono-num text-[11px] sm:text-xs min-w-0 overflow-hidden">
              <span className="flex items-center gap-1 text-emerald-300 whitespace-nowrap shrink-0" title="Кристаллы">
                <Gem className="h-3.5 w-3.5" /> {formatCompactNumber(state.gems)}
              </span>
              <span
                className="flex items-center gap-1 font-bold text-rose-300 whitespace-nowrap shrink-0"
                data-testid="rubies-readout"
                title="Рубины (только с перерождений)"
              >
                ♦ {formatRubies(state.rubies)}
              </span>
              <span
                data-testid="prestige-header-readout"
                className="hidden xl:flex items-center gap-1 text-amber-300 whitespace-nowrap shrink-0"
              >
                <Star className="h-3.5 w-3.5 shrink-0" /> {formatCompactNumber(state.prestigeStars)} (x{formatMultiplier(prestigeMult)})
              </span>
              <span
                className="hidden md:flex xl:hidden items-center gap-1 text-amber-300 whitespace-nowrap shrink-0"
                title={`Множитель престижа: x${formatMultiplier(prestigeMult)}`}
              >
                <Star className="h-3.5 w-3.5 shrink-0" /> {formatCompactNumber(state.prestigeStars)}
              </span>
              {taxInfo.status === 'overdue' && (
                <span className="hidden lg:inline rounded bg-rose-600/85 px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                  Налог -15%
                </span>
              )}
              {showFps && (
                <span
                  data-testid="fps-counter"
                  className="flex items-center gap-1 rounded bg-black/50 px-1.5 py-0.5 text-[11px] font-bold text-amber-300 shrink-0"
                >
                  <Gauge className="h-3 w-3" /> {currentFps}/{fpsLimit}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <button
              type="button"
              data-testid="energy-shop-btn"
              onClick={() => setShopOpen(true)}
              className={`relative flex min-h-[34px] sm:min-h-[38px] items-center gap-1 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-extrabold whitespace-nowrap ${
                powerInfo.hasPower ? 'xmas-btn-ice' : 'xmas-btn-red animate-pulse'
              }`}
            >
              <Zap className="h-3.5 w-3.5 text-amber-200" />
              <span className="hidden sm:inline">Магазин</span>
              {!powerInfo.hasPower && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
              )}
            </button>

            <button
              type="button"
              data-testid="social-hub-btn"
              onClick={() => setSocialModal({ open: true, tab: 'leaderboard' })}
              className="xmas-btn-green flex min-h-[34px] sm:min-h-[38px] items-center gap-1.5 rounded-lg px-2 sm:px-2.5 py-1 text-xs font-extrabold whitespace-nowrap"
            >
              <Trophy className="h-3.5 w-3.5 text-amber-200" />
              <span className="hidden sm:inline">Рейтинг · Чат</span>
              {unreadMailCount > 0 && (
                <span className="rounded bg-rose-500 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-white">
                  {unreadMailCount}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="mail-btn"
              aria-label="Почта"
              onClick={() => setSocialModal({ open: true, tab: 'mail' })}
              className="xmas-btn-dark relative hidden sm:flex h-9 w-9 items-center justify-center rounded-lg"
            >
              <Mail className="h-4 w-4" />
              {unreadMailCount > 0 && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-rose-500" />
              )}
            </button>

            <div
              className="flex items-center rounded-lg border border-amber-300/35 bg-[#071f1c] p-0.5"
              role="group"
              aria-label="Множитель покупки"
            >
              {([1, 10, 'max'] as BuyMode[]).map((m) => (
                <button
                  key={String(m)}
                  type="button"
                  onClick={() => setBuyMode(m)}
                  className={`min-h-[28px] sm:min-h-[32px] rounded-md px-1.5 sm:px-2 py-0.5 sm:py-1 font-mono-num text-[11px] sm:text-xs font-bold whitespace-nowrap ${
                    buyMode === m ? 'xmas-btn-gold' : 'text-emerald-100 hover:text-white'
                  }`}
                >
                  {m === 'max' ? 'MAX' : `x${m}`}
                </button>
              ))}
            </div>

            <button
              type="button"
              tabIndex={-1}
              data-testid="cloud-btn"
              aria-label={user ? 'Облако подключено' : 'Войти в облако'}
              onClick={(e) => {
                e.currentTarget.blur();
                setSettingsOpen(true);
              }}
              className={`hidden md:flex h-9 w-9 items-center justify-center rounded-lg ${
                user ? 'xmas-btn-green' : 'xmas-btn-ice'
              }`}
            >
              {user ? <Cloud className="h-4 w-4" /> : <CloudOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              aria-label={muted ? 'Включить звук' : 'Выключить звук'}
              onClick={(e) => {
                e.currentTarget.blur();
                toggleMute();
              }}
              className="xmas-btn-dark hidden sm:flex h-9 w-9 items-center justify-center rounded-lg"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="settings-btn"
              aria-label="Настройки, реалистичность и FPS"
              onClick={(e) => {
                e.currentTarget.blur();
                setSettingsOpen(true);
              }}
              className="xmas-btn-red flex h-9 w-9 items-center justify-center rounded-lg"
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
              className="xmas-btn-dark flex h-9 w-9 items-center justify-center rounded-lg"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* MAIN SPLIT WORKSPACE */}
        <main className="grid flex-1 min-h-0 grid-rows-[46%_54%] lg:grid-rows-1 lg:grid-cols-[1.35fr_1fr]">
          <div className="relative min-h-0 overflow-hidden bg-transparent">
            <FactoryCanvas
              saveRef={stateRef}
              floatingEventsRef={floatingEventsRef}
              realistic={realistic}
              themeBg={themeBg}
              fpsLimit={fpsLimit}
              onFpsUpdate={setCurrentFps}
              onSelectStation={handleUpgradeStation}
              onUnlockStation={handleUnlockStation}
              onTapDrone={handleCatchDrone}
            />

            {/* Top-Left Mega Fever Bar & Christmas Live Event (NO 3D/4D labels or camera buttons!) */}
            <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex flex-col items-start gap-2">
              {feverActive ? (
                <div className="flex items-center gap-1.5 rounded-lg border border-amber-300/80 bg-[#1a0f08]/95 px-3 py-1.5 font-mono-num text-xs font-extrabold text-amber-200 shadow-lg">
                  <Zap className="h-4 w-4 text-amber-300" />
                  <span>{`МЕГА-ЛИХОРАДКА x5 · ${Math.ceil(state.feverRemaining)}с`}</span>
                </div>
              ) : feverReady ? (
                <button
                  type="button"
                  data-testid="activate-fever-btn"
                  onClick={handleActivateFever}
                  className="xmas-btn-gold pointer-events-auto flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono-num text-xs font-extrabold"
                >
                  <Zap className="h-4 w-4" />
                  <span>МЕГА-ЛИХОРАДКА x5 — ЖМИ!</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-amber-300/35 bg-[#07201d]/92 px-2.5 py-1 shadow">
                  <Zap className="h-3.5 w-3.5 text-amber-300" />
                  <div className="h-2 w-20 sm:w-24 overflow-hidden rounded-full bg-black/60">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-amber-300"
                      style={{ width: `${Math.round(state.feverEnergy)}%` }}
                    />
                  </div>
                  <span className="font-mono-num text-[11px] font-bold text-amber-200">
                    x5 · {Math.round(state.feverEnergy)}%
                  </span>
                </div>
              )}

              {activeEvent && (
                <button
                  type="button"
                  data-testid="live-event-btn"
                  onClick={handleTapLiveEvent}
                  className="xmas-btn-red pointer-events-auto flex flex-col items-start gap-1 rounded-xl px-3 py-2 text-left"
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold">
                    <Flame className="h-4 w-4 text-amber-200" />
                    <span>{activeEvent.title}</span>
                    <span className="rounded bg-black/35 px-1.5 py-0.5 font-mono-num text-[10px]">
                      {activeEvent.clicksDone}/{activeEvent.clicksRequired}
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-amber-100">{activeEvent.subtitle}</div>
                </button>
              )}

              {!powerInfo.hasPower && (
                <button
                  type="button"
                  onClick={() => setShopOpen(true)}
                  className="xmas-btn-red pointer-events-auto flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold animate-pulse shadow-lg"
                >
                  <Zap className="h-4 w-4 text-amber-200" />
                  <span>⚡ Нет энергии — откройте Магазин!</span>
                </button>
              )}

              {eventRewardBanner && (
                <div className="rounded-lg border border-emerald-300/70 bg-[#072419]/95 px-3 py-1.5 text-xs font-extrabold text-emerald-200 shadow-lg">
                  {eventRewardBanner}
                </div>
              )}
            </div>
          </div>

          <div className="min-h-0 overflow-hidden">
            <ManagementPanel
              state={state}
              activities={activities}
              buyMode={buyMode}
              powerInfo={powerInfo}
              lastCrateDrop={lastCrateDrop}
              lastVaultSummary={lastVaultSummary}
              onUpgradeStation={handleUpgradeStation}
              onUpgradeAllStations={handleUpgradeAllStations}
              onUnlockStation={handleUnlockStation}
              onHireManager={handleHireManager}
              onActivateManagerBoost={handleActivateManagerBoost}
              onBuyUpgrade={handleBuyUpgrade}
              onBuyRubyCheat={handleBuyRubyCheat}
              onToggleAutoUpgrader={handleToggleAutoUpgrader}
              onClaimQuest={handleClaimQuest}
              onActivateGlobalBoost={handleActivateGlobalBoost}
              onOpenCrate={handleOpenCrate}
              onOpenEnergyShop={() => setShopOpen(true)}
              onPayTax={handlePayTax}
              onPrestige={handlePrestige}
              onBuyResource={handleBuyResource}
              onSellResource={handleSellResource}
              onStartExpedition={handleStartExpedition}
              onClaimExpedition={handleClaimExpedition}
              onOpenVault={handleOpenVault}
            />
          </div>
        </main>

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

        <SocialHubModal
          open={socialModal.open}
          initialTab={socialModal.tab}
          user={user}
          state={state}
          mail={mail}
          friendships={friendships}
          onSignInGoogle={handleSignInGoogle}
          onAcceptTradeAsBuyer={handleAcceptTradeAsBuyer}
          onClose={() => setSocialModal((p) => ({ ...p, open: false }))}
        />

        <SettingsModal
          open={settingsOpen}
          graphicsQuality={graphicsQuality}
          realistic={realistic}
          fpsLimit={fpsLimit}
          showFps={showFps}
          currentFps={currentFps}
          themeBg={themeBg}
          muted={muted}
          user={user}
          cloudBusy={cloudBusy}
          cloudNote={cloudNote}
          onChangeGraphics={handleChangeGraphics}
          onChangeRealistic={handleChangeRealistic}
          onChangeFpsLimit={handleChangeFpsLimit}
          onToggleShowFps={handleToggleShowFps}
          onChangeThemeBg={handleChangeThemeBg}
          onToggleMute={toggleMute}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onPushCloud={handlePushCloud}
          onPullCloud={handlePullCloud}
          onDownloadBackup={handleDownloadBackup}
          onClose={() => setSettingsOpen(false)}
        />

        <EnergyShopScene
          open={shopOpen}
          cash={state.cash}
          power={power}
          capacityKw={powerCapacityKw}
          demandKw={powerDemandKw}
          upkeepPerSec={powerUpkeepPerSec}
          boostMult={powerBoostMult}
          hasPower={powerEff.hasPower}
          efficiencyPct={powerInfo.efficiencyPct}
          onBuyPlant={handleBuyPowerPlant}
          onClose={() => setShopOpen(false)}
        />

        <TutorialRobot4D
          visible={phase === 'playing' && !shopOpen && !socialModal.open && !settingsOpen && !tutorialDone}
          onFinish={handleFinishTutorial}
        />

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
    </div>
  );
}
