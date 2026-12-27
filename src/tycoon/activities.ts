export type ResourceId = 'coal' | 'copper' | 'gold' | 'titanium';

export interface MarketResourceDef {
  id: ResourceId;
  name: string;
  symbol: string;
  color: string;
  baseIncomeFactor: number; // price = max(minPrice, incomePerSec * factor)
  minPrice: number;
  volatility: number;
}

export const MARKET_RESOURCES: MarketResourceDef[] = [
  { id: 'coal', name: 'Уголь', symbol: 'C', color: '#94a3b8', baseIncomeFactor: 5, minPrice: 0.15, volatility: 0.16 },
  { id: 'copper', name: 'Медь', symbol: 'Cu', color: '#fb923c', baseIncomeFactor: 14, minPrice: 0.65, volatility: 0.22 },
  { id: 'gold', name: 'Золото', symbol: 'Au', color: '#facc15', baseIncomeFactor: 32, minPrice: 2.5, volatility: 0.28 },
  { id: 'titanium', name: 'Титан', symbol: 'Ti', color: '#38bdf8', baseIncomeFactor: 68, minPrice: 8.5, volatility: 0.34 },
];

export interface MarketItemState {
  multiplier: number; // 0.55 .. 1.95
  history: number[]; // last 14 multipliers
  owned: number;
  avgCost: number;
}

export interface ExpeditionDef {
  id: string;
  name: string;
  desc: string;
  durationSec: number;
  cashSecondsReward: number; // rewards max(minCash, incomePerSec * cashSecondsReward)
  minCash: number;
  rewardGems: number;
  bonusTurboSec: number;
  bonusFeverCharge: number;
  accentColor: string;
}

export const EXPEDITIONS: ExpeditionDef[] = [
  {
    id: 'exp_ridge',
    name: 'Северный хребет',
    desc: 'Быстрая разведка руды на снегоходе',
    durationSec: 25,
    cashSecondsReward: 18,
    minCash: 0.15,
    rewardGems: 2,
    bonusTurboSec: 0,
    bonusFeverCharge: 15,
    accentColor: '#38bdf8',
  },
  {
    id: 'exp_crater',
    name: 'Ледяной кратер',
    desc: 'Бурение метеоритной жилы под настом',
    durationSec: 60,
    cashSecondsReward: 42,
    minCash: 0.75,
    rewardGems: 4,
    bonusTurboSec: 20,
    bonusFeverCharge: 25,
    accentColor: '#10b981',
  },
  {
    id: 'exp_bunker',
    name: 'Глубинный бункер',
    desc: 'Эвакуация сплавов из старой шахты',
    durationSec: 120,
    cashSecondsReward: 90,
    minCash: 3.5,
    rewardGems: 8,
    bonusTurboSec: 60,
    bonusFeverCharge: 40,
    accentColor: '#f59e0b',
  },
  {
    id: 'exp_polar',
    name: 'Полярная станция',
    desc: 'Дальний конвой с ценным оборудованием',
    durationSec: 240,
    cashSecondsReward: 185,
    minCash: 12,
    rewardGems: 15,
    bonusTurboSec: 120,
    bonusFeverCharge: 100,
    accentColor: '#f43f5e',
  },
];

export interface ActiveExpedition {
  id: string;
  startedAt: number;
  endsAt: number;
}

export interface ActivitiesState {
  market: Record<ResourceId, MarketItemState>;
  lastMarketTickAt: number;
  activeExpeditions: Record<string, ActiveExpedition>;
  completedExpeditionsCount: number;
  nextVaultAt: number;
}

export const VAULT_COOLDOWN_MS = 120_000;
export const MARKET_TICK_MS = 12_000;

export function createInitialActivitiesState(now = Date.now()): ActivitiesState {
  const market = {} as Record<ResourceId, MarketItemState>;
  for (const res of MARKET_RESOURCES) {
    market[res.id] = {
      multiplier: 1,
      history: [1, 1.02, 0.98, 1.01, 1],
      owned: 0,
      avgCost: 0,
    };
  }
  return {
    market,
    lastMarketTickAt: now,
    activeExpeditions: {},
    completedExpeditionsCount: 0,
    nextVaultAt: now,
  };
}

