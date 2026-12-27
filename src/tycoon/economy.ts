export type BuyMode = 1 | 10 | 100 | 'max';
export type GraphicsQuality = 'low' | 'medium' | 'ultra' | 'realistic';
export type FpsLimit = 60 | 120 | 240;

export interface RealisticSettings {
  graphics: boolean;  // HD текстуры, металлические фаски и детализация
  particles: boolean; // Снег, искры, пар и частицы
  shadows: boolean;   // Глубокие тени и объём
  effects: boolean;   // Лучи света, свечение гирлянд, блики
  shimmer: boolean;   // Переливы и радужные отражения
}

export const DEFAULT_REALISTIC_SETTINGS: RealisticSettings = {
  graphics: true,
  particles: true,
  shadows: true,
  effects: true,
  shimmer: true,
};

export function getPresetRealisticSettings(quality: GraphicsQuality): RealisticSettings {
  switch (quality) {
    case 'low':
      return { graphics: false, particles: false, shadows: false, effects: false, shimmer: false };
    case 'medium':
      return { graphics: true, particles: true, shadows: false, effects: false, shimmer: false };
    case 'ultra':
      return { graphics: true, particles: true, shadows: true, effects: true, shimmer: false };
    case 'realistic':
    default:
      return { graphics: true, particles: true, shadows: true, effects: true, shimmer: true };
  }
}

export type ThemeBackgroundId =
  | 'christmas'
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
    id: 'christmas',
    label: '🎄 Рождественская ночь',
    category: 'animated',
    desc: 'Северное сияние, заснеженные ели, гирлянды и снегопад',
    fogHex: 0x071a18,
    skyHex: 0x0b2530,
  },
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
    label: 'Космос',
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

export type UpgradeEffectKind =
  | 'profit_mult'
  | 'speed_mult'
  | 'discount'
  | 'power_save'
  | 'power_boost'
  | 'tax_cut'
  | 'fever_charge'
  | 'upgrade_all';

export interface UpgradeDef {
  id: string;
  name: string;
  effectLabel: string;
  cost: number;
  currency: 'cash' | 'gems';
  target: 'all' | string;
  multiplier: number;
  kind?: UpgradeEffectKind;
}

export interface RubyCheatDef {
  id: string;
  name: string;
  effectLabel: string;
  rubyCost: number;
  kind: 'profit_mult' | 'speed_mult' | 'auto_upgrader' | 'crystal_magnet' | 'fever_boost';
  value: number;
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
  rubies: number; // STRICTLY earned from Prestige resets ONLY
  prestigeStars: number;
  totalClicks: number;
  playTimeSeconds: number;
  adBoostRemaining: number; // global 2x overdrive seconds
  feverEnergy: number; // 0..100 charge for Mega Fever x5
  feverRemaining: number; // seconds left on Mega Fever x5
  cratesOpened: number;
  nextFreeCrateAt: number;
  autoUpgradeEnabled: boolean;
  taxOwed: number; // State factory tax owed
  taxCycleSeconds: number; // Seconds since last tax payment
  taxPaidCount: number; // Total times player paid factory tax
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
  kind: 'jackpot' | 'gems' | 'fever' | 'overdrive';
  label: string;
  detail: string;
  next: TycoonSaveState;
}

export const MILESTONE_LEVELS = [10, 25, 50, 100, 150, 200, 300, 400, 500];
export const PRESTIGE_RUBY_REWARD = 0.03;
export const FACTORY_TAX_RATE = 0.06; // 6% of produced revenue accrues as state tax
export const TAX_CLEAN_BONUS_SECONDS = 60;
export const TAX_PENALTY_SECONDS = 600; // 10 min online overdue penalty (-15%)
export const TAX_FORECLOSURE_SECONDS = 30 * 24 * 3600; // 30 days ONLINE = factory wiped!

