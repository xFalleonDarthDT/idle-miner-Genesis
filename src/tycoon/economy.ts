export type BuyMode = 1 | 10 | 100 | 'max';
export type GraphicsQuality = 'low' | 'medium' | 'ultra';

export interface StationDef {
  id: string;
  floorIndex: number;
  name: string;
  subtitle: string;
  textureKind: 'quarry' | 'concrete';
  accentColor: string;
  crateColor: string;
  unlockCost: number;
  baseCost: number;
  costGrowth: number;
  baseOutput: number;
  cycleSeconds: number;
  managerName: string;
  managerRole: string;
  managerAvatar: 'chief' | 'logistics' | 'svg_smelter' | 'svg_robo' | 'svg_drone' | 'svg_quantum';
  managerCost: number;
  managerPerk: 'speed' | 'discount' | 'profit';
  managerPerkLabel: string;
  boostMultiplier: number;
}

export interface UpgradeDef {
  id: string;
  name: string;
  effectLabel: string;
  cost: number;
  currency: 'cash' | 'gems';
  target: 'all' | 'click' | string; // stationId or 'all' or 'click'
  multiplier: number;
}

export interface QuestDef {
  id: string;
  title: string;
  rewardGems: number;
  check: (state: TycoonSaveState) => { current: number; target: number };
}

export interface StationProgress {
  unlocked: boolean;
  level: number;
  hasManager: boolean;
  cycleProgress: number; // 0..1
  boostRemaining: number; // seconds left on manager active ability
  boostCooldown: number; // seconds left before next ability
}

export interface TycoonSaveState {
  cash: number;
  lifetimeCash: number;
  gems: number;
  prestigeStars: number;
  totalClicks: number;
  adBoostRemaining: number; // global 2x overdrive seconds
  purchasedUpgrades: string[];
  claimedQuests: string[];
  stations: Record<string, StationProgress>;
  lastSavedAt: number;
}

export const MILESTONE_LEVELS = [10, 25, 50, 100, 150, 200, 300, 400, 500];

