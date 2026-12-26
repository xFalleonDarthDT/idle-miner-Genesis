export type BuyMode = 1 | 10 | 100 | 'max';
export type GraphicsQuality = 'low' | 'medium' | 'ultra' | 'realistic';
export type ThemeBackgroundId =
  | 'iridescent'
  | 'hacker'
  | 'cosmos'
  | 'cyber_synth'
  | 'lava_forge'
  | 'classic_dark'
  | 'industrial_steel';

export interface ThemeBackgroundDef {
  id: ThemeBackgroundId;
  label: string;
  category: 'animated' | 'classic';
  desc: string;
  fogHex: number;
  skyHex: number;
}

export const THEME_BACKGROUNDS: ThemeBackgroundDef[] = [
  {
    id: 'iridescent',
    label: 'Переливной неон',
    category: 'animated',
    desc: 'Фирменный переливающийся градиент неона',
    fogHex: 0x0b132b,
    skyHex: 0x101c3a,
  },
  {
    id: 'hacker',
    label: 'Хакерский (Матрица)',
    category: 'animated',
    desc: 'Живой поток падающих зелёных цифр и кода',
    fogHex: 0x031109,
    skyHex: 0x04180d,
  },
  {
    id: 'cosmos',
    label: 'Космос 4D',
    category: 'animated',
    desc: 'Анимированные звёзды и туманность галактики',
    fogHex: 0x06081a,
    skyHex: 0x0b0e28,
  },
  {
    id: 'cyber_synth',
    label: 'Кибер-Синтвейв',
    category: 'animated',
    desc: 'Движущаяся неоновая сетка и закат',
    fogHex: 0x170826,
    skyHex: 0x240b38,
  },
  {
    id: 'lava_forge',
    label: 'Огненная Кузница',
    category: 'animated',
    desc: 'Живые искры угля и жар плавильни',
    fogHex: 0x1c0a07,
    skyHex: 0x2b100a,
  },
  {
    id: 'classic_dark',
    label: 'Обычный Тёмный',
    category: 'classic',
    desc: 'Спокойный графитовый фон без лишних эффектов',
    fogHex: 0x11151c,
    skyHex: 0x171c26,
  },
  {
    id: 'industrial_steel',
    label: 'Обычный Стальной',
    category: 'classic',
    desc: 'Классический холодный индустриальный металл',
    fogHex: 0x1b2430,
    skyHex: 0x253140,
  },
];

export type StationTextureKind = 'quarry' | 'concrete' | 'iridescent' | 'foundry';
export type ManagerAvatarId =
  | 'chief'
  | 'logistics'
  | 'svg_smelter'
  | 'svg_robo'
  | 'svg_drone'
  | 'svg_quantum'
  | 'cryo'
  | 'plasma'
  | 'nano'
  | 'gravity'
  | 'orbital'
  | 'singularity';

export interface StationDef {
  id: string;
  floorIndex: number;
  name: string;
  subtitle: string;
  textureKind: StationTextureKind;
  accentColor: string;
  crateColor: string;
  unlockCost: number;
  baseCost: number;
  costGrowth: number;
  baseOutput: number;
  cycleSeconds: number;
  managerName: string;
  managerRole: string;
  managerAvatar: ManagerAvatarId;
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
  target: 'all' | string;
  multiplier: number;
}

export interface RubyCheatDef {
  id: string;
  name: string;
  effectLabel: string;
  rubyCost: number;
  kind: 'profit_mult' | 'speed_mult' | 'auto_upgrader' | 'ruby_magnet' | 'perm_fever';
  value: number;
}

export interface QuestDef {
  id: string;
  title: string;
  rewardGems: number;
  rewardRubies?: number;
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
  rubies: number; // Rare expensive currency for Ruby Cheats & Factory Trading
  prestigeStars: number;
  totalClicks: number;
  playTimeSeconds: number;
  adBoostRemaining: number; // global 2x overdrive seconds
  feverEnergy: number; // 0..100 charge for Mega Fever x5
  feverRemaining: number; // seconds left on Mega Fever x5
  cratesOpened: number;
  nextFreeCrateAt: number;
  autoUpgradeEnabled: boolean;
  purchasedUpgrades: string[];
  rubyUpgrades: string[];
  claimedQuests: string[];
  stations: Record<string, StationProgress>;
  lastSavedAt: number;
}