const BASE_STATIONS: StationDef[] = [
  {
    id: 'quarry',
    floorIndex: 0,
    name: 'Базальтовый карьер',
    subtitle: 'Добыча золотой руды и самородков',
    textureKind: 'quarry',
    accentColor: '#f59e0b',
    crateColor: '#fbbf24',
    unlockCost: 0,
    baseCost: 0.25,
    costGrowth: 1.15,
    baseOutput: 0.01,
    cycleSeconds: 1.8,
    managerName: 'Петрович',
    managerRole: 'Главный инженер',
    managerAvatar: 'chief',
    managerCost: 2.5,
    managerPerk: 'speed',
    managerPerkLabel: '+35% к скорости добычи',
    boostMultiplier: 3,
  },
  {
    id: 'crusher',
    floorIndex: 1,
    name: 'Дробильный цех',
    subtitle: 'Сортировка породы и конвейер',
    textureKind: 'iridescent',
    accentColor: '#10b981',
    crateColor: '#34d399',
    unlockCost: 18,
    baseCost: 4.5,
    costGrowth: 1.16,
    baseOutput: 0.14,
    cycleSeconds: 2.4,
    managerName: 'Алина Вектор',
    managerRole: 'Глава логистики',
    managerAvatar: 'logistics',
    managerCost: 42,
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
    unlockCost: 240,
    baseCost: 58,
    costGrowth: 1.16,
    baseOutput: 1.25,
    cycleSeconds: 3.1,
    managerName: 'Мастер Титан',
    managerRole: 'Металлург',
    managerAvatar: 'svg_smelter',
    managerCost: 540,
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
    unlockCost: 3400,
    baseCost: 780,
    costGrowth: 1.17,
    baseOutput: 12,
    cycleSeconds: 3.8,
    managerName: 'Доктор Кибер',
    managerRole: 'Робототехник',
    managerAvatar: 'svg_robo',
    managerCost: 7800,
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
    unlockCost: 48000,
    baseCost: 11000,
    costGrowth: 1.17,
    baseOutput: 135,
    cycleSeconds: 4.3,
    managerName: 'Капитан Скай',
    managerRole: 'Авиа-диспетчер',
    managerAvatar: 'svg_drone',
    managerCost: 105000,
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
    unlockCost: 680000,
    baseCost: 165000,
    costGrowth: 1.17,
    baseOutput: 1550,
    cycleSeconds: 4.9,
    managerName: 'Профессор Люмен',
    managerRole: 'Физик-ядерщик',
    managerAvatar: 'svg_quantum',
    managerCost: 1450000,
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

// 38 additional workshops (floors 12..49) -> total 50 workshops & 50 managers!
const EXTRA_WORKSHOP_SPECS: Array<{
  id: string;
  name: string;
  subtitle: string;
  managerName: string;
  managerRole: string;
  textureKind: StationTextureKind;
  accentColor: string;
  crateColor: string;
}> = [
  { id: 'granite_deep', name: 'Гранитный разлом', subtitle: 'Глубинная резка плит и кварца', managerName: 'Игорь Скалов', managerRole: 'Горный мастер', textureKind: 'quarry', accentColor: '#d97706', crateColor: '#fcd34d' },
  { id: 'copper_shaft', name: 'Медная шахта', subtitle: 'Высоковольтные кабели и жилы', managerName: 'Ольга Рудная', managerRole: 'Инженер бурения', textureKind: 'quarry', accentColor: '#ea580c', crateColor: '#fdba74' },
  { id: 'silver_vein', name: 'Серебряная жила', subtitle: 'Промышленное серебро и оптика', managerName: 'Виктор Блиск', managerRole: 'Геолог', textureKind: 'concrete', accentColor: '#cbd5e1', crateColor: '#f1f5f9' },
  { id: 'titanium_pit', name: 'Титановый карьер', subtitle: 'Сверхлёгкие сплавы для ракет', managerName: 'Максим Твёрдый', managerRole: 'Старший прораб', textureKind: 'quarry', accentColor: '#64748b', crateColor: '#94a3b8' },
  { id: 'frost_foundry', name: 'Северная кузня', subtitle: 'Ковка на морозном пару', managerName: 'Дед Морозко', managerRole: 'Кузнец зимы', textureKind: 'foundry', accentColor: '#38bdf8', crateColor: '#bae6fd' },
  { id: 'elf_workshop', name: 'Мастерская подарков', subtitle: 'Рождественская сборка сувениров', managerName: 'Эльф Тинкер', managerRole: 'Мастер игрушек', textureKind: 'iridescent', accentColor: '#ef4444', crateColor: '#fca5a5' },
  { id: 'tinsel_mill', name: 'Цех мишуры и шаров', subtitle: 'Стеклянные ёлочные украшения', managerName: 'Снегурочка Аня', managerRole: 'Дизайнер сезона', textureKind: 'iridescent', accentColor: '#16a34a', crateColor: '#86efac' },
  { id: 'candy_press', name: 'Карамельный пресс', subtitle: 'Линия мятных тростей и сладостей', managerName: 'Борис Сладков', managerRole: 'Технолог', textureKind: 'concrete', accentColor: '#ec4899', crateColor: '#f9a8d4' },
  { id: 'garland_lab', name: 'Фабрика гирлянд', subtitle: 'Светодиодные неоновые нити', managerName: 'Светлана Лучик', managerRole: 'Светотехник', textureKind: 'iridescent', accentColor: '#eab308', crateColor: '#fef08a' },
  { id: 'amber_drill', name: 'Янтарный бур', subtitle: 'Ископаемая смола и кристаллы', managerName: 'Андрей Кварц', managerRole: 'Бригадир', textureKind: 'quarry', accentColor: '#f59e0b', crateColor: '#fde68a' },
  { id: 'cobalt_mine', name: 'Кобальтовый ствол', subtitle: 'Элементы для мега-батарей', managerName: 'Нина Вольт', managerRole: 'Электрохимик', textureKind: 'concrete', accentColor: '#2563eb', crateColor: '#93c5fd' },
  { id: 'lithium_basin', name: 'Литиевый бассейн', subtitle: 'Высокоёмкие энергоячейки', managerName: 'Павел Заряд', managerRole: 'Аккумуляторщик', textureKind: 'iridescent', accentColor: '#0ea5e9', crateColor: '#7dd3fc' },
  { id: 'diamond_core', name: 'Алмазная штольня', subtitle: 'Технические алмазы и лазеры', managerName: 'Галина Грань', managerRole: 'Геммолог', textureKind: 'quarry', accentColor: '#67e8f9', crateColor: '#cffafe' },
  { id: 'uranium_vault', name: 'Изотопный бункер', subtitle: 'Изотопы для чистых генераторов', managerName: 'Степан Атом', managerRole: 'Дозиметрист', textureKind: 'foundry', accentColor: '#84cc16', crateColor: '#d9f99d' },
  { id: 'graphite_press', name: 'Графеновый завод', subtitle: 'Моноатомные углеродные листы', managerName: 'Кирилл Углов', managerRole: 'Материаловед', textureKind: 'concrete', accentColor: '#475569', crateColor: '#cbd5e1' },
  { id: 'fiber_tower', name: 'Волоконная башня', subtitle: 'Магистральная квантовая оптика', managerName: 'Дарья Спираль', managerRole: 'Связист', textureKind: 'iridescent', accentColor: '#8b5cf6', crateColor: '#ddd6fe' },
  { id: 'magma_tap', name: 'Магматическая скважина', subtitle: 'Геотермальное тепло ядра Земли', managerName: 'Роман Вулкан', managerRole: 'Термоинженер', textureKind: 'foundry', accentColor: '#dc2626', crateColor: '#fca5a5' },
  { id: 'ice_turbine', name: 'Арктическая турбина', subtitle: 'Снегогенерация и холод-поток', managerName: 'Юрий Вьюга', managerRole: 'Полярник', textureKind: 'iridescent', accentColor: '#0284c7', crateColor: '#bae6fd' },
  { id: 'emerald_cut', name: 'Изумрудный карьер', subtitle: 'Редкие зелёные минералы', managerName: 'Вера Самоцвет', managerRole: 'Шлифовальщик', textureKind: 'quarry', accentColor: '#059669', crateColor: '#6ee7b7' },
  { id: 'sapphire_mill', name: 'Сапфировая фабрика', subtitle: 'Кристаллы для экранов и линз', managerName: 'Тимур Синий', managerRole: 'Оптик', textureKind: 'iridescent', accentColor: '#4f46e5', crateColor: '#a5b4fc' },
  { id: 'meteor_dock', name: 'Метеоритный док', subtitle: 'Переработка космического железа', managerName: 'Артем Комета', managerRole: 'Астро-шахтёр', textureKind: 'concrete', accentColor: '#7c3aed', crateColor: '#c4b5fd' },
  { id: 'lunar_silo', name: 'Лунный экстрактор', subtitle: 'Добыча гелия-3 и реголита', managerName: 'Елена Селена', managerRole: 'Пилот ровера', textureKind: 'quarry', accentColor: '#94a3b8', crateColor: '#e2e8f0' },
  { id: 'mars_smelter', name: 'Марсианский цех', subtitle: 'Выплавка красного титана', managerName: 'Глеб Арес', managerRole: 'Колонист', textureKind: 'foundry', accentColor: '#c2410c', crateColor: '#fdba74' },
  { id: 'asteroid_belt', name: 'Пояс астероидов', subtitle: 'Автоматические захваты скал', managerName: 'София Орбит', managerRole: 'Диспетчер пояса', textureKind: 'concrete', accentColor: '#6366f1', crateColor: '#c7d2fe' },
  { id: 'solar_sail', name: 'Солнечный коллектор', subtitle: 'Концентраторы звёздного света', managerName: 'Лев Гелиос', managerRole: 'Гелио-инженер', textureKind: 'foundry', accentColor: '#f59e0b', crateColor: '#fef08a' },
  { id: 'aurora_condenser', name: 'Конденсатор сияния', subtitle: 'Энергия северного сияния', managerName: 'Марина Полюс', managerRole: 'Метеоролог', textureKind: 'iridescent', accentColor: '#14b8a6', crateColor: '#99f6e4' },
  { id: 'neon_bakery', name: 'Имбирная мануфактура', subtitle: 'Новогодние пряники для всей страны', managerName: 'Василиса Пряня', managerRole: 'Шеф-пекарь', textureKind: 'concrete', accentColor: '#b45309', crateColor: '#fde68a' },
  { id: 'sleigh_hangar', name: 'Ангар северных саней', subtitle: 'Турбо-логистика зимних доставок', managerName: 'Николай Санта', managerRole: 'Главный курьер', textureKind: 'foundry', accentColor: '#b91c1c', crateColor: '#fecaca' },
  { id: 'tachyon_loom', name: 'Тахионный ткач', subtitle: 'Сверхсветовая передача сырья', managerName: 'Денис Поток', managerRole: 'Квантовый гик', textureKind: 'iridescent', accentColor: '#06b6d4', crateColor: '#a5f3fc' },
  { id: 'dark_matter_pit', name: 'Шахта тёмной материи', subtitle: 'Стабилизация невидимых частиц', managerName: 'Антон Пустота', managerRole: 'Теоретик', textureKind: 'quarry', accentColor: '#581c87', crateColor: '#d8b4fe' },
  { id: 'neutron_press', name: 'Нейтронный пресс', subtitle: 'Сжатие сверхплотных слитков', managerName: 'Михаил Гравий', managerRole: 'Пресс-мастер', textureKind: 'foundry', accentColor: '#3b82f6', crateColor: '#bfdbfe' },
  { id: 'pulsar_beacon', name: 'Пульсарный маяк', subtitle: 'Сбор радио-импульсов звёзд', managerName: 'Зоя Сигнал', managerRole: 'Радиофизик', textureKind: 'iridescent', accentColor: '#f43f5e', crateColor: '#fecdd3' },
  { id: 'warp_foundry', name: 'Варп-литейная', subtitle: 'Ковка деталей сквозь пространство', managerName: 'Егор Прыжок', managerRole: 'Навигатор', textureKind: 'foundry', accentColor: '#a855f7', crateColor: '#e9d5ff' },
  { id: 'chrono_vault', name: 'Хроно-хранилище', subtitle: 'Ускорение времени на складе', managerName: 'Тамара Минута', managerRole: 'Хранитель времени', textureKind: 'concrete', accentColor: '#0d9488', crateColor: '#5eead4' },
  { id: 'star_forge', name: 'Звёздная кузня', subtitle: 'Синтез тяжёлых элементов', managerName: 'Илья Сириус', managerRole: 'Астро-кузнец', textureKind: 'foundry', accentColor: '#eab308', crateColor: '#fef9c3' },
  { id: 'galaxy_port', name: 'Галактический порт', subtitle: 'Торговые караваны созвездий', managerName: 'Настя Галакси', managerRole: 'Капитан порта', textureKind: 'concrete', accentColor: '#22c55e', crateColor: '#bbf7d0' },
  { id: 'omega_mine', name: 'Карьер Омега', subtitle: 'Финальный ресурс мироздания', managerName: 'Влад Омега', managerRole: 'Гранд-инженер', textureKind: 'quarry', accentColor: '#f97316', crateColor: '#fed7aa' },
  { id: 'genesis_crown', name: 'Корона Завода', subtitle: 'Вершина всей индустриальной империи', managerName: 'Император Мороз', managerRole: 'Верховный управляющий', textureKind: 'iridescent', accentColor: '#facc15', crateColor: '#fef08a' },
];

const AVATAR_CYCLE: ManagerAvatarId[] = [
  'chief',
  'logistics',
  'svg_smelter',
  'svg_robo',
  'svg_drone',
  'svg_quantum',
  'cryo',
  'plasma',
  'nano',
  'gravity',
  'orbital',
  'singularity',
];

const PERK_CYCLE: Array<{ perk: 'speed' | 'discount' | 'profit'; label: string }> = [
  { perk: 'speed', label: '+35% к скорости цеха' },
  { perk: 'discount', label: '-15% цена улучшений цеха' },
  { perk: 'profit', label: '+45% к выручке цеха' },
];

function buildAllStations(): StationDef[] {
  const list: StationDef[] = [...BASE_STATIONS];
  const lastBase = BASE_STATIONS[BASE_STATIONS.length - 1];
  let prevUnlock = lastBase.unlockCost;
  let prevBaseCost = lastBase.baseCost;
  let prevOutput = lastBase.baseOutput;
  let prevManagerCost = lastBase.managerCost;

  for (let i = 0; i < EXTRA_WORKSHOP_SPECS.length; i++) {
    const spec = EXTRA_WORKSHOP_SPECS[i];
    const floorIndex = BASE_STATIONS.length + i;
    prevUnlock = Math.round(prevUnlock * 3.15);
    prevBaseCost = Math.round(prevBaseCost * 3.05);
    prevOutput = Math.round(prevOutput * 2.95);
    prevManagerCost = Math.round(prevManagerCost * 3.0);
    const perkInfo = PERK_CYCLE[floorIndex % PERK_CYCLE.length];

    list.push({
      id: spec.id,
      floorIndex,
      name: spec.name,
      subtitle: spec.subtitle,
      textureKind: spec.textureKind,
      accentColor: spec.accentColor,
      crateColor: spec.crateColor,
      unlockCost: prevUnlock,
      baseCost: prevBaseCost,
      costGrowth: floorIndex >= 30 ? 1.18 : 1.17,
      baseOutput: prevOutput,
      cycleSeconds: Math.min(12.5, Number((7.2 + (i + 1) * 0.14).toFixed(2))),
      managerName: spec.managerName,
      managerRole: spec.managerRole,
      managerAvatar: AVATAR_CYCLE[floorIndex % AVATAR_CYCLE.length],
      managerCost: prevManagerCost,
      managerPerk: perkInfo.perk,
      managerPerkLabel: perkInfo.label,
      boostMultiplier: floorIndex >= 35 ? 6 : 5,
    });
  }
  return list;
}

export const STATIONS: StationDef[] = buildAllStations();

export const UPGRADES: UpgradeDef[] = [
  // Diverse early & mid-game upgrades: speed, discounts, power efficiency, taxes, fever, profit!
  { id: 'auto_rotors', name: 'Титановые роторы', effectLabel: 'Скорость всех 50 цехов +20%', cost: 2.2, currency: 'cash', target: 'all', multiplier: 1.2, kind: 'speed_mult' },
  { id: 'quarry_drills', name: 'Алмазные коронки', effectLabel: 'Базальтовый карьер даёт +60% руды', cost: 4.8, currency: 'cash', target: 'quarry', multiplier: 1.6, kind: 'profit_mult' },
  { id: 'opt_blueprints', name: 'Инженерные чертежи', effectLabel: 'Скидка -6% на прокачку всех цехов', cost: 14, currency: 'cash', target: 'all', multiplier: 0.94, kind: 'discount' },
  { id: 'led_lighting', name: 'LED-освещение цехов', effectLabel: 'Счёт за электричество ниже на 12%', cost: 28, currency: 'cash', target: 'all', multiplier: 0.88, kind: 'power_save' },
  { id: 'xmas_garlands', name: '🎄 Ёлочные гирлянды', effectLabel: 'Праздничная выручка всех цехов +35%', cost: 65, currency: 'cash', target: 'all', multiplier: 1.35, kind: 'profit_mult' },
  { id: 'copper_cables', name: 'Медные магистрали', effectLabel: 'Мощность всех генераторов +20% кВт', cost: 150, currency: 'cash', target: 'all', multiplier: 1.2, kind: 'power_boost' },
  { id: 'tax_accountant', name: 'Бухгалтер-консультант', effectLabel: 'Ставка гос. налога ниже на 12%', cost: 340, currency: 'cash', target: 'all', multiplier: 0.88, kind: 'tax_cut' },
  { id: 'fever_capacitor', name: 'Конденсатор смены', effectLabel: 'Мега-Лихорадка заряжается на +30% быстрее', cost: 720, currency: 'cash', target: 'all', multiplier: 1.3, kind: 'fever_charge' },
  { id: 'conveyor_lube', name: 'Магнитные конвейеры', effectLabel: 'Скорость всех 50 цехов +25%', cost: 2400, currency: 'cash', target: 'all', multiplier: 1.25, kind: 'speed_mult' },
  { id: 'crusher_blades', name: 'Карбидные валы', effectLabel: 'Дробильный цех ускорен на +40%', cost: 6200, currency: 'cash', target: 'crusher', multiplier: 1.4, kind: 'speed_mult' },
  { id: 'xmas_snow_oil', name: '❄️ Снежная смазка', effectLabel: 'Скидка -8% на прокачку всех цехов', cost: 18500, currency: 'cash', target: 'all', multiplier: 0.92, kind: 'discount' },
  { id: 'smelter_oxygen', name: 'Кислородное дутьё', effectLabel: 'Плавильня даёт x1.9 чистых слитков', cost: 52000, currency: 'cash', target: 'smelter', multiplier: 1.9, kind: 'profit_mult' },
  { id: 'smart_grid', name: 'Умная энергосеть', effectLabel: 'Счёт за свет ниже на 18%', cost: 180000, currency: 'cash', target: 'all', multiplier: 0.82, kind: 'power_save' },
  { id: 'assembly_ai', name: 'Точные сервоприводы', effectLabel: 'Робо-сборка даёт x1.8 прибыли', cost: 620000, currency: 'cash', target: 'assembly', multiplier: 1.8, kind: 'profit_mult' },
  { id: 'hv_transformers', name: 'Высоковольтный узел', effectLabel: 'Мощность всех генераторов +25% кВт', cost: 2_200_000, currency: 'cash', target: 'all', multiplier: 1.25, kind: 'power_boost' },
  { id: 'logistics_gps', name: 'Спутниковый автопилот', effectLabel: 'Дрон-терминал ускорен на +40%', cost: 7_500_000, currency: 'cash', target: 'logistics', multiplier: 1.4, kind: 'speed_mult' },
  { id: 'tax_audit', name: 'Налоговый щит', effectLabel: 'Ставка гос. налога ниже на 15%', cost: 26_000_000, currency: 'cash', target: 'all', multiplier: 0.85, kind: 'tax_cut' },
  { id: 'xmas_santa_star', name: '⭐ Звезда Деда Мороза', effectLabel: 'Волшебная выручка всех цехов +55%', cost: 90_000_000, currency: 'cash', target: 'all', multiplier: 1.55, kind: 'profit_mult' },
  { id: 'reactor_rods', name: 'Изумрудные стержни', effectLabel: 'Изумрудный реактор даёт x2.2 прибыли', cost: 320_000_000, currency: 'cash', target: 'reactor', multiplier: 2.2, kind: 'profit_mult' },
  { id: 'fever_turbo', name: 'Импульсная катушка', effectLabel: 'Мега-Лихорадка заряжается на +45% быстрее', cost: 1.2e9, currency: 'cash', target: 'all', multiplier: 1.45, kind: 'fever_charge' },
  { id: 'cryo_coolant', name: 'Крио-жидкость MK-II', effectLabel: 'Крио-лаборатория ускорена на +35%', cost: 4.5e9, currency: 'cash', target: 'cryo', multiplier: 1.35, kind: 'speed_mult' },
  { id: 'bulk_contracts', name: 'Оптовые контракты', effectLabel: 'Скидка -10% на прокачку всех цехов', cost: 1.8e10, currency: 'cash', target: 'all', multiplier: 0.9, kind: 'discount' },
  { id: 'plasma_coils', name: 'Магнитные кольца', effectLabel: 'Плазменная турбина даёт x2.2 прибыли', cost: 7.5e10, currency: 'cash', target: 'plasma', multiplier: 2.2, kind: 'profit_mult' },
  { id: 'nanite_hive', name: 'Рой нано-роботов', effectLabel: 'Скорость всех 50 цехов +30%', cost: 3.2e11, currency: 'cash', target: 'all', multiplier: 1.3, kind: 'speed_mult' },
  { id: 'eco_turbines', name: 'Сверхпроводящая сеть', effectLabel: 'Счёт за электричество ниже на 22%', cost: 1.4e12, currency: 'cash', target: 'all', multiplier: 0.78, kind: 'power_save' },
  { id: 'grav_stabilizer', name: 'Грави-стабилизатор', effectLabel: 'Грави-порт даёт x2.1 прибыли', cost: 6.5e12, currency: 'cash', target: 'gravport', multiplier: 2.1, kind: 'profit_mult' },
  { id: 'orbital_laser', name: 'Орбитальные резаки', effectLabel: 'Орбитальная верфь ускорена на +45%', cost: 3.2e13, currency: 'cash', target: 'orbital', multiplier: 1.45, kind: 'speed_mult' },
  { id: 'singularity_prism', name: 'Призма Сингулярности', effectLabel: 'Мощность всех генераторов +35% кВт', cost: 1.6e14, currency: 'cash', target: 'all', multiplier: 1.35, kind: 'power_boost' },
  { id: 'xmas_bells', name: '🔔 Серебряные бубенцы', effectLabel: 'Праздничная выручка всех цехов +75%', cost: 9.5e14, currency: 'cash', target: 'all', multiplier: 1.75, kind: 'profit_mult' },
  { id: 'xmas_pine_oil', name: '🌲 Хвойный эликсир', effectLabel: 'Ставка гос. налога ниже на 18%', cost: 6.0e15, currency: 'cash', target: 'all', multiplier: 0.82, kind: 'tax_cut' },
  { id: 'aurora_grid', name: 'Сеть Полярного Сияния', effectLabel: 'Скидка -12% на прокачку всех цехов', cost: 4.5e16, currency: 'cash', target: 'all', multiplier: 0.88, kind: 'discount' },
  { id: 'tachyon_array', name: 'Тахионная матрица', effectLabel: 'Скорость всех 50 цехов +35%', cost: 4.0e17, currency: 'cash', target: 'all', multiplier: 1.35, kind: 'speed_mult' },
  { id: 'omega_protocol', name: 'Протокол Омега', effectLabel: 'Финальный буст всей империи x2.1', cost: 4.5e18, currency: 'cash', target: 'all', multiplier: 2.1, kind: 'profit_mult' },
  // Gem Upgrades + requested 400-gem "Прокачать все карьеры" unlock!
  { id: 'gem_golden_contract', name: 'Премиум-контракт', effectLabel: 'Постоянная выручка всей империи +50%', cost: 25, currency: 'gems', target: 'all', multiplier: 1.5, kind: 'profit_mult' },
  { id: 'gem_xmas_gift', name: '🎄 Новогодний Сертификат', effectLabel: 'Скорость всех цехов +25% навсегда', cost: 45, currency: 'gems', target: 'all', multiplier: 1.25, kind: 'speed_mult' },
  { id: 'gem_tax_shield', name: 'Кристальный энергетик', effectLabel: 'Мощность генераторов +30% и свет дешевле на 15%', cost: 85, currency: 'gems', target: 'all', multiplier: 1.3, kind: 'power_boost' },
  { id: 'gem_snow_empire', name: 'Королевский указ зимы', effectLabel: 'Выручка x1.8 для всех 50 цехов', cost: 140, currency: 'gems', target: 'all', multiplier: 1.8, kind: 'profit_mult' },
  { id: 'upgrade_all_master', name: '🎛️ Пульт «Прокачать все»', effectLabel: 'Открывает кнопку прокачки всех карьеров разом', cost: 400, currency: 'gems', target: 'all', multiplier: 1, kind: 'upgrade_all' },
];

// Rebalanced Ruby Cheats: significantly MORE expensive and LESS overpowered!
// Rubies are ONLY earned from Prestige Resets (+0.030 ♦ each).
export const RUBY_CHEATS: RubyCheatDef[] = [
  {
    id: 'cheat_x10_profit',
    name: 'Золотой Принтер (+50%)',
    effectLabel: 'Постоянно увеличивает прибыль всех цехов в 1.5 раза',
    rubyCost: 10,
    kind: 'profit_mult',
    value: 1.5,
  },
  {
    id: 'cheat_turbo_speed',
    name: 'Ускоритель конвейеров (+25%)',
    effectLabel: 'Постоянная скорость всех 50 цехов +25% (x1.25)',
    rubyCost: 15,
    kind: 'speed_mult',
    value: 1.25,
  },
  {
    id: 'cheat_auto_upgrader',
    name: 'Авто-Прокачка цехов',
    effectLabel: 'Сам покупает +1 уровень доступного цеха каждые 5 секунд',
    rubyCost: 22,
    kind: 'auto_upgrader',
    value: 1,
  },
  {
    id: 'cheat_ruby_magnet',
    name: 'Кристальный магнит (+50% 💎)',
    effectLabel: 'На 50% больше кристаллов 💎 и монет с дронов (рубины — только перерождение)',
    rubyCost: 30,
    kind: 'crystal_magnet',
    value: 1.5,
  },
  {
    id: 'cheat_x25_empire',
    name: 'Императорский бонус (x2)',
    effectLabel: 'Постоянный множитель x2 ко всей выручке завода',
    rubyCost: 40,
    kind: 'profit_mult',
    value: 2,
  },
  {
    id: 'cheat_perm_fever',
    name: 'Долгая Лихорадка (+30%)',
    effectLabel: 'Увеличивает длительность Мега-Лихорадки x5 с 20с до 26с',
    rubyCost: 55,
    kind: 'fever_boost',
    value: 1.3,
  },
];

// All quests grant gems ONLY (zero free rubies!)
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
    id: 'q_pay_tax_1',
    title: 'Заплатить налог государству 1 раз',
    rewardGems: 10,
    check: (s) => ({ current: Math.min(1, s.taxPaidCount ?? 0), target: 1 }),
  },
  {
    id: 'q_unlock_smelter',
    title: 'Открыть Плавильню слитков (#3)',
    rewardGems: 15,
    check: (s) => ({ current: s.stations.smelter?.unlocked ? 1 : 0, target: 1 }),
  },
  {
    id: 'q_crates_3',
    title: 'Открыть 3 Подарочных Контейнера',
    rewardGems: 20,
    check: (s) => ({ current: Math.min(3, s.cratesOpened), target: 3 }),
  },
  {
    id: 'q_pay_tax_5',
    title: 'Образцовый бизнес: оплатить налог 5 раз',
    rewardGems: 25,
    check: (s) => ({ current: Math.min(5, s.taxPaidCount ?? 0), target: 5 }),
  },
  {
    id: 'q_unlock_cryo',
    title: 'Открыть Крио-лабораторию (#7)',
    rewardGems: 25,
    check: (s) => ({ current: s.stations.cryo?.unlocked ? 1 : 0, target: 1 }),
  },
  {
    id: 'q_lifetime_1m',
    title: 'Заработать 1M ₽ за карьеру',
    rewardGems: 25,
    check: (s) => ({ current: Math.min(1_000_000, Math.floor(s.lifetimeCash)), target: 1_000_000 }),
  },
  {
    id: 'q_hire_10',
    title: 'Нанять 10 менеджеров',
    rewardGems: 35,
    check: (s) => ({
      current: Math.min(10, Object.values(s.stations).filter((st) => st.hasManager).length),
      target: 10,
    }),
  },
  {
    id: 'q_unlock_singularity',
    title: 'Открыть Ядро Сингулярности (#12)',
    rewardGems: 40,
    check: (s) => ({ current: s.stations.singularity?.unlocked ? 1 : 0, target: 1 }),
  },
  {
    id: 'q_unlock_elf',
    title: '🎄 Открыть Мастерскую подарков (#18)',
    rewardGems: 50,
    check: (s) => ({ current: s.stations.elf_workshop?.unlocked ? 1 : 0, target: 1 }),
  },
  {
    id: 'q_unlock_25',
    title: 'Открыть 25 цехов и карьеров',
    rewardGems: 60,
    check: (s) => ({
      current: Math.min(25, Object.values(s.stations).filter((st) => st.unlocked).length),
      target: 25,
    }),
  },
  {
    id: 'q_hire_25',
    title: 'Нанять 25 менеджеров',
    rewardGems: 70,
    check: (s) => ({
      current: Math.min(25, Object.values(s.stations).filter((st) => st.hasManager).length),
      target: 25,
    }),
  },
  {
    id: 'q_unlock_sleigh',
    title: '🎄 Открыть Ангар северных саней (#40)',
    rewardGems: 85,
    check: (s) => ({ current: s.stations.sleigh_hangar?.unlocked ? 1 : 0, target: 1 }),
  },
  {
    id: 'q_unlock_50',
    title: 'Открыть все 50 цехов империи!',
    rewardGems: 150,
    check: (s) => ({
      current: Math.min(50, Object.values(s.stations).filter((st) => st.unlocked).length),
      target: 50,
    }),
  },
  {
    id: 'q_hire_50',
    title: 'Собрать команду из 50 менеджеров!',
    rewardGems: 180,
    check: (s) => ({
      current: Math.min(50, Object.values(s.stations).filter((st) => st.hasManager).length),
      target: 50,
    }),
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
    taxOwed: 0,
    taxCycleSeconds: 0,
    taxPaidCount: 0,
    purchasedUpgrades: [],
    rubyUpgrades: [],
    claimedQuests: [],
    stations,
    lastSavedAt: now,
  };
}