export const STATIONS: StationDef[] = [
  {
    id: 'quarry',
    floorIndex: 0,
    name: 'Базальтовый карьер',
    subtitle: 'Добыча золотой руды и самородков',
    textureKind: 'quarry',
    accentColor: '#f59e0b',
    crateColor: '#fbbf24',
    unlockCost: 0,
    baseCost: 12,
    costGrowth: 1.14,
    baseOutput: 6,
    cycleSeconds: 1.6,
    managerName: 'Петрович',
    managerRole: 'Главный инженер',
    managerAvatar: 'chief',
    managerCost: 85,
    managerPerk: 'speed',
    managerPerkLabel: '+35% к скорости добычи',
    boostMultiplier: 3,
  },
  {
    id: 'crusher',
    floorIndex: 1,
    name: 'Дробильный цех',
    subtitle: 'Сортировка породы и конвейер',
    textureKind: 'quarry',
    accentColor: '#10b981',
    crateColor: '#34d399',
    unlockCost: 220,
    baseCost: 95,
    costGrowth: 1.15,
    baseOutput: 42,
    cycleSeconds: 2.2,
    managerName: 'Алина Вектор',
    managerRole: 'Глава логистики',
    managerAvatar: 'logistics',
    managerCost: 650,
    managerPerk: 'discount',
    managerPerkLabel: '-15% цена улучшений цеха',
    boostMultiplier: 3,
  },
  {
    id: 'smelter',
    floorIndex: 2,
    name: 'Плавильня слитков',
    subtitle: 'Высокотемпературная выплавка золота',
    textureKind: 'concrete',
    accentColor: '#f97316',
    crateColor: '#fb923c',
    unlockCost: 2800,
    baseCost: 980,
    costGrowth: 1.15,
    baseOutput: 310,
    cycleSeconds: 2.8,
    managerName: 'Мастер Титан',
    managerRole: 'Металлург',
    managerAvatar: 'svg_smelter',
    managerCost: 7500,
    managerPerk: 'profit',
    managerPerkLabel: '+45% к ценности слитков',
    boostMultiplier: 3,
  },
  {
    id: 'assembly',
    floorIndex: 3,
    name: 'Робо-сборка',
    subtitle: 'Манипуляторы и точные чипы',
    textureKind: 'concrete',
    accentColor: '#38bdf8',
    crateColor: '#7dd3fc',
    unlockCost: 34000,
    baseCost: 11500,
    costGrowth: 1.15,
    baseOutput: 2400,
    cycleSeconds: 3.4,
    managerName: 'Доктор Кибер',
    managerRole: 'Робототехник',
    managerAvatar: 'svg_robo',
    managerCost: 95000,
    managerPerk: 'speed',
    managerPerkLabel: '+35% к скорости сборки',
    boostMultiplier: 3,
  },
  {
    id: 'logistics',
    floorIndex: 4,
    name: 'Дрон-терминал',
    subtitle: 'Автономная экспресс-отгрузка',
    textureKind: 'concrete',
    accentColor: '#a78bfa',
    crateColor: '#c4b5fd',
    unlockCost: 420000,
    baseCost: 140000,
    costGrowth: 1.16,
    baseOutput: 19500,
    cycleSeconds: 4.0,
    managerName: 'Капитан Скай',
    managerRole: 'Авиа-диспетчер',
    managerAvatar: 'svg_drone',
    managerCost: 1100000,
    managerPerk: 'profit',
    managerPerkLabel: '+45% к объёму партий',
    boostMultiplier: 4,
  },
  {
    id: 'reactor',
    floorIndex: 5,
    name: 'Изумрудный реактор',
    subtitle: 'Синтез энергетических кристаллов',
    textureKind: 'quarry',
    accentColor: '#22c55e',
    crateColor: '#4ade80',
    unlockCost: 5500000,
    baseCost: 1850000,
    costGrowth: 1.16,
    baseOutput: 185000,
    cycleSeconds: 4.8,
    managerName: 'Профессор Люмен',
    managerRole: 'Физик-ядерщик',
    managerAvatar: 'svg_quantum',
    managerCost: 14000000,
    managerPerk: 'profit',
    managerPerkLabel: '+45% к мощности ядра',
    boostMultiplier: 4,
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'tap_glove',
    name: 'Титановые перчатки',
    effectLabel: 'Клик по цеху приносит x3 больше прибыли',
    cost: 150,
    currency: 'cash',
    target: 'click',
    multiplier: 3,
  },
  {
    id: 'quarry_drills',
    name: 'Алмазные буры',
    effectLabel: 'Карьер производит x2 больше руды',
    cost: 480,
    currency: 'cash',
    target: 'quarry',
    multiplier: 2,
  },
  {
    id: 'conveyor_lube',
    name: 'Магнитные конвейеры',
    effectLabel: 'Все цеха работают на x2 прибыльности',
    cost: 3500,
    currency: 'cash',
    target: 'all',
    multiplier: 2,
  },
  {
    id: 'crusher_blades',
    name: 'Карбидные валы',
    effectLabel: 'Дробильный цех даёт x2.5 выручки',
    cost: 14000,
    currency: 'cash',
    target: 'crusher',
    multiplier: 2.5,
  },
  {
    id: 'tap_overdrive',
    name: 'Импульсный пульт',
    effectLabel: 'Клик по заводу приносит ещё x4 прибыли',
    cost: 45000,
    currency: 'cash',
    target: 'click',
    multiplier: 4,
  },
  {
    id: 'smelter_oxygen',
    name: 'Кислородное дутьё',
    effectLabel: 'Плавильня даёт x2.5 чистых слитков',
    cost: 120000,
    currency: 'cash',
    target: 'smelter',
    multiplier: 2.5,
  },
  {
    id: 'smart_grid',
    name: 'Умная энергосеть',
    effectLabel: 'Глобальный множитель всех цехов x2.5',
    cost: 680000,
    currency: 'cash',
    target: 'all',
    multiplier: 2.5,
  },
  {
    id: 'gem_golden_contract',
    name: 'Премиум-контракт',
    effectLabel: 'Постоянный множитель всей империи x3',
    cost: 15,
    currency: 'gems',
    target: 'all',
    multiplier: 3,
  },
];

export const QUESTS: QuestDef[] = [
  {
    id: 'q_quarry_10',
    title: 'Прокачать Карьер до 10 уровня',
    rewardGems: 8,
    check: (s) => ({ current: s.stations.quarry?.level ?? 0, target: 10 }),
  },
  {
    id: 'q_hire_2',
    title: 'Нанять 2 менеджеров на заводе',
    rewardGems: 12,
    check: (s) => ({
      current: Object.values(s.stations).filter((st) => st.hasManager).length,
      target: 2,
    }),
  },
  {
    id: 'q_unlock_smelter',
    title: 'Открыть Плавильню слитков',
    rewardGems: 15,
    check: (s) => ({ current: s.stations.smelter?.unlocked ? 1 : 0, target: 1 }),
  },
  {
    id: 'q_clicks_50',
    title: 'Сделать 50 ручных ускорений',
    rewardGems: 10,
    check: (s) => ({ current: s.totalClicks, target: 50 }),
  },
  {
    id: 'q_lifetime_1m',
    title: 'Заработать 1M ₽ за карьеру',
    rewardGems: 25,
    check: (s) => ({ current: Math.min(1_000_000, Math.floor(s.lifetimeCash)), target: 1_000_000 }),
  },
];

