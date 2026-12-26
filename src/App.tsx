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
  loadCloudSave,
  parseCloudPayload,
  saveCloudState,
  signInWithGoogle,
  signOutGoogle,
} from './tycoon/cloudSave';
import {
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
  getPrestigeMultiplier,
  getStationDiscount,
  getTotalAutoIncomePerSec,
  openLuckyCrate,
  performPrestigeReset,
  rollFactoryLiveEvent,
  roundRubies,
  stepTycoonSimulation,
  type ActiveFactoryEvent,
  type BuyMode,
  type CrateOutcome,
  type GraphicsQuality,
  type ThemeBackgroundId,
  type TycoonSaveState,
} from './tycoon/economy';
import {
  subscribeFriendships,
  subscribeIncomingMail,
  syncPublicPlayerProfile,
  updateTradeOfferStatus,
  type FriendshipDoc,
  type MailMessage,
} from './tycoon/socialService';
import { tycoonAudio } from './tycoon/audio';
import { AnimatedBackground } from './components/AnimatedBackground';
import { Factory3DCanvas } from './components/Factory3DCanvas';
import { ManagementPanel } from './components/ManagementPanel';
import { TitleScreen } from './components/TitleScreen';
import { OfflineModal, PauseModal } from './components/GameModals';
import { SettingsModal } from './components/SettingsModal';
import { SocialHubModal, type SocialTab } from './components/SocialHubModal';

type GamePhase = 'title' | 'playing' | 'paused';

const STORAGE_KEY = 'mega_factory_tycoon_v1';
const GFX_STORAGE_KEY = 'mega_factory_gfx_v4';
const THEME_STORAGE_KEY = 'mega_factory_theme_v1';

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