const COMPACT_SUFFIXES = [
  '',
  'K',
  'M',
  'B',
  'T',
  'Qa',
  'Qi',
  'Sx',
  'Sp',
  'Oc',
  'No',
  'Dc',
  'Ud',
  'Dd',
  'Td',
  'Qad',
  'Qid',
  'Sxd',
  'Spd',
  'Ocd',
  'Nod',
  'Vg',
  'UVg',
  'DVg',
  'TVg',
  'QaVg',
  'QiVg',
  'SxVg',
  'SpVg',
  'OcVg',
  'NoVg',
  'Tg',
  'UTg',
  'DTg',
  'TTg',
  'QaTg',
  'QiTg',
  'SxTg',
  'SpTg',
  'OcTg',
  'NoTg',
];

function formatScaledCompact(value: number): string {
  const maxTierThreshold = Math.pow(1000, COMPACT_SUFFIXES.length);
  if (value >= maxTierThreshold) {
    return value.toExponential(2).replace('+', '');
  }
  let idx = 0;
  let scaled = value;
  while (scaled >= 1000 && idx < COMPACT_SUFFIXES.length - 1) {
    scaled /= 1000;
    idx += 1;
  }
  if (scaled >= 1000) {
    return value.toExponential(2).replace('+', '');
  }
  const decimals = scaled >= 100 ? 0 : scaled >= 10 ? 1 : 2;
  return `${scaled.toFixed(decimals)}${COMPACT_SUFFIXES[idx]}`;
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  if (value < 10) return value < 0.01 ? value.toFixed(3) : Number.isInteger(value) ? String(value) : value.toFixed(2);
  if (value < 100) return Math.abs(value - Math.floor(value)) > 0.005 ? value.toFixed(1) : String(Math.floor(value));
  if (value < 1000) return String(Math.floor(value));
  return formatScaledCompact(value);
}