export function sanitizeActivitiesState(raw: unknown, now = Date.now()): ActivitiesState {
  const base = createInitialActivitiesState(now);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<ActivitiesState>;

  const nextMarket = { ...base.market };
  if (r.market && typeof r.market === 'object') {
    for (const def of MARKET_RESOURCES) {
      const item = (r.market as Record<string, unknown>)[def.id] as Partial<MarketItemState> | undefined;
      if (item && typeof item === 'object') {
        const mult = Number(item.multiplier);
        const owned = Number(item.owned);
        const avgCost = Number(item.avgCost);
        nextMarket[def.id] = {
          multiplier: Number.isFinite(mult) ? Math.min(2, Math.max(0.5, mult)) : 1,
          history: Array.isArray(item.history)
            ? item.history.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)).slice(-14)
            : [1, 1],
          owned: Number.isFinite(owned) ? Math.max(0, Math.floor(owned)) : 0,
          avgCost: Number.isFinite(avgCost) ? Math.max(0, avgCost) : 0,
        };
      }
    }
  }

  const activeExpeditions: Record<string, ActiveExpedition> = {};
  if (r.activeExpeditions && typeof r.activeExpeditions === 'object') {
    for (const exp of EXPEDITIONS) {
      const a = (r.activeExpeditions as Record<string, unknown>)[exp.id] as Partial<ActiveExpedition> | undefined;
      if (a && Number.isFinite(a.startedAt) && Number.isFinite(a.endsAt)) {
        activeExpeditions[exp.id] = {
          id: exp.id,
          startedAt: Number(a.startedAt),
          endsAt: Number(a.endsAt),
        };
      }
    }
  }

  return {
    market: nextMarket,
    lastMarketTickAt: Number.isFinite(r.lastMarketTickAt) ? Number(r.lastMarketTickAt) : now,
    activeExpeditions,
    completedExpeditionsCount: Number.isFinite(r.completedExpeditionsCount)
      ? Math.max(0, Math.floor(Number(r.completedExpeditionsCount)))
      : 0,
    nextVaultAt: Number.isFinite(r.nextVaultAt) ? Number(r.nextVaultAt) : now,
  };
}

export function getResourceUnitPrice(
  def: MarketResourceDef,
  item: MarketItemState,
  incomePerSec: number,
): number {
  const base = Math.max(def.minPrice, incomePerSec * def.baseIncomeFactor);
  return Math.max(1, Math.round(base * item.multiplier));
}

export function tickMarketPrices(
  state: ActivitiesState,
  now = Date.now(),
  rng: () => number = Math.random,
): ActivitiesState {
  const nextMarket = { ...state.market };
  for (const def of MARKET_RESOURCES) {
    const cur = state.market[def.id];
    // Mean-reverting random walk so prices cycle between cheap buy dips & profitable peaks
    const driftToCenter = (1 - cur.multiplier) * 0.16;
    const shock = (rng() - 0.5) * 2 * def.volatility;
    const nextMult = Number(Math.min(1.95, Math.max(0.55, cur.multiplier + driftToCenter + shock)).toFixed(3));
    nextMarket[def.id] = {
      ...cur,
      multiplier: nextMult,
      history: [...cur.history.slice(-13), nextMult],
    };
  }
  return {
    ...state,
    market: nextMarket,
    lastMarketTickAt: now,
  };
}

export function buyResourceShares(
  act: ActivitiesState,
  resourceId: ResourceId,
  qty: number,
  cash: number,
  incomePerSec: number,
): { nextAct: ActivitiesState; nextCash: number; bought: number } {
  const def = MARKET_RESOURCES.find((d) => d.id === resourceId);
  if (!def || qty <= 0) return { nextAct: act, nextCash: cash, bought: 0 };
  const item = act.market[resourceId];
  const price = getResourceUnitPrice(def, item, incomePerSec);
  const maxAfford = Math.floor(cash / price);
  const bought = Math.min(qty, maxAfford);
  if (bought <= 0) return { nextAct: act, nextCash: cash, bought: 0 };
  const spend = bought * price;
  const newOwned = item.owned + bought;
  const newAvg = (item.avgCost * item.owned + spend) / newOwned;
  return {
    bought,
    nextCash: cash - spend,
    nextAct: {
      ...act,
      market: {
        ...act.market,
        [resourceId]: {
          ...item,
          owned: newOwned,
          avgCost: newAvg,
        },
      },
    },
  };
}