function loadThemeBackground(): ThemeBackgroundId {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY);
    if (THEME_BACKGROUNDS.some((t) => t.id === val)) return val as ThemeBackgroundId;
  } catch {}
  return 'iridescent';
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
  const [themeBg, setThemeBg] = useState<ThemeBackgroundId>(loadThemeBackground);
  const [activeEvent, setActiveEvent] = useState<ActiveFactoryEvent | null>(null);
  const [eventRewardBanner, setEventRewardBanner] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [socialModal, setSocialModal] = useState<{ open: boolean; tab: SocialTab }>({
    open: false,
    tab: 'leaderboard',
  });
  const [lastCrateDrop, setLastCrateDrop] = useState<Pick<CrateOutcome, 'kind' | 'label' | 'detail'> | null>(null);

  // Firebase Auth, Cloud Sync & Live Multiplayer Social State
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
    const off = calcOfflineEarnings(initialLoad.current.state, Date.now());
    return { open: off.earned > 0, secondsAway: off.secondsAway, earned: off.earned };
  });

  const pulseEventRef = useRef<((stationId: string, amount: number, isUpgrade?: boolean) => void) | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  // Listen for Firebase Auth readiness, sync save & public leaderboard profile
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const remote = await loadCloudSave(nextUser.uid);
          if (remote) {
            const local = stateRef.current;
            const remoteScore = remote.prestigeStars * 1e9 + remote.lifetimeCash;
            const localScore = local.prestigeStars * 1e9 + local.lifetimeCash;
            if (remoteScore > localScore) {
              setState(remote);
              await syncPublicPlayerProfile(nextUser, remote, true);
              setCloudNote('Прогресс загружен из облака ✓');
            } else {
              await saveCloudState(nextUser.uid, local);
              await syncPublicPlayerProfile(nextUser, local, true);
              setCloudNote('Облако синхронизировано ✓');
            }
          } else {
            await saveCloudState(nextUser.uid, stateRef.current);
            await syncPublicPlayerProfile(nextUser, stateRef.current, true);
            setCloudNote('Создано облачное сохранение ✓');
          }
          lastCloudSyncRef.current = Date.now();
          cloudDirtyRef.current = false;
        } catch {
          setCloudNote('Не удалось синхронизировать с облаком');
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
                rubies: stateRef.current.rubies + offer.rubyPrice,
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
    try {
      localStorage.setItem(GFX_STORAGE_KEY, q);
    } catch {}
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

  // 10Hz Economy Auto-Production Loop + 2.5s Ruby Cheat Auto-Upgrader
  useEffect(() => {
    let last = performance.now();
    let autoUpgraderAccum = 0;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      if (phaseRef.current !== 'playing') return;

      autoUpgraderAccum += dt;
      const runAutoUpg = autoUpgraderAccum >= 2.5;
      if (runAutoUpg) autoUpgraderAccum = 0;

      setState((prev) => {
        const res = stepTycoonSimulation(prev, dt);
        let next = res.next;
        if (runAutoUpg) {
          const upgRes = applyAutoUpgradeTick(next);
          if (upgRes.upgradedStationId) {
            pulseEventRef.current?.(upgRes.upgradedStationId, 0, true);
            next = upgRes.next;
          }
        }
        if (res.earned > 0) cloudDirtyRef.current = true;
        return next;
      });
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  // Interactive Live 4D Factory Events Loop (keeps gameplay engaging!)
  useEffect(() => {
    if (phase !== 'playing') return;
    const firstTimeout = window.setTimeout(() => {
      setActiveEvent((cur) => cur ?? rollFactoryLiveEvent(Date.now()));
    }, 5000);
    const interval = window.setInterval(() => {
      const now = Date.now();
      setActiveEvent((cur) => {
        if (cur && now < cur.expiresAt) return cur;
        return rollFactoryLiveEvent(now);
      });
    }, 32_000);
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

      // Event Completed! Award exciting reward
      tycoonAudio.playMilestone();
      cloudDirtyRef.current = true;
      const curState = stateRef.current;
      const autoPerSec = getTotalAutoIncomePerSec(curState);
      const hasMagnet = curState.rubyUpgrades.includes('cheat_ruby_magnet');
      let summary = '';

      if (cur.kind === 'ruby_meteor') {
        const rubyGain = hasMagnet ? 0.05 : 0.025;
        const cashGain = Math.max(150, Math.floor(autoPerSec * 22));
        setState((prev) => ({
          ...prev,
          cash: prev.cash + cashGain,
          lifetimeCash: prev.lifetimeCash + cashGain,
          rubies: roundRubies(prev.rubies + rubyGain),
          totalClicks: prev.totalClicks + cur.clicksRequired,
        }));
        summary = `Метеорит расколот: +${formatRubies(rubyGain)} ♦ и +${formatMoney(cashGain)}!`;
      } else if (cur.kind === 'core_overheat') {
        setState((prev) => {
          const charged = addFeverEnergy(prev, 40);
          return {
            ...charged,
            gems: prev.gems + 4,
            adBoostRemaining: Math.min(600, prev.adBoostRemaining + 20),
            totalClicks: prev.totalClicks + cur.clicksRequired,
          };
        });
        summary = 'Ядро стабилизировано: +4 💎, +40% к Лихорадке и x2 ускорение!';
      } else if (cur.kind === 'gold_vein') {
        const cashGain = Math.max(250, Math.floor(autoPerSec * 36));
        setState((prev) => ({
          ...prev,
          cash: prev.cash + cashGain,
          lifetimeCash: prev.lifetimeCash + cashGain,
          gems: prev.gems + 3,
          totalClicks: prev.totalClicks + 1,
        }));
        summary = `Квантовая жила: +${formatMoney(cashGain)} и +3 💎!`;
      } else {
        const rubyGain = hasMagnet ? 0.03 : 0.015;
        setState((prev) => {
          const charged = addFeverEnergy(prev, 35);
          return {
            ...charged,
            rubies: roundRubies(prev.rubies + rubyGain),
            gems: prev.gems + 2,
            totalClicks: prev.totalClicks + cur.clicksRequired,
          };
        });
        summary = `4D-Импульс: +${formatRubies(rubyGain)} ♦, +2 💎 и +35% к Лихорадке!`;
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

  const handleCatchDrone = useCallback(() => {
    const reward = calcDroneReward(stateRef.current);
    tycoonAudio.playMilestone();
    cloudDirtyRef.current = true;
    setState((prev) => {
      const charged = addFeverEnergy(prev, 25);
      return {
        ...charged,
        cash: prev.cash + reward.cash,
        lifetimeCash: prev.lifetimeCash + reward.cash,
        gems: prev.gems + reward.gems,
        rubies: roundRubies(prev.rubies + reward.rubies),
        totalClicks: prev.totalClicks + 1,
      };
    });
    return reward;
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

  const handleUnlockStation = useCallback((stationId: string) => {
    const def = STATIONS.find((s) => s.id === stationId);
    if (!def) return;
    cloudDirtyRef.current = true;
    setState((prev) => {
      const prog = prev.stations[stationId];
      if (!prog || prog.unlocked || prev.cash < def.unlockCost) return prev;
      tycoonAudio.playMilestone();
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
  }, []);

  const handleUpgradeStation = useCallback(
    (stationId: string) => {
      const def = STATIONS.find((s) => s.id === stationId);
      if (!def) return;
      cloudDirtyRef.current = true;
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
        const charged = addFeverEnergy(prev, 6);

        return {
          ...charged,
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
    },
    [buyMode],
  );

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
        rubies: prev.rubies - rc.rubyCost,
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
        rubies: prev.rubies + (q.rewardRubies ?? 0),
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
    } catch (err) {
      setCloudNote(err instanceof Error ? 'Вход отменён или заблокирован' : 'Ошибка входа');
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
      setCloudNote('Вы вышли из облака');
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
      setCloudNote('Ошибка сохранения в облако');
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
      setCloudNote('Ошибка загрузки из облака');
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
    a.download = `mega-factory-v4-backup-${new Date().toISOString().slice(0, 10)}.json`;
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
  }, [handleStart, settingsOpen, socialModal.open, toggleMute]);

  const autoIncomePerSec = getTotalAutoIncomePerSec(state);
  const prestigeMult = getPrestigeMultiplier(state.prestigeStars);
  const permFever = state.rubyUpgrades.includes('cheat_perm_fever');
  const feverReady = state.feverEnergy >= 100 && state.feverRemaining <= 0 && !permFever;
  const feverActive = state.feverRemaining > 0 || permFever;
  const unreadMailCount = mail.filter((m) => m.status === 'unread').length;

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden">
      {/* SELECTABLE ANIMATED OR CLASSIC BACKGROUND */}
      <AnimatedBackground themeBg={themeBg} />

      <div className="relative z-10 flex h-full w-full flex-col overflow-hidden">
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
        <header className="workspace-bar-iridescent flex shrink-0 flex-wrap items-center justify-between gap-1.5 border-b border-cyan-400/20 px-2.5 py-1.5 sm:flex-nowrap sm:gap-2 sm:px-4 sm:py-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 overflow-hidden">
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

            <div className="flex items-center gap-2 sm:gap-2.5 border-l border-cyan-400/20 pl-2 sm:pl-3 font-mono-num text-[11px] sm:text-xs min-w-0">
              <span className="flex items-center gap-1 text-emerald-300 whitespace-nowrap shrink-0" title="Кристаллы">
                <Gem className="h-3.5 w-3.5" /> {formatCompactNumber(state.gems)}
              </span>
              <span
                className="flex items-center gap-1 font-bold text-rose-300 whitespace-nowrap shrink-0"
                data-testid="rubies-readout"
                title="Редкие Рубины"
              >
                ♦ {formatRubies(state.rubies)}
              </span>
              <span
                data-testid="prestige-header-readout"
                className="hidden md:flex items-center gap-1 text-amber-300 whitespace-nowrap truncate max-w-[190px]"
              >
                <Star className="h-3.5 w-3.5 shrink-0" /> {formatCompactNumber(state.prestigeStars)} (x{formatMultiplier(prestigeMult)})
              </span>
            </div>
          </div>

          {/* Right Controls: Leaderboard/Mail/Chat + Buy Multiplier + Cloud + Audio + Settings + Pause */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="social-hub-btn"
            onClick={() => setSocialModal({ open: true, tab: 'leaderboard' })}
            className="flex min-h-[34px] sm:min-h-[38px] items-center gap-1.5 rounded-lg border border-cyan-300/45 bg-gradient-to-b from-cyan-500/25 to-indigo-600/30 px-2 sm:px-2.5 py-1 text-xs font-extrabold text-cyan-100 hover:border-cyan-300 whitespace-nowrap"
          >
            <Trophy className="h-3.5 w-3.5 text-amber-300" />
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
            className="relative hidden sm:flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/25 bg-[#121e3b] text-cyan-200 hover:border-amber-400/50"
          >
            <Mail className="h-4 w-4" />
            {unreadMailCount > 0 && (
              <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-rose-500" />
            )}
          </button>

          <div
            className="flex items-center rounded-lg border border-cyan-400/25 bg-[#0e1730] p-0.5"
            role="group"
            aria-label="Множитель покупки"
          >
            {([1, 10, 'max'] as BuyMode[]).map((m) => (
              <button
                key={String(m)}
                type="button"
                onClick={() => setBuyMode(m)}
                className={`min-h-[28px] sm:min-h-[32px] rounded-md px-1.5 sm:px-2 py-0.5 sm:py-1 font-mono-num text-[11px] sm:text-xs font-bold whitespace-nowrap ${
                  buyMode === m
                    ? 'bg-gradient-to-b from-amber-300 to-amber-500 text-[#0f1318] shadow'
                    : 'text-cyan-100 hover:text-white'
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
            className={`hidden md:flex h-9 w-9 items-center justify-center rounded-lg border ${
              user
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                : 'border-sky-400/35 bg-[#121e3b] text-sky-300 hover:border-sky-400'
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
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/25 bg-[#121e3b] text-cyan-100 hover:border-amber-400/50"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="settings-btn"
            aria-label="Настройки, графика и облако"
            onClick={(e) => {
              e.currentTarget.blur();
              setSettingsOpen(true);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/25 bg-[#121e3b] text-cyan-100 hover:border-amber-400/50"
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
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-cyan-400/25 bg-[#121e3b] text-cyan-100 hover:border-amber-400/50"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* MAIN SPLIT WORKSPACE */}
      <main className="grid flex-1 min-h-0 grid-rows-[46%_54%] lg:grid-rows-1 lg:grid-cols-[1.35fr_1fr]">
        <div className="relative min-h-0 overflow-hidden bg-transparent">
          <Factory3DCanvas
            state={state}
            graphicsQuality={graphicsQuality}
            themeBg={themeBg}
            onUnlockFloor={handleUnlockStation}
            onCatchDrone={handleCatchDrone}
            onPulseEventRef={pulseEventRef}
          />

          {/* Top-Left Mega Fever Bar & Interactive 4D Factory Live Event */}
          <div className="pointer-events-none absolute top-2.5 left-2.5 z-10 flex flex-col items-start gap-2">
            {feverActive ? (
              <div className="flex items-center gap-1.5 rounded-lg border border-cyan-300/80 bg-[#091826]/95 px-3 py-1.5 font-mono-num text-xs font-extrabold text-cyan-200 shadow-lg shadow-cyan-500/30">
                <Zap className="h-4 w-4 text-amber-300" />
                <span>
                  {permFever
                    ? 'ВЕЧНАЯ МЕГА-ЛИХОРАДКА x5'
                    : `МЕГА-ЛИХОРАДКА x5 · ${Math.ceil(state.feverRemaining)}с`}
                </span>
              </div>
            ) : feverReady ? (
              <button
                type="button"
                data-testid="activate-fever-btn"
                onClick={handleActivateFever}
                className="pointer-events-auto flex min-h-[38px] items-center gap-1.5 rounded-lg border border-cyan-200/80 border-b-[3px] border-b-cyan-800 bg-gradient-to-r from-cyan-400 via-sky-400 to-amber-300 px-3 py-1.5 font-mono-num text-xs font-extrabold text-[#06131f] shadow-lg shadow-cyan-400/35 hover:brightness-110 active:translate-y-[1px]"
              >
                <Zap className="h-4 w-4" />
                <span>МЕГА-ЛИХОРАДКА x5 — ЖМИ!</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-lg border border-sky-400/35 bg-[#0c152e]/95 px-2.5 py-1 shadow">
                <Zap className="h-3.5 w-3.5 text-cyan-300" />
                <div className="h-2 w-20 sm:w-24 overflow-hidden rounded-full bg-black/60">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-cyan-300"
                    style={{ width: `${Math.round(state.feverEnergy)}%` }}
                  />
                </div>
                <span className="font-mono-num text-[11px] font-bold text-cyan-200">
                  x5 · {Math.round(state.feverEnergy)}%
                </span>
              </div>
            )}

            {/* Live Factory Mini-Event Card */}
            {activeEvent && (
              <button
                type="button"
                data-testid="live-event-btn"
                onClick={handleTapLiveEvent}
                className="pointer-events-auto flex flex-col items-start gap-1 rounded-xl border border-rose-300/70 border-b-[3px] border-b-rose-900 bg-gradient-to-r from-rose-600/95 via-fuchsia-600/95 to-amber-500/95 px-3 py-2 text-left text-white shadow-xl shadow-rose-950/50 hover:brightness-110 active:scale-[0.98]"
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

            {eventRewardBanner && (
              <div className="rounded-lg border border-emerald-300/60 bg-[#071f17]/95 px-3 py-1.5 text-xs font-extrabold text-emerald-300 shadow-lg">
                {eventRewardBanner}
              </div>
            )}
          </div>
        </div>

        <div className="min-h-0 overflow-hidden">
          <ManagementPanel
            state={state}
            buyMode={buyMode}
            lastCrateDrop={lastCrateDrop}
            onUpgradeStation={handleUpgradeStation}
            onUnlockStation={handleUnlockStation}
            onHireManager={handleHireManager}
            onActivateManagerBoost={handleActivateManagerBoost}
            onBuyUpgrade={handleBuyUpgrade}
            onBuyRubyCheat={handleBuyRubyCheat}
            onToggleAutoUpgrader={handleToggleAutoUpgrader}
            onClaimQuest={handleClaimQuest}
            onActivateGlobalBoost={handleActivateGlobalBoost}
            onOpenCrate={handleOpenCrate}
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

      {/* SOCIAL HUB: LEADERBOARD, MAIL, CHAT + TRADE */}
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

      {/* SETTINGS, THEMES & CLOUD SAVE MODAL */}
      <SettingsModal
        open={settingsOpen}
        graphicsQuality={graphicsQuality}
        themeBg={themeBg}
        muted={muted}
        user={user}
        cloudBusy={cloudBusy}
        cloudNote={cloudNote}
        onChangeGraphics={handleChangeGraphics}
        onChangeThemeBg={handleChangeThemeBg}
        onToggleMute={toggleMute}
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
        onPushCloud={handlePushCloud}
        onPullCloud={handlePullCloud}
        onDownloadBackup={handleDownloadBackup}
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
    </div>
  );
}