export function formatMultiplier(value: number): string {
  if (!Number.isFinite(value) || value < 0) return '1.00';
  if (value < 1000) return value.toFixed(2);
  return formatScaledCompact(value);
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
  if (!Number.isFinite(value) || value <= 0) return '0 ₽';
  if (value < 0.01) return `${value.toFixed(3)} ₽`;
  if (value < 10) return `${value.toFixed(2)} ₽`;
  if (value < 100) {
    return Math.abs(value - Math.round(value)) >= 0.05
      ? `${value.toFixed(2)} ₽`
      : `${Math.round(value)} ₽`;
  }
  if (value < 1000) return `${Math.floor(value)} ₽`;
  return `${formatScaledCompact(value)} ₽`;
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
  if (unlocked >= 50 || stars >= 500000) {
    return { title: 'Император Мега-Завода', tier: 9, bonusPercent: 200, nextHint: 'Все 50 цехов открыты!' };
  }
  if (unlocked >= 40 || stars >= 100000) {
    return { title: 'Владыка Зимы', tier: 8, bonusPercent: 150, nextHint: '50 цехов' };
  }
  if (unlocked >= 30 || stars >= 25000) {
    return { title: 'Космический Магнат', tier: 7, bonusPercent: 120, nextHint: '40 цехов' };
  }
  if (unlocked >= 22 || stars >= 8000) {
    return { title: 'Северный Индустриал', tier: 6, bonusPercent: 95, nextHint: '30 цехов' };
  }
  if (unlocked >= 16 || stars >= 2500) {
    return { title: 'Повелитель Карьеров', tier: 5, bonusPercent: 75, nextHint: '22 цеха' };
  }
  if (unlocked >= 12 || stars >= 800) {
    return { title: 'Владелец Сингулярности', tier: 4, bonusPercent: 55, nextHint: '16 цехов' };
  }
  if (unlocked >= 8 || stars >= 150) {
    return { title: 'Кибер-Барон', tier: 3, bonusPercent: 35, nextHint: '12 цехов' };
  }
  if (unlocked >= 5 || stars >= 25) {
    return { title: 'Директор Завода', tier: 2, bonusPercent: 20, nextHint: '8 цехов' };
  }
  if (unlocked >= 2 || (state.stations.quarry?.level ?? 1) >= 15) {
    return { title: 'Инженер Смены', tier: 1, bonusPercent: 10, nextHint: '5 цехов' };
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

export function hasUpgradeAllUnlocked(state: Pick<TycoonSaveState, 'purchasedUpgrades'>): boolean {
  return state.purchasedUpgrades.includes('upgrade_all_master');
}

export function getGlobalDiscountMultiplier(state: Pick<TycoonSaveState, 'purchasedUpgrades'>): number {
  let mult = 1;
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (upg && upg.kind === 'discount') {
      mult *= upg.multiplier;
    }
  }
  return Math.max(0.45, mult);
}

export function getGlobalSpeedUpgradeMultiplier(
  state: Pick<TycoonSaveState, 'purchasedUpgrades'>,
  stationId?: string,
): number {
  let mult = 1;
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (!upg || upg.kind !== 'speed_mult') continue;
    if (upg.target === 'all' || (stationId && upg.target === stationId)) {
      mult *= upg.multiplier;
    }
  }
  return mult;
}