export interface FactorySnapshot {
  stations: Record<string, StationProgress>;
  purchasedUpgrades: string[];
  prestigeStars: number;
  unlockedCount: number;
  totalLevels: number;
  rubyValuation: number;
}

export interface CrateOutcome {
  kind: 'jackpot' | 'gems' | 'fever' | 'overdrive' | 'ruby';
  label: string;
  detail: string;
  next: TycoonSaveState;
}

export const MILESTONE_LEVELS = [10, 25, 50, 100, 150, 200, 300, 400, 500];

export const STATIONS: StationDef[] = [
  {
    id: 'quarry',
    floorIndex: 0,
    name: 'Базальтовый карьер',
    subtitle: 'Авто-добыча золотой руды и самородков',
    textureKind: 'quarry',
    accentColor: '#f59e0b',
    crateColor: '#fbbf24',
    unlockCost: 0,
    baseCost: 12,
    costGrowth: 1.14,
    baseOutput: 8,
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
    subtitle: 'Авто-сортировка породы и конвейер',
    textureKind: 'iridescent',
    accentColor: '#10b981',
    crateColor: '#34d399',
    unlockCost: 220,
    baseCost: 95,
    costGrowth: 1.15,
    baseOutput: 48,
    cycleSeconds: 2.1,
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
    textureKind: 'foundry',
    accentColor: '#f97316',
    crateColor: '#fb923c',
    unlockCost: 2800,
    baseCost: 980,
    costGrowth: 1.15,
    baseOutput: 340,
    cycleSeconds: 2.7,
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
    subtitle: 'Манипуляторы и точные микрочипы',
    textureKind: 'iridescent',
    accentColor: '#38bdf8',
    crateColor: '#7dd3fc',
    unlockCost: 34000,
    baseCost: 11500,
    costGrowth: 1.15,
    baseOutput: 2600,
    cycleSeconds: 3.3,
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
    baseOutput: 21500,
    cycleSeconds: 3.8,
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
    textureKind: 'foundry',
    accentColor: '#22c55e',
    crateColor: '#4ade80',
    unlockCost: 5500000,
    baseCost: 1850000,
    costGrowth: 1.16,
    baseOutput: 195000,
    cycleSeconds: 4.5,
    managerName: 'Профессор Люмен',
    managerRole: 'Физик-ядерщик',
    managerAvatar: 'svg_quantum',
    managerCost: 14000000,
    managerPerk: 'profit',
    managerPerkLabel: '+45% к мощности ядра',
    boostMultiplier: 4,
  },
  {
    id: 'cryo',
    floorIndex: 6,
    name: 'Крио-лаборатория',
    subtitle: 'Сверхпроводники и жидкий азот',
    textureKind: 'iridescent',
    accentColor: '#06b6d4',
    crateColor: '#67e8f9',
    unlockCost: 68_000_000,
    baseCost: 22_000_000,
    costGrowth: 1.16,
    baseOutput: 1_850_000,
    cycleSeconds: 5.0,
    managerName: 'Крио-Архитектор',
    managerRole: 'Криоинженер',
    managerAvatar: 'cryo',
    managerCost: 160_000_000,
    managerPerk: 'profit',
    managerPerkLabel: '+45% к цене крио-капсул',
    boostMultiplier: 4,
  },
  {
    id: 'plasma',
    floorIndex: 7,
    name: 'Плазменная турбина',
    subtitle: 'Разгон магнитных потоков',
    textureKind: 'foundry',
    accentColor: '#fb7185',
    crateColor: '#fda4af',
    unlockCost: 850_000_000,
    baseCost: 280_000_000,
    costGrowth: 1.16,
    baseOutput: 19_000_000,
    cycleSeconds: 5.4,
    managerName: 'Командор Плазмы',
    managerRole: 'Энерго-офицер',
    managerAvatar: 'plasma',
    managerCost: 2_000_000_000,
    managerPerk: 'speed',
    managerPerkLabel: '+35% к оборотам турбины',
    boostMultiplier: 4,
  },
  {
    id: 'nanoforge',
    floorIndex: 8,
    name: 'Нано-кузница',
    subtitle: 'Атомарная сборка гипер-сплавов',
    textureKind: 'iridescent',
    accentColor: '#2dd4bf',
    crateColor: '#99f6e4',
    unlockCost: 11_000_000_000,
    baseCost: 3_600_000_000,
    costGrowth: 1.16,
    baseOutput: 210_000_000,
    cycleSeconds: 5.8,
    managerName: 'Мастер Нано',
    managerRole: 'Нано-технолог',
    managerAvatar: 'nano',
    managerCost: 26_000_000_000,
    managerPerk: 'discount',
    managerPerkLabel: '-15% цена улучшений цеха',
    boostMultiplier: 5,
  },
  {
    id: 'gravport',
    floorIndex: 9,
    name: 'Грави-порт',
    subtitle: 'Антигравитационные грузовые доки',
    textureKind: 'foundry',
    accentColor: '#818cf8',
    crateColor: '#c7d2fe',
    unlockCost: 150_000_000_000,
    baseCost: 48_000_000_000,
    costGrowth: 1.17,
    baseOutput: 2_500_000_000,
    cycleSeconds: 6.2,
    managerName: 'Шеф Гравитации',
    managerRole: 'Оператор доков',
    managerAvatar: 'gravity',
    managerCost: 350_000_000_000,
    managerPerk: 'speed',
    managerPerkLabel: '+35% к скорости шлюзов',
    boostMultiplier: 5,
  },
  {
    id: 'orbital',
    floorIndex: 10,
    name: 'Орбитальная верфь',
    subtitle: 'Переработка редких астероидов',
    textureKind: 'iridescent',
    accentColor: '#34d399',
    crateColor: '#a7f3d0',
    unlockCost: 2_200_000_000_000,
    baseCost: 720_000_000_000,
    costGrowth: 1.17,
    baseOutput: 32_000_000_000,
    cycleSeconds: 6.6,
    managerName: 'Капитан Орбиты',
    managerRole: 'Командир флота',
    managerAvatar: 'orbital',
    managerCost: 5_000_000_000_000,
    managerPerk: 'profit',
    managerPerkLabel: '+45% к добыче космо-руды',
    boostMultiplier: 5,
  },
  {
    id: 'singularity',
    floorIndex: 11,
    name: 'Ядро Сингулярности',
    subtitle: 'Синтез бесконечной материи',
    textureKind: 'foundry',
    accentColor: '#e879f9',
    crateColor: '#f5d0fe',
    unlockCost: 35_000_000_000_000,
    baseCost: 11_000_000_000_000,
    costGrowth: 1.17,
    baseOutput: 450_000_000_000,
    cycleSeconds: 7.2,
    managerName: 'Владыка Сингулярности',
    managerRole: 'Архимаг материи',
    managerAvatar: 'singularity',
    managerCost: 85_000_000_000_000,
    managerPerk: 'profit',
    managerPerkLabel: '+45% к энергии вселенной',
    boostMultiplier: 6,
  },
];

