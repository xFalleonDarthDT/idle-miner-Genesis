export type PowerVisualKind =
  | 'pedal'
  | 'wind'
  | 'solar'
  | 'hydro'
  | 'bio'
  | 'diesel'
  | 'gas'
  | 'geo'
  | 'tidal'
  | 'nuclear'
  | 'fusion'
  | 'plasma'
  | 'antimatter'
  | 'orbital'
  | 'quantum'
  | 'dyson';

export interface PowerPlantDef {
  id: string;
  index: number;
  name: string;
  desc: string;
  powerKw: number; // power produced per owned unit in kW
  baseCost: number; // cost of first unit in ₽
  costGrowth: number;
  upkeepPerSec: number; // electricity maintenance cost per unit in ₽/s
  visual: PowerVisualKind;
  primaryColor: string;
  secondaryColor: string;
  badgeEmoji: string;
}

export interface PowerState {
  owned: Record<string, number>;
  powerDebt: number;
  lastBilledAt: number;
}

const PLANT_SPECS: Array<{
  id: string;
  name: string;
  desc: string;
  powerKw: number;
  baseCost: number;
  upkeepPerSec: number;
  visual: PowerVisualKind;
  p: string;
  s: string;
  e: string;
}> = [
  { id: 'pwr_01', name: 'Ручной динамо-привод', desc: 'Базовый аварийный генератор смены', powerKw: 1.5, baseCost: 0.45, upkeepPerSec: 0.001, visual: 'pedal', p: '#fbbf24', s: '#f97316', e: '🚲' },
  { id: 'pwr_02', name: 'Портативный аккумулятор', desc: 'Компактный литий-блок для ламп', powerKw: 3, baseCost: 1.8, upkeepPerSec: 0.003, visual: 'solar', p: '#34d399', s: '#06b6d4', e: '🔋' },
  { id: 'pwr_03', name: 'Малый ветряк', desc: 'Дворовой ротор с тихим ходом', powerKw: 6, baseCost: 6.5, upkeepPerSec: 0.01, visual: 'wind', p: '#38bdf8', s: '#bae6fd', e: '🌬️' },
  { id: 'pwr_04', name: 'Солнечная черепица', desc: 'Панели на крыше проходной', powerKw: 12, baseCost: 22, upkeepPerSec: 0.025, visual: 'solar', p: '#facc15', s: '#38bdf8', e: '☀️' },
  { id: 'pwr_05', name: 'Бензиновый генератор', desc: 'Шумный резерв на зимний старт', powerKw: 24, baseCost: 78, upkeepPerSec: 0.08, visual: 'diesel', p: '#fb923c', s: '#ef4444', e: '⛽' },
  { id: 'pwr_06', name: 'Дизель-станция МК-1', desc: 'Рабочая лошадка первого карьера', powerKw: 48, baseCost: 280, upkeepPerSec: 0.25, visual: 'diesel', p: '#f59e0b', s: '#fb7185', e: '🛢️' },
  { id: 'pwr_07', name: 'Биогазовый котёл', desc: 'Экологичное тепло и ток из сырья', powerKw: 95, baseCost: 1050, upkeepPerSec: 0.7, visual: 'bio', p: '#4ade80', s: '#a3e635', e: '🌿' },
  { id: 'pwr_08', name: 'Ручейковая микро-ГЭС', desc: 'Круглогодичная горная турбина', powerKw: 185, baseCost: 4200, upkeepPerSec: 1.9, visual: 'hydro', p: '#0ea5e9', s: '#2dd4bf', e: '💧' },
  { id: 'pwr_09', name: 'Солнечная ферма', desc: 'Поле поворотных фото-панелей', powerKw: 380, baseCost: 16500, upkeepPerSec: 5.5, visual: 'solar', p: '#fde047', s: '#f59e0b', e: '🔆' },
  { id: 'pwr_10', name: 'Ветропарк хребта', desc: 'Группа гигантских белых мачт', powerKw: 760, baseCost: 68000, upkeepPerSec: 18, visual: 'wind', p: '#67e8f9', s: '#818cf8', e: '🌀' },
  { id: 'pwr_11', name: 'Газовая турбина', desc: 'Ровное промышленное напряжение', powerKw: 1500, baseCost: 290000, upkeepPerSec: 65, visual: 'gas', p: '#fb923c', s: '#38bdf8', e: '🔥' },
  { id: 'pwr_12', name: 'Геотермальная шахта', desc: 'Пар из глубины земной коры', powerKw: 3100, baseCost: 1.3e6, upkeepPerSec: 210, visual: 'geo', p: '#f43f5e', s: '#f97316', e: '🌋' },
  { id: 'pwr_13', name: 'Приливная электростанция', desc: 'Энергия северного океана', powerKw: 6500, baseCost: 6.2e6, upkeepPerSec: 750, visual: 'tidal', p: '#06b6d4', s: '#3b82f6', e: '🌊' },
  { id: 'pwr_14', name: 'Парогазовый комплекс', desc: 'Высокий КПД для плавильни', powerKw: 14000, baseCost: 3.1e7, upkeepPerSec: 2800, visual: 'gas', p: '#eab308', s: '#ef4444', e: '🏭' },
  { id: 'pwr_15', name: 'Плотина ГЭС «Север»', desc: 'Гигантская бетонная арка', powerKw: 32000, baseCost: 1.6e8, upkeepPerSec: 1.1e4, visual: 'hydro', p: '#2dd4bf', s: '#0284c7', e: '🏞️' },
  { id: 'pwr_16', name: 'Крио-накопитель', desc: 'Сверхпроводящая петля мощности', powerKw: 72000, baseCost: 9e8, upkeepPerSec: 4.6e4, visual: 'quantum', p: '#7dd3fc', s: '#a78bfa', e: '🧊' },
  { id: 'pwr_17', name: 'Реактор ВВЭР-Нова', desc: 'Стабильный мирный атом', powerKw: 165000, baseCost: 5.5e9, upkeepPerSec: 2.2e5, visual: 'nuclear', p: '#84cc16', s: '#22c55e', e: '☢️' },
  { id: 'pwr_18', name: 'Быстрый бридер', desc: 'Замкнутый цикл топлива', powerKw: 390000, baseCost: 3.6e10, upkeepPerSec: 1.1e6, visual: 'nuclear', p: '#a3e635', s: '#14b8a6', e: '⚛️' },
  { id: 'pwr_19', name: 'Магма-коллектор', desc: 'Прямой отбор тепла мантии', powerKw: 950000, baseCost: 2.5e11, upkeepPerSec: 6.2e6, visual: 'geo', p: '#ef4444', s: '#facc15', e: '☄️' },
  { id: 'pwr_20', name: 'Токамак «Аврора»', desc: 'Управляемый термоядерный синтез', powerKw: 2.3e6, baseCost: 1.9e12, upkeepPerSec: 3.8e7, visual: 'fusion', p: '#c084fc', s: '#38bdf8', e: '💫' },
  { id: 'pwr_21', name: 'Стелларатор «Полюс»', desc: 'Винтовая магнитная ловушка плазмы', powerKw: 5.8e6, baseCost: 1.5e13, upkeepPerSec: 2.4e8, visual: 'plasma', p: '#e879f9', s: '#22d3ee', e: '🔮' },
  { id: 'pwr_22', name: 'Ионный концентратор', desc: 'Неоновый поток чистых частиц', powerKw: 1.5e7, baseCost: 1.3e14, upkeepPerSec: 1.6e9, visual: 'plasma', p: '#f472b6', s: '#818cf8', e: '⚡' },
  { id: 'pwr_23', name: 'Гравитационная башня', desc: 'Усиливает тягу всех турбин', powerKw: 4.0e7, baseCost: 1.2e15, upkeepPerSec: 1.2e10, visual: 'orbital', p: '#6366f1', s: '#2dd4bf', e: '🗼' },
  { id: 'pwr_24', name: 'Орбитальное зеркало', desc: 'Луч света прямо из космоса', powerKw: 1.1e8, baseCost: 1.2e16, upkeepPerSec: 9.5e10, visual: 'orbital', p: '#fde047', s: '#c084fc', e: '🛰️' },
  { id: 'pwr_25', name: 'Реактор антиматерии', desc: 'Микро-аннигиляция в магнитной камере', powerKw: 3.2e8, baseCost: 1.4e17, upkeepPerSec: 8.5e11, visual: 'antimatter', p: '#fb7185', s: '#f59e0b', e: '💥' },
  { id: 'pwr_26', name: 'Квантовая матрица', desc: 'Энергия вакуумных флуктуаций', powerKw: 9.5e8, baseCost: 1.8e18, upkeepPerSec: 8.2e12, visual: 'quantum', p: '#22d3ee', s: '#a855f7', e: '🔷' },
  { id: 'pwr_27', name: 'Нейтринный приемник', desc: 'Ловит импульсы далёких звёзд', powerKw: 2.9e9, baseCost: 2.5e19, upkeepPerSec: 8.6e13, visual: 'quantum', p: '#34d399', s: '#60a5fa', e: '✨' },
  { id: 'pwr_28', name: 'Пульсарный резонатор', desc: 'Сверхмощное космическое питание', powerKw: 9.0e9, baseCost: 3.8e20, upkeepPerSec: 9.5e14, visual: 'antimatter', p: '#a78bfa', s: '#fb7185', e: '🌟' },
  { id: 'pwr_29', name: 'Мини-сфера Дайсона', desc: 'Кольцо коллекторов вокруг звезды', powerKw: 2.8e10, baseCost: 6.2e21, upkeepPerSec: 1.1e16, visual: 'dyson', p: '#facc15', s: '#22d3ee', e: '🪐' },
  { id: 'pwr_30', name: 'Ядро Бесконечности', desc: 'Абсолютный источник для 50 цехов', powerKw: 1.0e11, baseCost: 1.2e23, upkeepPerSec: 1.5e17, visual: 'dyson', p: '#fde047', s: '#e879f9', e: '👑' },
];