export function createInitialSaveState(now = Date.now()): TycoonSaveState {
  const stations: Record<string, StationProgress> = {};
  for (const def of STATIONS) {
    stations[def.id] = {
      unlocked: def.floorIndex === 0,
      level: def.floorIndex === 0 ? 1 : 0,
      hasManager: false,
      cycleProgress: 0,
      boostRemaining: 0,
      boostCooldown: 0,
    };
  }
  return {
    cash: 0,
    lifetimeCash: 0,
    gems: 10,
    prestigeStars: 0,
    totalClicks: 0,
    adBoostRemaining: 0,
    purchasedUpgrades: [],
    claimedQuests: [],
    stations,
    lastSavedAt: now,
  };
}

export function formatMoney(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0 ₽';
  if (value < 1000) return `${Math.floor(value)} ₽`;
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc'];
  let idx = 0;
  let scaled = value;
  while (scaled >= 1000 && idx < suffixes.length - 1) {
    scaled /= 1000;
    idx += 1;
  }
  const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  return `${scaled.toFixed(decimals)}${suffixes[idx]} ₽`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}м ${String(rem).padStart(2, '0')}с` : `${rem}с`;
}

export function getMilestoneMultiplier(level: number): number {
  let mult = 1;
  for (const m of MILESTONE_LEVELS) {
    if (level >= m) mult *= 2;
  }
  return mult;
}

export function getNextMilestone(level: number): { prev: number; next: number } {
  let prev = 0;
  for (const m of MILESTONE_LEVELS) {
    if (level < m) return { prev, next: m };
    prev = m;
  }
  const step = 100;
  const next = Math.floor(level / step) * step + step;
  return { prev: next - step, next };
}

export function getStationDiscount(def: StationDef, prog: StationProgress): number {
  return prog.hasManager && def.managerPerk === 'discount' ? 0.85 : 1;
}

export function calcUpgradeCost(
  def: StationDef,
  currentLevel: number,
  count: number,
  discountFactor = 1,
): number {
  if (count <= 0) return 0;
  const r = def.costGrowth;
  const first = def.baseCost * Math.pow(r, Math.max(0, currentLevel));
  const sum = first * ((Math.pow(r, count) - 1) / (r - 1));
  return Math.ceil(sum * discountFactor);
}

export function calcMaxAffordable(
  def: StationDef,
  currentLevel: number,
  cash: number,
  discountFactor = 1,
): { count: number; totalCost: number } {
  if (cash <= 0) return { count: 0, totalCost: 0 };
  const r = def.costGrowth;
  const first = def.baseCost * Math.pow(r, Math.max(0, currentLevel)) * discountFactor;
  if (cash < first) return { count: 0, totalCost: 0 };
  const maxRaw = Math.floor(Math.log(1 + (cash * (r - 1)) / first) / Math.log(r));
  let count = Math.max(1, Math.min(500, maxRaw));
  let cost = calcUpgradeCost(def, currentLevel, count, discountFactor);
  while (cost > cash && count > 0) {
    count -= 1;
    cost = calcUpgradeCost(def, currentLevel, count, discountFactor);
  }
  return { count, totalCost: cost };
}

export function getPrestigeMultiplier(stars: number): number {
  return 1 + Math.max(0, stars) * 0.25;
}

export function calcPendingPrestigeStars(lifetimeCash: number, currentStars: number): number {
  const totalEarnedStars = Math.floor(Math.sqrt(Math.max(0, lifetimeCash) / 100_000));
  return Math.max(0, totalEarnedStars - currentStars);
}

export function getGlobalCashMultiplier(state: TycoonSaveState): number {
  let mult = getPrestigeMultiplier(state.prestigeStars);
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (upg && upg.target === 'all') {
      mult *= upg.multiplier;
    }
  }
  if (state.adBoostRemaining > 0) {
    mult *= 2;
  }
  return mult;
}

export function getClickMultiplier(state: TycoonSaveState): number {
  let mult = 1;
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (upg && upg.target === 'click') {
      mult *= upg.multiplier;
    }
  }
  return mult;
}

export function getStationCycleOutput(def: StationDef, state: TycoonSaveState): number {
  const prog = state.stations[def.id];
  if (!prog || !prog.unlocked || prog.level <= 0) return 0;

  let mult = getGlobalCashMultiplier(state) * getMilestoneMultiplier(prog.level);
  if (prog.hasManager && def.managerPerk === 'profit') {
    mult *= 1.45;
  }
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (upg && upg.target === def.id) {
      mult *= upg.multiplier;
    }
  }
  if (prog.boostRemaining > 0) {
    mult *= def.boostMultiplier;
  }
  return def.baseOutput * prog.level * mult;
}

export function getStationEffectiveCycleSeconds(def: StationDef, prog: StationProgress): number {
  let speedMult = 1;
  if (prog.hasManager && def.managerPerk === 'speed') {
    speedMult *= 1.35;
  }
  if (prog.boostRemaining > 0) {
    speedMult *= 1.6;
  }
  return def.cycleSeconds / speedMult;
}

export function getStationIncomePerSec(def: StationDef, state: TycoonSaveState): number {
  const prog = state.stations[def.id];
  if (!prog || !prog.unlocked || prog.level <= 0) return 0;
  const output = getStationCycleOutput(def, state);
  const sec = getStationEffectiveCycleSeconds(def, prog);
  return output / sec;
}

export function getTotalAutoIncomePerSec(state: TycoonSaveState): number {
  let sum = 0;
  for (const def of STATIONS) {
    const prog = state.stations[def.id];
    if (prog?.unlocked && prog.hasManager) {
      sum += getStationIncomePerSec(def, state);
    }
  }
  return sum;
}

export function getManualTapReward(def: StationDef, state: TycoonSaveState): number {
  const cycleOut = getStationCycleOutput(def, state);
  const baseTap = Math.max(2, cycleOut * 0.35);
  return baseTap * getClickMultiplier(state);
}

export function stepTycoonSimulation(state: TycoonSaveState, rawDt: number): {
  next: TycoonSaveState;
  earned: number;
  completedStationIds: string[];
} {
  const dt = Math.min(0.25, Math.max(0, rawDt));
  let earned = 0;
  const completedStationIds: string[] = [];
  const nextStations: Record<string, StationProgress> = { ...state.stations };

  for (const def of STATIONS) {
    const cur = state.stations[def.id];
    if (!cur || !cur.unlocked || cur.level <= 0) continue;

    const boostRemaining = Math.max(0, cur.boostRemaining - dt);
    const boostCooldown = Math.max(0, cur.boostCooldown - dt);
    let progress = cur.cycleProgress;

    if (cur.hasManager || progress > 0) {
      const cycleSec = getStationEffectiveCycleSeconds(def, cur);
      progress += dt / cycleSec;
      if (progress >= 1) {
        const cycles = Math.floor(progress);
        const payout = getStationCycleOutput(def, state) * cycles;
        earned += payout;
        completedStationIds.push(def.id);
        progress = cur.hasManager ? progress - cycles : 0;
      }
    }

    nextStations[def.id] = {
      ...cur,
      cycleProgress: progress,
      boostRemaining,
      boostCooldown,
    };
  }

  return {
    earned,
    completedStationIds,
    next: {
      ...state,
      cash: state.cash + earned,
      lifetimeCash: state.lifetimeCash + earned,
      adBoostRemaining: Math.max(0, state.adBoostRemaining - dt),
      stations: nextStations,
    },
  };
}

export function calcOfflineEarnings(state: TycoonSaveState, now = Date.now()): {
  secondsAway: number;
  earned: number;
} {
  const elapsedSec = Math.max(0, (now - state.lastSavedAt) / 1000);
  if (elapsedSec < 15) return { secondsAway: 0, earned: 0 };
  const cappedSec = Math.min(elapsedSec, 8 * 3600); // cap 8 hours
  const autoPerSec = getTotalAutoIncomePerSec(state);
  const earned = Math.floor(autoPerSec * cappedSec * 0.75);
  return { secondsAway: Math.floor(elapsedSec), earned };
}

export function performPrestigeReset(state: TycoonSaveState, now = Date.now()): TycoonSaveState {
  const gainedStars = calcPendingPrestigeStars(state.lifetimeCash, state.prestigeStars);
  if (gainedStars <= 0) return state;
  const fresh = createInitialSaveState(now);
  return {
    ...fresh,
    gems: state.gems + 10,
    prestigeStars: state.prestigeStars + gainedStars,
    lifetimeCash: state.lifetimeCash,
    claimedQuests: state.claimedQuests,
    totalClicks: state.totalClicks,
  };
}

export function getComboMultiplier(tapStreak: number): number {
  if (!Number.isFinite(tapStreak) || tapStreak < 4) return 1;
  const steps = Math.floor(tapStreak / 4);
  return Math.min(3, 1 + steps * 0.25);
}

export function calcDroneReward(state: TycoonSaveState): { cash: number; gems: number } {
  const autoPerSec = getTotalAutoIncomePerSec(state);
  let bestFloorCycle = 0;
  for (const def of STATIONS) {
    const out = getStationCycleOutput(def, state);
    if (out > bestFloorCycle) bestFloorCycle = out;
  }
  const cash = Math.max(90, Math.floor(Math.max(autoPerSec * 16, bestFloorCycle * 4)));
  return { cash, gems: 2 };
}