export function getPowerSaveMultiplier(state: Pick<TycoonSaveState, 'purchasedUpgrades'>): number {
  let mult = 1;
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (!upg) continue;
    if (upg.kind === 'power_save') {
      mult *= upg.multiplier;
    } else if (upg.id === 'gem_tax_shield') {
      mult *= 0.85;
    }
  }
  return Math.max(0.25, mult);
}

export function getPowerBoostMultiplier(state: Pick<TycoonSaveState, 'purchasedUpgrades'>): number {
  let mult = 1;
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (upg && upg.kind === 'power_boost') {
      mult *= upg.multiplier;
    }
  }
  return mult;
}

export function getTaxRateMultiplier(state: Pick<TycoonSaveState, 'purchasedUpgrades'>): number {
  let mult = 1;
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (upg && upg.kind === 'tax_cut') {
      mult *= upg.multiplier;
    }
  }
  return Math.max(0.35, mult);
}

export function getFeverChargeMultiplier(state: Pick<TycoonSaveState, 'purchasedUpgrades'>): number {
  let mult = 1;
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (upg && upg.kind === 'fever_charge') {
      mult *= upg.multiplier;
    }
  }
  return mult;
}

export function getStationDiscount(
  def: StationDef,
  prog: StationProgress,
  state?: Pick<TycoonSaveState, 'purchasedUpgrades'>,
): number {
  const managerDisc = prog.hasManager && def.managerPerk === 'discount' ? 0.85 : 1;
  const globalDisc = state ? getGlobalDiscountMultiplier(state) : 1;
  return managerDisc * globalDisc;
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
  const raw = sum * discountFactor;
  return raw < 10 ? Number(raw.toFixed(2)) : Math.ceil(raw);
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
  if (cash + 1e-9 < first) return { count: 0, totalCost: 0 };
  const maxRaw = Math.floor(Math.log(1 + (cash * (r - 1)) / first) / Math.log(r));
  let count = Math.max(1, Math.min(500, maxRaw));
  let cost = calcUpgradeCost(def, currentLevel, count, discountFactor);
  while (cost > cash + 1e-9 && count > 0) {
    count -= 1;
    cost = calcUpgradeCost(def, currentLevel, count, discountFactor);
  }
  return { count, totalCost: cost };
}