export const POWER_PLANTS: PowerPlantDef[] = PLANT_SPECS.map((s, idx) => ({
  id: s.id,
  index: idx,
  name: s.name,
  desc: s.desc,
  powerKw: s.powerKw,
  baseCost: s.baseCost,
  costGrowth: 1.24,
  upkeepPerSec: s.upkeepPerSec,
  visual: s.visual,
  primaryColor: s.p,
  secondaryColor: s.s,
  badgeEmoji: s.e,
}));

export function createInitialPowerState(now = Date.now()): PowerState {
  // Give 1 starter dynamo so the first quarry runs right away at 0.01 ₽!
  return {
    owned: { pwr_01: 1 },
    powerDebt: 0,
    lastBilledAt: now,
  };
}

export function sanitizePowerState(raw: unknown, now = Date.now()): PowerState {
  const base = createInitialPowerState(now);
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<PowerState>;
  const owned: Record<string, number> = {};
  if (r.owned && typeof r.owned === 'object') {
    for (const def of POWER_PLANTS) {
      const n = Number((r.owned as Record<string, unknown>)[def.id]);
      if (Number.isFinite(n) && n > 0) {
        owned[def.id] = Math.min(999, Math.floor(n));
      }
    }
  }
  if (Object.keys(owned).length === 0) {
    owned.pwr_01 = 1;
  }
  return {
    owned,
    powerDebt: Number.isFinite(r.powerDebt) ? Math.max(0, Number(r.powerDebt)) : 0,
    lastBilledAt: Number.isFinite(r.lastBilledAt) ? Number(r.lastBilledAt) : now,
  };
}