export const UPGRADES: UpgradeDef[] = [
  {
    id: 'auto_rotors',
    name: 'Титановые роторы',
    effectLabel: 'Все автоматические цеха дают x2 прибыли',
    cost: 180,
    currency: 'cash',
    target: 'all',
    multiplier: 2,
  },
  {
    id: 'quarry_drills',
    name: 'Алмазные буры',
    effectLabel: 'Карьер производит x2 больше руды',
    cost: 520,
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
    effectLabel: 'Глобальный множитель всех цехов x3',
    cost: 680000,
    currency: 'cash',
    target: 'all',
    multiplier: 3,
  },
  {
    id: 'cryo_coolant',
    name: 'Крио-жидкость MK-II',
    effectLabel: 'Крио-лаборатория даёт x3 прибыли',
    cost: 420_000_000,
    currency: 'cash',
    target: 'cryo',
    multiplier: 3,
  },
  {
    id: 'plasma_coils',
    name: 'Магнитные кольца',
    effectLabel: 'Плазменная турбина даёт x3 прибыли',
    cost: 5_200_000_000,
    currency: 'cash',
    target: 'plasma',
    multiplier: 3,
  },
  {
    id: 'nanite_hive',
    name: 'Рой нано-роботов',
    effectLabel: 'Все 12 цехов получают бонус x3',
    cost: 65_000_000_000,
    currency: 'cash',
    target: 'all',
    multiplier: 3,
  },
  {
    id: 'orbital_laser',
    name: 'Орбитальные резаки',
    effectLabel: 'Орбитальная верфь даёт x3.5 добычи',
    cost: 9_500_000_000_000,
    currency: 'cash',
    target: 'orbital',
    multiplier: 3.5,
  },
  {
    id: 'singularity_prism',
    name: 'Призма Сингулярности',
    effectLabel: 'Все цеха работают на x4 мощности',
    cost: 120_000_000_000_000,
    currency: 'cash',
    target: 'all',
    multiplier: 4,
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

export const RUBY_CHEATS: RubyCheatDef[] = [
  {
    id: 'cheat_x10_profit',
    name: 'Золотой Принтер (Чит x10)',
    effectLabel: 'Умножает всю прибыль каждого цеха в 10 раз навсегда',
    rubyCost: 5,
    kind: 'profit_mult',
    value: 10,
  },
  {
    id: 'cheat_turbo_speed',
    name: 'Хроно-ускоритель (x3 скорость)',
    effectLabel: 'Постоянная скорость всех 12 конвейеров x3',
    rubyCost: 7,
    kind: 'speed_mult',
    value: 3,
  },
  {
    id: 'cheat_auto_upgrader',
    name: 'Квантовый Авто-Прокаччик',
    effectLabel: 'Сам автоматически покупает уровни доступных цехов каждые 2.5с',
    rubyCost: 10,
    kind: 'auto_upgrader',
    value: 1,
  },
  {
    id: 'cheat_ruby_magnet',
    name: 'Рубиновый Магнит',
    effectLabel: 'Удваивает шанс и награду в рубинах с дронов и контейнеров',
    rubyCost: 12,
    kind: 'ruby_magnet',
    value: 2,
  },
  {
    id: 'cheat_x25_empire',
    name: 'Императорский Чит-Код (x25)',
    effectLabel: 'Экстремальный множитель x25 ко всей выручке империи',
    rubyCost: 18,
    kind: 'profit_mult',
    value: 25,
  },
  {
    id: 'cheat_perm_fever',
    name: 'Вечная Мега-Лихорадка x5',
    effectLabel: 'Режим Мега-Лихорадки x5 больше никогда не заканчивается',
    rubyCost: 28,
    kind: 'perm_fever',
    value: 5,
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
    id: 'q_unlock_cryo',
    title: 'Открыть 7-й этаж: Крио-лаборатория',
    rewardGems: 25,
    rewardRubies: 1,
    check: (s) => ({ current: s.stations.cryo?.unlocked ? 1 : 0, target: 1 }),
  },
  {
    id: 'q_lifetime_1m',
    title: 'Заработать 1M ₽ за карьеру',
    rewardGems: 25,
    rewardRubies: 1,
    check: (s) => ({ current: Math.min(1_000_000, Math.floor(s.lifetimeCash)), target: 1_000_000 }),
  },
  {
    id: 'q_crates_3',
    title: 'Открыть 3 Контейнера Удачи',
    rewardGems: 20,
    check: (s) => ({ current: Math.min(3, s.cratesOpened), target: 3 }),
  },
  {
    id: 'q_unlock_singularity',
    title: 'Открыть 12-й этаж: Ядро Сингулярности',
    rewardGems: 60,
    rewardRubies: 3,
    check: (s) => ({ current: s.stations.singularity?.unlocked ? 1 : 0, target: 1 }),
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
    rubies: 0,
    prestigeStars: 0,
    totalClicks: 0,
    playTimeSeconds: 0,
    adBoostRemaining: 0,
    feverEnergy: 0,
    feverRemaining: 0,
    cratesOpened: 0,
    nextFreeCrateAt: now,
    autoUpgradeEnabled: true,
    purchasedUpgrades: [],
    rubyUpgrades: [],
    claimedQuests: [],
    stations,
    lastSavedAt: now,
  };
}

const COMPACT_SUFFIXES = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd'];

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value < 1000) return String(Math.floor(value));
  let idx = 0;
  let scaled = value;
  while (scaled >= 1000 && idx < COMPACT_SUFFIXES.length - 1) {
    scaled /= 1000;
    idx += 1;
  }
  const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  return `${scaled.toFixed(decimals)}${COMPACT_SUFFIXES[idx]}`;
}