export function upgradeAllAffordableStations(state: TycoonSaveState): {
  next: TycoonSaveState;
  totalLevelsAdded: number;
  stationsUpgraded: number;
} {
  if (!hasUpgradeAllUnlocked(state) || state.cash <= 0) {
    return { next: state, totalLevelsAdded: 0, stationsUpgraded: 0 };
  }
  let cash = state.cash;
  const nextStations: Record<string, StationProgress> = { ...state.stations };
  let totalLevelsAdded = 0;
  let stationsUpgraded = 0;

  for (const def of STATIONS) {
    const prog = nextStations[def.id];
    if (!prog?.unlocked) continue;
    const discount = getStationDiscount(def, prog, state);
    const plan = calcMaxAffordable(def, prog.level, cash, discount);
    if (plan.count > 0 && plan.totalCost <= cash + 1e-9) {
      cash = Math.max(0, cash - plan.totalCost);
      nextStations[def.id] = {
        ...prog,
        level: prog.level + plan.count,
      };
      totalLevelsAdded += plan.count;
      stationsUpgraded += 1;
    }
  }

  if (totalLevelsAdded <= 0) {
    return { next: state, totalLevelsAdded: 0, stationsUpgraded: 0 };
  }

  return {
    totalLevelsAdded,
    stationsUpgraded,
    next: {
      ...state,
      cash,
      stations: nextStations,
    },
  };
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

export function getFeverDurationSeconds(state: TycoonSaveState): number {
  return state.rubyUpgrades.includes('cheat_perm_fever') ? 26 : 20;
}

export function roundRubies(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 1000) / 1000;
}

// State Factory Tax helpers (Online-only 30-day foreclosure wipe!)
export interface TaxStatusInfo {
  status: 'clean' | 'due' | 'overdue';
  multiplier: number;
  label: string;
  secondsToPenalty: number;
  secondsToForeclosure: number;
  foreclosed: boolean;
}

export function formatOnlineCountdown(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const days = Math.floor(s / 86400);
  const hours = Math.floor((s % 86400) / 3600);
  const mins = Math.floor((s % 3600) / 60);
  if (days > 0) return `${days}д ${hours}ч`;
  if (hours > 0) return `${hours}ч ${mins}м`;
  return `${mins}м ${s % 60}с`;
}