export function calcPowerPlantCost(def: PowerPlantDef, ownedCount: number): number {
  return Number((def.baseCost * Math.pow(def.costGrowth, Math.max(0, ownedCount))).toFixed(2));
}

export function formatPowerKw(kw: number): string {
  if (!Number.isFinite(kw) || kw <= 0) return '0 кВт';
  if (kw < 1000) return `${kw < 10 ? kw.toFixed(1) : Math.round(kw)} кВт`;
  if (kw < 1_000_000) return `${(kw / 1000).toFixed(kw < 10_000 ? 2 : 1)} МВт`;
  if (kw < 1_000_000_000) return `${(kw / 1_000_000).toFixed(kw < 10_000_000 ? 2 : 1)} ГВт`;
  return `${(kw / 1_000_000_000).toFixed(2)} ТВт`;
}

export function getTotalPowerCapacityKw(power: PowerState, boostMult = 1): number {
  let total = 0;
  for (const def of POWER_PLANTS) {
    const count = power.owned[def.id] ?? 0;
    if (count > 0) {
      total += def.powerKw * count;
    }
  }
  return total * boostMult;
}

export function getTotalPowerUpkeepPerSec(power: PowerState, saveMult = 1): number {
  let total = 0;
  for (const def of POWER_PLANTS) {
    const count = power.owned[def.id] ?? 0;
    if (count > 0) {
      total += def.upkeepPerSec * count;
    }
  }
  return total * saveMult;
}

export function getFactoryPowerDemandKw(
  stations: Record<string, { unlocked: boolean; level: number }>,
): number {
  let demand = 0;
  let idx = 0;
  for (const key of Object.keys(stations)) {
    const st = stations[key];
    if (st?.unlocked && st.level > 0) {
      // Gently escalating demand so floor 0 starts at ~1.0 kW (covered by starter dynamo!)
      const floorDemand = (1.0 + idx * 0.6) * Math.pow(1.42, Math.min(idx, 42));
      const levelFactor = 1 + Math.max(0, st.level - 1) * 0.04;
      demand += floorDemand * levelFactor;
    }
    idx += 1;
  }
  return demand;
}

export function getPowerEfficiency(capacityKw: number, demandKw: number): {
  ratio: number; // 0..1
  hasPower: boolean;
  surplusKw: number;
} {
  if (demandKw <= 0) return { ratio: 1, hasPower: true, surplusKw: capacityKw };
  if (capacityKw <= 0) return { ratio: 0, hasPower: false, surplusKw: -demandKw };
  // Strict rule: if capacity is below 25% of demand, factory halts; otherwise scales smoothly up to 100%
  const raw = capacityKw / demandKw;
  if (raw < 0.25) {
    return { ratio: 0, hasPower: false, surplusKw: capacityKw - demandKw };
  }
  return {
    ratio: Math.min(1, raw),
    hasPower: raw >= 0.25,
    surplusKw: capacityKw - demandKw,
  };
}

export function buyPowerPlant(
  power: PowerState,
  plantId: string,
  cash: number,
): { nextPower: PowerState; nextCash: number; bought: boolean } {
  const def = POWER_PLANTS.find((p) => p.id === plantId);
  if (!def) return { nextPower: power, nextCash: cash, bought: false };
  const ownedCount = power.owned[plantId] ?? 0;
  const cost = calcPowerPlantCost(def, ownedCount);
  if (cash + 1e-9 < cost) {
    return { nextPower: power, nextCash: cash, bought: false };
  }
  return {
    bought: true,
    nextCash: Math.max(0, cash - cost),
    nextPower: {
      ...power,
      owned: {
        ...power.owned,
        [plantId]: ownedCount + 1,
      },
    },
  };
}