export function formatMultiplier(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '1.00';
  if (value < 1000) return value.toFixed(2);
  let idx = 0;
  let scaled = value;
  while (scaled >= 1000 && idx < COMPACT_SUFFIXES.length - 1) {
    scaled /= 1000;
    idx += 1;
  }
  const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  return `${scaled.toFixed(decimals)}${COMPACT_SUFFIXES[idx]}`;
}

export function formatRubies(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  const rounded = Math.round(value * 1000) / 1000;
  if (rounded === 0) return '0';
  if (rounded >= 1000) return formatCompactNumber(rounded);
  if (Math.abs(rounded - Math.round(rounded)) < 0.0005) {
    return String(Math.round(rounded));
  }
  return rounded.toFixed(3);
}

export function formatMoney(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '0 ₽';
  if (value < 1000) return `${Math.floor(value)} ₽`;
  return `${formatCompactNumber(value)} ₽`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}ч ${String(m).padStart(2, '0')}м`;
  return m > 0 ? `${m}м ${String(rem).padStart(2, '0')}с` : `${rem}с`;
}

export interface TycoonRankInfo {
  title: string;
  tier: number;
  bonusPercent: number;
  nextHint: string;
}

export function getTycoonRank(state: TycoonSaveState): TycoonRankInfo {
  const unlocked = Object.values(state.stations).filter((s) => s.unlocked).length;
  const stars = state.prestigeStars;
  if (unlocked >= 12 || stars >= 5000) {
    return { title: 'Повелитель 4D-Сингулярности', tier: 5, bonusPercent: 100, nextHint: 'Максимальный ранг!' };
  }
  if (unlocked >= 9 || stars >= 500) {
    return { title: 'Кибер-Барон', tier: 4, bonusPercent: 60, nextHint: '12 цехов или 5K ★' };
  }
  if (unlocked >= 6 || stars >= 50) {
    return { title: 'Архи-Магнат', tier: 3, bonusPercent: 35, nextHint: '9 цехов или 500 ★' };
  }
  if (unlocked >= 4 || stars >= 5) {
    return { title: 'Директор Завода', tier: 2, bonusPercent: 20, nextHint: '6 цехов или 50 ★' };
  }
  if (unlocked >= 2 || (state.stations.quarry?.level ?? 1) >= 15) {
    return { title: 'Инженер Смены', tier: 1, bonusPercent: 10, nextHint: '4 цеха или 5 ★' };
  }
  return { title: 'Стажёр', tier: 0, bonusPercent: 0, nextHint: 'Открой 2-й цех или ур. 15' };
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

export function getRubyProfitMultiplier(state: TycoonSaveState): number {
  let mult = 1;
  for (const rid of state.rubyUpgrades) {
    const def = RUBY_CHEATS.find((r) => r.id === rid);
    if (def && def.kind === 'profit_mult') {
      mult *= def.value;
    }
  }
  return mult;
}

export function getRubySpeedMultiplier(state: TycoonSaveState): number {
  let mult = 1;
  for (const rid of state.rubyUpgrades) {
    const def = RUBY_CHEATS.find((r) => r.id === rid);
    if (def && def.kind === 'speed_mult') {
      mult *= def.value;
    }
  }
  return mult;
}

export function roundRubies(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 1000) / 1000;
}

export type FactoryEventKind = 'ruby_meteor' | 'core_overheat' | 'gold_vein' | 'quantum_surge';

export interface ActiveFactoryEvent {
  id: string;
  kind: FactoryEventKind;
  title: string;
  subtitle: string;
  clicksDone: number;
  clicksRequired: number;
  expiresAt: number;
}

export function rollFactoryLiveEvent(now = Date.now(), seed = Math.random()): ActiveFactoryEvent {
  const id = `ev_${now}_${Math.floor(seed * 10000)}`;
  if (seed < 0.30) {
    return {
      id,
      kind: 'ruby_meteor',
      title: 'Метеорит Рубинов 4D!',
      subtitle: 'Тапай, чтобы расколоть и забрать ♦',
      clicksDone: 0,
      clicksRequired: 6,
      expiresAt: now + 14_000,
    };
  }
  if (seed < 0.58) {
    return {
      id,
      kind: 'core_overheat',
      title: 'Стабилизация 4D-Ядра!',
      subtitle: 'Ускорение x2 + Кристаллы 💎',
      clicksDone: 0,
      clicksRequired: 5,
      expiresAt: now + 13_000,
    };
  }
  if (seed < 0.82) {
    return {
      id,
      kind: 'gold_vein',
      title: 'Квантовая Золотая Жила!',
      subtitle: 'Мощный выброс монет и +3 💎',
      clicksDone: 0,
      clicksRequired: 1,
      expiresAt: now + 12_000,
    };
  }
  return {
    id,
    kind: 'quantum_surge',
    title: 'Импульс 4-го измерения!',
    subtitle: '+0.015 ♦ и заряд Лихорадки x5',
    clicksDone: 0,
    clicksRequired: 3,
    expiresAt: now + 13_000,
  };
}

export function getGlobalCashMultiplier(state: TycoonSaveState): number {
  const rank = getTycoonRank(state);
  let mult =
    getPrestigeMultiplier(state.prestigeStars) *
    getRubyProfitMultiplier(state) *
    (1 + rank.bonusPercent / 100);
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (upg && upg.target === 'all') {
      mult *= upg.multiplier;
    }
  }
  if (state.adBoostRemaining > 0) {
    mult *= 2;
  }
  if (state.feverRemaining > 0 || state.rubyUpgrades.includes('cheat_perm_fever')) {
    mult *= 5;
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

export function getStationEffectiveCycleSeconds(
  def: StationDef,
  prog: StationProgress,
  state?: Pick<TycoonSaveState, 'rubyUpgrades'>,
): number {
  // Upgrading a workshop increases BOTH profit AND production speed
  const levelSpeedBonus = 1 + Math.min(4.5, Math.sqrt(Math.max(0, prog.level - 1)) * 0.14);
  let speedMult = levelSpeedBonus;
  if (prog.hasManager && def.managerPerk === 'speed') {
    speedMult *= 1.35;
  }
  if (prog.boostRemaining > 0) {
    speedMult *= 1.6;
  }
  if (state) {
    speedMult *= getRubySpeedMultiplier({ rubyUpgrades: state.rubyUpgrades } as TycoonSaveState);
  }
  return Math.max(0.12, def.cycleSeconds / speedMult);
}

export function getStationIncomePerSec(def: StationDef, state: TycoonSaveState): number {
  const prog = state.stations[def.id];
  if (!prog || !prog.unlocked || prog.level <= 0) return 0;
  const output = getStationCycleOutput(def, state);
  const sec = getStationEffectiveCycleSeconds(def, prog, state);
  return output / sec;
}

// V3.0: Every unlocked workshop runs automatically without clicking!
export function getTotalAutoIncomePerSec(state: TycoonSaveState): number {
  let sum = 0;
  for (const def of STATIONS) {
    const prog = state.stations[def.id];
    if (prog?.unlocked && prog.level > 0) {
      sum += getStationIncomePerSec(def, state);
    }
  }
  return sum;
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
    const cycleSec = getStationEffectiveCycleSeconds(def, cur, state);
    let progress = cur.cycleProgress + dt / cycleSec;

    if (progress >= 1) {
      const cycles = Math.floor(progress);
      const payout = getStationCycleOutput(def, state) * cycles;
      earned += payout;
      completedStationIds.push(def.id);
      progress = progress - cycles;
    }

    nextStations[def.id] = {
      ...cur,
      cycleProgress: progress,
      boostRemaining,
      boostCooldown,
    };
  }

  const permFever = state.rubyUpgrades.includes('cheat_perm_fever');
  const nextFeverRemaining = permFever
    ? Math.max(state.feverRemaining, 20)
    : Math.max(0, state.feverRemaining - dt);
  const nextFeverEnergy =
    nextFeverRemaining > 0
      ? state.feverEnergy
      : Math.min(100, state.feverEnergy + dt * 2.2);

  return {
    earned,
    completedStationIds,
    next: {
      ...state,
      cash: state.cash + earned,
      lifetimeCash: state.lifetimeCash + earned,
      playTimeSeconds: state.playTimeSeconds + dt,
      adBoostRemaining: Math.max(0, state.adBoostRemaining - dt),
      feverRemaining: nextFeverRemaining,
      feverEnergy: nextFeverEnergy,
      stations: nextStations,
    },
  };
}

// Ruby Cheat Auto-Upgrader: buys +1 on the cheapest affordable unlocked station (or unlocks next floor)
export function applyAutoUpgradeTick(state: TycoonSaveState): {
  next: TycoonSaveState;
  upgradedStationId: string | null;
} {
  if (!state.autoUpgradeEnabled || !state.rubyUpgrades.includes('cheat_auto_upgrader')) {
    return { next: state, upgradedStationId: null };
  }

  // First try unlocking the next floor if affordable
  for (const def of STATIONS) {
    const prog = state.stations[def.id];
    if (prog && !prog.unlocked && state.cash >= def.unlockCost) {
      return {
        upgradedStationId: def.id,
        next: {
          ...state,
          cash: state.cash - def.unlockCost,
          stations: {
            ...state.stations,
            [def.id]: {
              ...prog,
              unlocked: true,
              level: 1,
              cycleProgress: 0,
            },
          },
        },
      };
    }
  }

  // Otherwise pick the cheapest affordable +1 upgrade across unlocked stations
  let bestDef: StationDef | null = null;
  let bestCost = Infinity;
  for (const def of STATIONS) {
    const prog = state.stations[def.id];
    if (!prog?.unlocked) continue;
    const cost = calcUpgradeCost(def, prog.level, 1, getStationDiscount(def, prog));
    if (state.cash >= cost && cost < bestCost) {
      bestCost = cost;
      bestDef = def;
    }
  }

  if (!bestDef) return { next: state, upgradedStationId: null };
  const cur = state.stations[bestDef.id];
  return {
    upgradedStationId: bestDef.id,
    next: {
      ...state,
      cash: state.cash - bestCost,
      stations: {
        ...state.stations,
        [bestDef.id]: {
          ...cur,
          level: cur.level + 1,
        },
      },
    },
  };
}

export function calcOfflineEarnings(state: TycoonSaveState, now = Date.now()): {
  secondsAway: number;
  earned: number;
} {
  const elapsedSec = Math.max(0, (now - state.lastSavedAt) / 1000);
  if (elapsedSec < 15) return { secondsAway: 0, earned: 0 };
  const cappedSec = Math.min(elapsedSec, 8 * 3600);
  const autoPerSec = getTotalAutoIncomePerSec(state);
  const earned = Math.floor(autoPerSec * cappedSec * 0.75);
  return { secondsAway: Math.floor(elapsedSec), earned };
}

export const PRESTIGE_RUBY_REWARD = 0.03;

export function performPrestigeReset(state: TycoonSaveState, now = Date.now()): TycoonSaveState {
  const gainedStars = calcPendingPrestigeStars(state.lifetimeCash, state.prestigeStars);
  if (gainedStars <= 0) return state;
  const fresh = createInitialSaveState(now);
  return {
    ...fresh,
    gems: state.gems + 10,
    rubies: Math.round((state.rubies + PRESTIGE_RUBY_REWARD) * 1000) / 1000,
    prestigeStars: state.prestigeStars + gainedStars,
    lifetimeCash: state.lifetimeCash,
    playTimeSeconds: state.playTimeSeconds,
    rubyUpgrades: state.rubyUpgrades,
    autoUpgradeEnabled: state.autoUpgradeEnabled,
    claimedQuests: state.claimedQuests,
    cratesOpened: state.cratesOpened,
    totalClicks: state.totalClicks,
  };
}

export function calcDroneReward(
  state: TycoonSaveState,
  rubyRoll?: number,
): { cash: number; gems: number; rubies: number } {
  const autoPerSec = getTotalAutoIncomePerSec(state);
  let bestFloorCycle = 0;
  for (const def of STATIONS) {
    const out = getStationCycleOutput(def, state);
    if (out > bestFloorCycle) bestFloorCycle = out;
  }
  const cash = Math.max(90, Math.floor(Math.max(autoPerSec * 16, bestFloorCycle * 4)));
  const hasMagnet = state.rubyUpgrades.includes('cheat_ruby_magnet');
  const roll = rubyRoll !== undefined ? rubyRoll : Math.random();
  const rubies = roll < (hasMagnet ? 0.5 : 0.25) ? (hasMagnet ? 2 : 1) : 0;
  return { cash, gems: 2, rubies };
}

export function addFeverEnergy(state: TycoonSaveState, delta: number): TycoonSaveState {
  if (state.feverRemaining > 0) return state;
  return {
    ...state,
    feverEnergy: Math.min(100, Math.max(0, state.feverEnergy + delta)),
  };
}

export function activateMegaFever(state: TycoonSaveState): TycoonSaveState {
  if (state.feverEnergy < 100 || state.feverRemaining > 0) return state;
  return {
    ...state,
    feverEnergy: 0,
    feverRemaining: 20,
  };
}

export function openLuckyCrate(
  state: TycoonSaveState,
  now = Date.now(),
  rollSeed?: number,
): CrateOutcome | null {
  const isFree = now >= state.nextFreeCrateAt;
  const gemCost = isFree ? 0 : 5;
  if (state.gems < gemCost) return null;

  const roll = rollSeed !== undefined ? rollSeed : Math.random();
  const hasMagnet = state.rubyUpgrades.includes('cheat_ruby_magnet');
  const baseNext: TycoonSaveState = {
    ...state,
    gems: state.gems - gemCost,
    cratesOpened: state.cratesOpened + 1,
    nextFreeCrateAt: isFree ? now + 90_000 : state.nextFreeCrateAt,
  };

  if (roll < 0.30) {
    const autoPerSec = getTotalAutoIncomePerSec(state);
    let bestFloor = 0;
    for (const def of STATIONS) {
      const out = getStationCycleOutput(def, state);
      if (out > bestFloor) bestFloor = out;
    }
    const jackpot = Math.max(500, Math.floor(autoPerSec * 35 + bestFloor * 10));
    return {
      kind: 'jackpot',
      label: 'Мега-Джекпот!',
      detail: `+${formatMoney(jackpot)}`,
      next: {
        ...baseNext,
        cash: baseNext.cash + jackpot,
        lifetimeCash: baseNext.lifetimeCash + jackpot,
      },
    };
  }

  if (roll < 0.56) {
    const gemDrop = 10;
    return {
      kind: 'gems',
      label: 'Кристальный тайник!',
      detail: `+${gemDrop} 💎`,
      next: {
        ...baseNext,
        gems: baseNext.gems + gemDrop,
      },
    };
  }

  if (roll < 0.72) {
    const rubyDrop = hasMagnet ? 2 : 1;
    return {
      kind: 'ruby',
      label: 'Редкий Рубин!',
      detail: `+${rubyDrop} ♦`,
      next: {
        ...baseNext,
        rubies: roundRubies(baseNext.rubies + rubyDrop),
      },
    };
  }

  if (roll < 0.87) {
    return {
      kind: 'fever',
      label: 'Мега-Лихорадка x5!',
      detail: '20с супер-режима x5',
      next: {
        ...baseNext,
        feverEnergy: 0,
        feverRemaining: Math.max(baseNext.feverRemaining, 20),
      },
    };
  }

  return {
    kind: 'overdrive',
    label: 'Турбо-смена x2!',
    detail: '+3 мин ускорения x2',
    next: {
      ...baseNext,
      adBoostRemaining: Math.min(600, baseNext.adBoostRemaining + 180),
    },
  };
}

export function buildFactorySnapshot(state: TycoonSaveState): FactorySnapshot {
  let unlockedCount = 0;
  let totalLevels = 0;
  const cleanStations: Record<string, StationProgress> = {};
  for (const def of STATIONS) {
    const st = state.stations[def.id] ?? {
      unlocked: def.floorIndex === 0,
      level: def.floorIndex === 0 ? 1 : 0,
      hasManager: false,
      cycleProgress: 0,
      boostRemaining: 0,
      boostCooldown: 0,
    };
    if (st.unlocked) {
      unlockedCount += 1;
      totalLevels += st.level;
    }
    cleanStations[def.id] = { ...st };
  }
  const rubyValuation = Math.max(
    1,
    Math.round(unlockedCount * 1.5 + totalLevels * 0.08 + state.prestigeStars * 0.5),
  );
  return {
    stations: cleanStations,
    purchasedUpgrades: [...state.purchasedUpgrades],
    prestigeStars: state.prestigeStars,
    unlockedCount,
    totalLevels,
    rubyValuation,
  };
}

export function applyFactorySnapshotToState(
  target: TycoonSaveState,
  snapshot: FactorySnapshot,
  rubyDelta: number,
): TycoonSaveState {
  const nextStations: Record<string, StationProgress> = {};
  for (const def of STATIONS) {
    const incoming = snapshot.stations[def.id];
    nextStations[def.id] = incoming
      ? {
          unlocked: Boolean(incoming.unlocked),
          level: Math.max(0, Math.floor(incoming.level)),
          hasManager: Boolean(incoming.hasManager),
          cycleProgress: 0,
          boostRemaining: 0,
          boostCooldown: 0,
        }
      : {
          unlocked: def.floorIndex === 0,
          level: def.floorIndex === 0 ? 1 : 0,
          hasManager: false,
          cycleProgress: 0,
          boostRemaining: 0,
          boostCooldown: 0,
        };
  }
  return {
    ...target,
    rubies: Math.round(Math.max(0, target.rubies + rubyDelta) * 1000) / 1000,
    prestigeStars: Math.max(target.prestigeStars, snapshot.prestigeStars),
    purchasedUpgrades: Array.from(new Set(snapshot.purchasedUpgrades)).slice(0, 48),
    stations: nextStations,
    lastSavedAt: Date.now(),
  };
}