export function getTaxStatus(state: TycoonSaveState): TaxStatusInfo {
  const owed = Math.max(0, state.taxOwed ?? 0);
  const cycleSec = Math.max(0, state.taxCycleSeconds ?? 0);
  const paidCount = state.taxPaidCount ?? 0;
  const hasDebt = owed >= 0.01;
  const secondsToForeclosure = hasDebt
    ? Math.max(0, Math.ceil(TAX_FORECLOSURE_SECONDS - cycleSec))
    : TAX_FORECLOSURE_SECONDS;
  const foreclosed = hasDebt && cycleSec >= TAX_FORECLOSURE_SECONDS;

  if (hasDebt && cycleSec >= TAX_PENALTY_SECONDS) {
    return {
      status: 'overdue',
      multiplier: 0.85,
      label: foreclosed
        ? 'Конфискация завода за долги!'
        : 'Просрочка налога (-15%)',
      secondsToPenalty: 0,
      secondsToForeclosure,
      foreclosed,
    };
  }
  if (paidCount > 0 && cycleSec < TAX_CLEAN_BONUS_SECONDS) {
    return {
      status: 'clean',
      multiplier: 1.1,
      label: 'Чистый бизнес (+10%)',
      secondsToPenalty: Math.max(0, Math.ceil(TAX_PENALTY_SECONDS - cycleSec)),
      secondsToForeclosure,
      foreclosed: false,
    };
  }
  return {
    status: 'due',
    multiplier: 1,
    label: hasDebt ? 'Налог начислен' : 'Налогов нет',
    secondsToPenalty: Math.max(0, Math.ceil(TAX_PENALTY_SECONDS - cycleSec)),
    secondsToForeclosure,
    foreclosed: false,
  };
}

export function performTaxForeclosureReset(state: TycoonSaveState, now = Date.now()): TycoonSaveState {
  const fresh = createInitialSaveState(now);
  return {
    ...fresh,
    gems: Math.max(5, Math.floor(state.gems * 0.25)),
    rubies: state.rubies,
    rubyUpgrades: state.rubyUpgrades,
    autoUpgradeEnabled: state.autoUpgradeEnabled,
    playTimeSeconds: state.playTimeSeconds,
    claimedQuests: state.claimedQuests,
    totalClicks: state.totalClicks,
  };
}

export function payFactoryTax(state: TycoonSaveState): {
  next: TycoonSaveState;
  paidAmount: number;
  fullyPaid: boolean;
} {
  const rawOwed = Math.max(0, state.taxOwed ?? 0);
  const owed = rawOwed < 10 ? Number(rawOwed.toFixed(2)) : Math.floor(rawOwed);
  if (owed <= 0 || state.cash <= 0) {
    return { next: state, paidAmount: 0, fullyPaid: owed <= 0 };
  }
  if (state.cash + 1e-9 >= owed) {
    return {
      paidAmount: owed,
      fullyPaid: true,
      next: {
        ...state,
        cash: Math.max(0, state.cash - owed),
        taxOwed: 0,
        taxCycleSeconds: 0,
        taxPaidCount: (state.taxPaidCount ?? 0) + 1,
      },
    };
  }
  // Allow partial payment so the player is never stuck
  const partial = state.cash < 10 ? Number(state.cash.toFixed(2)) : Math.floor(state.cash);
  return {
    paidAmount: partial,
    fullyPaid: false,
    next: {
      ...state,
      cash: 0,
      taxOwed: Math.max(0, owed - partial),
      taxCycleSeconds: Math.max(0, (state.taxCycleSeconds ?? 0) - 30),
    },
  };
}

export type FactoryEventKind = 'xmas_gifts' | 'santa_sleigh' | 'snow_globe' | 'gold_vein';

export interface ActiveFactoryEvent {
  id: string;
  kind: FactoryEventKind;
  title: string;
  subtitle: string;
  clicksDone: number;
  clicksRequired: number;
  expiresAt: number;
}

// Christmas Live Events — NEVER grant free rubies (rubies are Prestige-only)
export function rollFactoryLiveEvent(now = Date.now(), seed = Math.random()): ActiveFactoryEvent {
  const id = `ev_${now}_${Math.floor(seed * 10000)}`;
  if (seed < 0.28) {
    return {
      id,
      kind: 'xmas_gifts',
      title: '🎁 Мешок подарков!',
      subtitle: 'Тапай, чтобы открыть и забрать монеты и 💎',
      clicksDone: 0,
      clicksRequired: 5,
      expiresAt: now + 15_000,
    };
  }
  if (seed < 0.56) {
    return {
      id,
      kind: 'santa_sleigh',
      title: '🛷 Сани Деда Мороза!',
      subtitle: 'Ускорение x2 + Кристаллы 💎',
      clicksDone: 0,
      clicksRequired: 4,
      expiresAt: now + 14_000,
    };
  }
  if (seed < 0.80) {
    return {
      id,
      kind: 'snow_globe',
      title: '❄️ Волшебный снежный шар!',
      subtitle: '+5 💎 и заряд Лихорадки x5',
      clicksDone: 0,
      clicksRequired: 3,
      expiresAt: now + 13_000,
    };
  }
  return {
    id,
    kind: 'gold_vein',
    title: '✨ Новогодняя золотая жила!',
    subtitle: 'Мгновенный выброс монет и +3 💎',
    clicksDone: 0,
    clicksRequired: 1,
    expiresAt: now + 12_000,
  };
}