export function sellResourceShares(
  act: ActivitiesState,
  resourceId: ResourceId,
  qty: number,
  cash: number,
  incomePerSec: number,
): { nextAct: ActivitiesState; nextCash: number; earned: number; sold: number } {
  const def = MARKET_RESOURCES.find((d) => d.id === resourceId);
  if (!def || qty <= 0) return { nextAct: act, nextCash: cash, earned: 0, sold: 0 };
  const item = act.market[resourceId];
  const sold = Math.min(item.owned, qty);
  if (sold <= 0) return { nextAct: act, nextCash: cash, earned: 0, sold: 0 };
  const price = getResourceUnitPrice(def, item, incomePerSec);
  const earned = sold * price;
  const remaining = item.owned - sold;
  return {
    sold,
    earned,
    nextCash: cash + earned,
    nextAct: {
      ...act,
      market: {
        ...act.market,
        [resourceId]: {
          ...item,
          owned: remaining,
          avgCost: remaining === 0 ? 0 : item.avgCost,
        },
      },
    },
  };
}

export function startExpedition(
  act: ActivitiesState,
  expeditionId: string,
  now = Date.now(),
): ActivitiesState {
  const def = EXPEDITIONS.find((e) => e.id === expeditionId);
  if (!def || act.activeExpeditions[expeditionId]) return act;
  return {
    ...act,
    activeExpeditions: {
      ...act.activeExpeditions,
      [expeditionId]: {
        id: expeditionId,
        startedAt: now,
        endsAt: now + def.durationSec * 1000,
      },
    },
  };
}

export function claimExpeditionReward(
  act: ActivitiesState,
  expeditionId: string,
  incomePerSec: number,
  now = Date.now(),
): {
  nextAct: ActivitiesState;
  rewardCash: number;
  rewardGems: number;
  bonusTurboSec: number;
  bonusFeverCharge: number;
} | null {
  const def = EXPEDITIONS.find((e) => e.id === expeditionId);
  const active = act.activeExpeditions[expeditionId];
  if (!def || !active || now < active.endsAt) return null;

  const rest = { ...act.activeExpeditions };
  delete rest[expeditionId];
  const rewardCash = Math.max(def.minCash, Math.floor(incomePerSec * def.cashSecondsReward));
  return {
    rewardCash,
    rewardGems: def.rewardGems,
    bonusTurboSec: def.bonusTurboSec,
    bonusFeverCharge: def.bonusFeverCharge,
    nextAct: {
      ...act,
      activeExpeditions: rest,
      completedExpeditionsCount: act.completedExpeditionsCount + 1,
    },
  };
}

export interface ShiftVaultOutcome {
  label: string;
  cash: number;
  gems: number;
  turboSec: number;
  feverCharge: number;
  nextAct: ActivitiesState;
}

export function openShiftVault(
  act: ActivitiesState,
  incomePerSec: number,
  now = Date.now(),
  rollSeed = Math.random(),
): ShiftVaultOutcome | null {
  if (now < act.nextVaultAt) return null;
  const nextAct: ActivitiesState = {
    ...act,
    nextVaultAt: now + VAULT_COOLDOWN_MS,
  };
  if (rollSeed < 0.35) {
    const cash = Math.max(250, Math.floor(incomePerSec * 28));
    return { label: 'Слитки смены', cash, gems: 0, turboSec: 0, feverCharge: 15, nextAct };
  }
  if (rollSeed < 0.65) {
    return { label: 'Тайник кристаллов', cash: 0, gems: 6, turboSec: 0, feverCharge: 15, nextAct };
  }
  if (rollSeed < 0.85) {
    return { label: 'Топливный овердрайв', cash: 0, gems: 2, turboSec: 90, feverCharge: 30, nextAct };
  }
  return { label: 'Полный заряд лихорадки', cash: Math.max(180, Math.floor(incomePerSec * 15)), gems: 3, turboSec: 30, feverCharge: 100, nextAct };
}