export function getGlobalCashMultiplier(state: TycoonSaveState): number {
  const rank = getTycoonRank(state);
  const tax = getTaxStatus(state);
  let mult =
    getPrestigeMultiplier(state.prestigeStars) *
    getRubyProfitMultiplier(state) *
    (1 + rank.bonusPercent / 100) *
    tax.multiplier;
  for (const uid of state.purchasedUpgrades) {
    const upg = UPGRADES.find((u) => u.id === uid);
    if (!upg || upg.target !== 'all') continue;
    const isProfit = !upg.kind || upg.kind === 'profit_mult';
    if (isProfit) {
      mult *= upg.multiplier;
    }
  }
  if (state.adBoostRemaining > 0) {
    mult *= 2;
  }
  if (state.feverRemaining > 0) {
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
    if (!upg || upg.target !== def.id) continue;
    if (!upg.kind || upg.kind === 'profit_mult') {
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
  state?: Pick<TycoonSaveState, 'rubyUpgrades'> & { purchasedUpgrades?: string[] },
): number {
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
    if (state.purchasedUpgrades) {
      speedMult *= getGlobalSpeedUpgradeMultiplier(
        { purchasedUpgrades: state.purchasedUpgrades },
        def.id,
      );
    }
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

export function stepTycoonSimulation(
  state: TycoonSaveState,
  rawDt: number,
  powerEfficiency = 1,
  powerUpkeepPerSec = 0,
): {
  next: TycoonSaveState;
  earned: number;
  powerBillPaid: number;
  completedStationIds: string[];
} {
  const dt = Math.min(0.25, Math.max(0, rawDt));
  const eff = Math.max(0, Math.min(1, powerEfficiency));
  let earned = 0;
  const completedStationIds: string[] = [];
  const nextStations: Record<string, StationProgress> = { ...state.stations };

  for (const def of STATIONS) {
    const cur = state.stations[def.id];
    if (!cur || !cur.unlocked || cur.level <= 0) continue;

    const boostRemaining = Math.max(0, cur.boostRemaining - dt);
    const boostCooldown = Math.max(0, cur.boostCooldown - dt);
    const cycleSec = getStationEffectiveCycleSeconds(def, cur, state);
    // Factory halts when power efficiency is 0!
    let progress = cur.cycleProgress + (dt * eff) / cycleSec;

    if (eff > 0 && progress >= 1) {
      const cycles = Math.floor(progress);
      const payout = getStationCycleOutput(def, state) * cycles * eff;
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

  const feverChargeMult = getFeverChargeMultiplier(state);
  const nextFeverRemaining = Math.max(0, state.feverRemaining - dt);
  const nextFeverEnergy =
    nextFeverRemaining > 0
      ? state.feverEnergy
      : Math.min(100, state.feverEnergy + dt * 2.2 * feverChargeMult * (eff > 0 ? 1 : 0.1));

  // Electricity upkeep billed safely without negative cash
  const availableCash = state.cash + earned;
  const billDue = Math.max(0, powerUpkeepPerSec * dt);
  const powerBillPaid = Math.min(availableCash, billDue);
  const nextCash = Math.max(0, availableCash - powerBillPaid);

  // Accrue State Factory Tax smoothly on produced earnings (ONLINE only!)
  const taxRate = FACTORY_TAX_RATE * getTaxRateMultiplier(state);
  const taxAccrued = earned > 0 ? earned * taxRate : 0;
  const nextTaxOwed = Math.max(0, (state.taxOwed ?? 0) + taxAccrued);
  const nextTaxCycleSeconds = (state.taxCycleSeconds ?? 0) + dt;

  return {
    earned,
    powerBillPaid,
    completedStationIds,
    next: {
      ...state,
      cash: nextCash,
      lifetimeCash: state.lifetimeCash + earned,
      playTimeSeconds: state.playTimeSeconds + dt,
      adBoostRemaining: Math.max(0, state.adBoostRemaining - dt),
      feverRemaining: nextFeverRemaining,
      feverEnergy: nextFeverEnergy,
      taxOwed: nextTaxOwed,
      taxCycleSeconds: nextTaxCycleSeconds,
      stations: nextStations,
    },
  };
}

export function applyAutoUpgradeTick(state: TycoonSaveState): {
  next: TycoonSaveState;
  upgradedStationId: string | null;
} {
  if (!state.autoUpgradeEnabled || !state.rubyUpgrades.includes('cheat_auto_upgrader')) {
    return { next: state, upgradedStationId: null };
  }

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

  let bestDef: StationDef | null = null;
  let bestCost = Infinity;
  for (const def of STATIONS) {
    const prog = state.stations[def.id];
    if (!prog?.unlocked) continue;
    const cost = calcUpgradeCost(def, prog.level, 1, getStationDiscount(def, prog, state));
    if (state.cash + 1e-9 >= cost && cost < bestCost) {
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
      cash: Math.max(0, state.cash - bestCost),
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

export function calcOfflineEarnings(
  state: TycoonSaveState,
  now = Date.now(),
  powerEfficiency = 1,
): {
  secondsAway: number;
  earned: number;
} {
  // Tax timer NEVER advances offline — only earnings!
  const elapsedSec = Math.max(0, (now - state.lastSavedAt) / 1000);
  if (elapsedSec < 15) return { secondsAway: 0, earned: 0 };
  const cappedSec = Math.min(elapsedSec, 8 * 3600);
  const autoPerSec = getTotalAutoIncomePerSec(state) * Math.max(0, Math.min(1, powerEfficiency));
  const rawEarned = autoPerSec * cappedSec * 0.75;
  const earned = rawEarned < 10 ? Number(rawEarned.toFixed(2)) : Math.floor(rawEarned);
  return { secondsAway: Math.floor(elapsedSec), earned };
}

export function performPrestigeReset(state: TycoonSaveState, now = Date.now()): TycoonSaveState {
  const gainedStars = calcPendingPrestigeStars(state.lifetimeCash, state.prestigeStars);
  if (gainedStars <= 0) return state;
  const fresh = createInitialSaveState(now);
  return {
    ...fresh,
    gems: state.gems + 10,
    rubies: roundRubies(state.rubies + PRESTIGE_RUBY_REWARD),
    prestigeStars: state.prestigeStars + gainedStars,
    lifetimeCash: state.lifetimeCash,
    playTimeSeconds: state.playTimeSeconds,
    rubyUpgrades: state.rubyUpgrades,
    autoUpgradeEnabled: state.autoUpgradeEnabled,
    claimedQuests: state.claimedQuests,
    cratesOpened: state.cratesOpened,
    totalClicks: state.totalClicks,
    taxPaidCount: state.taxPaidCount ?? 0,
  };
}

export const DRONE_COOLDOWN_MS = 45_000;

// Drones give fair cash + gems ONLY with a 45s cooldown. Rubies are STRICTLY from Prestige Resets!
export function calcDroneReward(
  state: TycoonSaveState,
): { cash: number; gems: number; rubies: number } {
  const autoPerSec = getTotalAutoIncomePerSec(state);
  let bestFloorCycle = 0;
  for (const def of STATIONS) {
    const out = getStationCycleOutput(def, state);
    if (out > bestFloorCycle) bestFloorCycle = out;
  }
  const hasMagnet = state.rubyUpgrades.includes('cheat_ruby_magnet');
  const mult = hasMagnet ? 1.5 : 1;
  const rawCash = Math.max(0.15, Math.max(autoPerSec * 8, bestFloorCycle * 2) * mult);
  const cash = rawCash < 10 ? Number(rawCash.toFixed(2)) : Math.floor(rawCash);
  const gems = hasMagnet ? 2 : 1;
  return { cash, gems, rubies: 0 };
}

export function addFeverEnergy(state: TycoonSaveState, delta: number): TycoonSaveState {
  if (state.feverRemaining > 0) return state;
  const mult = getFeverChargeMultiplier(state);
  return {
    ...state,
    feverEnergy: Math.min(100, Math.max(0, state.feverEnergy + delta * mult)),
  };
}

export function activateMegaFever(state: TycoonSaveState): TycoonSaveState {
  if (state.feverEnergy < 100 || state.feverRemaining > 0) return state;
  return {
    ...state,
    feverEnergy: 0,
    feverRemaining: getFeverDurationSeconds(state),
  };
}

// Lucky Crates NEVER drop free rubies (Prestige-only rule)!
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

  if (roll < 0.36) {
    const autoPerSec = getTotalAutoIncomePerSec(state);
    let bestFloor = 0;
    for (const def of STATIONS) {
      const out = getStationCycleOutput(def, state);
      if (out > bestFloor) bestFloor = out;
    }
    const mult = hasMagnet ? 1.5 : 1;
    const rawJackpot = Math.max(0.6, (autoPerSec * 35 + bestFloor * 10) * mult);
    const jackpot = rawJackpot < 10 ? Number(rawJackpot.toFixed(2)) : Math.floor(rawJackpot);
    return {
      kind: 'jackpot',
      label: '🎁 Новогодний Джекпот!',
      detail: `+${formatMoney(jackpot)}`,
      next: {
        ...baseNext,
        cash: baseNext.cash + jackpot,
        lifetimeCash: baseNext.lifetimeCash + jackpot,
      },
    };
  }

  if (roll < 0.68) {
    const gemDrop = hasMagnet ? 15 : 10;
    return {
      kind: 'gems',
      label: '💎 Кристальный подарок!',
      detail: `+${gemDrop} 💎`,
      next: {
        ...baseNext,
        gems: baseNext.gems + gemDrop,
      },
    };
  }

  if (roll < 0.85) {
    const duration = getFeverDurationSeconds(state);
    return {
      kind: 'fever',
      label: '🔥 Мега-Лихорадка x5!',
      detail: `${duration}с супер-режима x5`,
      next: {
        ...baseNext,
        feverEnergy: 0,
        feverRemaining: Math.max(baseNext.feverRemaining, duration),
      },
    };
  }

  return {
    kind: 'overdrive',
    label: '⚡ Турбо-смена x2!',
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
    rubies: roundRubies(Math.max(0, target.rubies + rubyDelta)),
    prestigeStars: Math.max(target.prestigeStars, snapshot.prestigeStars),
    purchasedUpgrades: Array.from(new Set(snapshot.purchasedUpgrades)).slice(0, 64),
    stations: nextStations,
    lastSavedAt: Date.now(),
  };
}
