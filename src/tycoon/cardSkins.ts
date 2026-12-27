import type { CSSProperties } from 'react';

export type CardTextureId =
  | 'carbon'
  | 'honeycomb'
  | 'circuit'
  | 'stripes'
  | 'dots'
  | 'prism'
  | 'waves'
  | 'brushed'
  | 'chequered'
  | 'starfield';

export type CardParticleKind =
  | 'sparks'
  | 'snow'
  | 'bubbles'
  | 'stars'
  | 'bolts'
  | 'embers'
  | 'leaves'
  | 'petals'
  | 'bits'
  | 'orbs';

export type CardSvgMotif =
  | 'gear'
  | 'crystal'
  | 'flame'
  | 'bolt'
  | 'rocket'
  | 'atom'
  | 'tree'
  | 'crown'
  | 'wave'
  | 'radar';

export type CardFrameStyle = 'chamfer' | 'ribbon' | 'corner-glow' | 'scanline' | 'aurora';

export interface StationCardSkin {
  style: CSSProperties;
  textureClass: string;
  glowColor: string;
  secondaryColor: string;
  accentLineColor: string;
  badgeGradient: string;
  barGradient: string;
  charmEmoji: string;
  cornerEmoji: string;
  garlandColors: [string, string, string, string];
  tierLabel: string;
  shimmerDelay: string;
  isLegendary: boolean;
  particleKind: CardParticleKind;
  svgMotif: CardSvgMotif;
  frameStyle: CardFrameStyle;
  paletteIndex: number;
}

const TEXTURES: CardTextureId[] = [
  'stripes',
  'prism',
  'honeycomb',
  'circuit',
  'starfield',
  'waves',
  'carbon',
  'dots',
  'brushed',
  'chequered',
];

const PARTICLE_KINDS: CardParticleKind[] = [
  'embers',
  'snow',
  'sparks',
  'bolts',
  'stars',
  'orbs',
  'leaves',
  'bubbles',
  'bits',
  'petals',
];

const SVG_MOTIFS: CardSvgMotif[] = [
  'gear',
  'crystal',
  'flame',
  'bolt',
  'rocket',
  'atom',
  'tree',
  'crown',
  'wave',
  'radar',
];

const FRAME_STYLES: CardFrameStyle[] = [
  'corner-glow',
  'aurora',
  'chamfer',
  'scanline',
  'ribbon',
];

// Curated high-contrast vibrant jewel/neon/aurora triples (NOT dull gray!)
const PALETTES: Array<{
  c1: string;
  c2: string;
  c3: string;
  glow: string;
  accent: string;
  line: string;
  charm: string;
  corner: string;
}> = [
  // 0: Warm amber & ruby forge
  { c1: '#591c05', c2: '#9a3412', c3: '#3b0c1e', glow: '#f59e0b', accent: '#fde047', line: '#fb923c', charm: '🔥', corner: '⚒️' },
  // 1: Emerald & mint aurora
  { c1: '#043f33', c2: '#0f766e', c3: '#092b47', glow: '#2dd4bf', accent: '#99f6e4', line: '#34d399', charm: '💎', corner: '❄️' },
  // 2: Molten crimson & gold
  { c1: '#5a0921', c2: '#9f1239', c3: '#451a03', glow: '#fb7185', accent: '#fecdd3', line: '#facc15', charm: '🎁', corner: '✨' },
  // 3: Electric sapphire & cyan
  { c1: '#0a2961', c2: '#1d4ed8', c3: '#0e3c5c', glow: '#38bdf8', accent: '#bae6fd', line: '#22d3ee', charm: '⚡', corner: '🤖' },
  // 4: Royal amethyst & magenta
  { c1: '#37095f', c2: '#7e22ce', c3: '#6b1046', glow: '#c084fc', accent: '#f5d0fe', line: '#e879f9', charm: '🔮', corner: '🛸' },
  // 5: Cosmic indigo & teal
  { c1: '#151252', c2: '#3730a3', c3: '#0d4756', glow: '#818cf8', accent: '#c7d2fe', line: '#2dd4bf', charm: '🌌', corner: '⭐' },
  // 6: Festive pine & ruby candy
  { c1: '#0a4423', c2: '#15803d', c3: '#660e1f', glow: '#4ade80', accent: '#bbf7d0', line: '#fb7185', charm: '🎄', corner: '🔔' },
  // 7: Solar gold & violet sunset
  { c1: '#573503', c2: '#b45309', c3: '#4c1d95', glow: '#facc15', accent: '#fef08a', line: '#c084fc', charm: '☀️', corner: '⚙️' },
  // 8: Glacier blue & rose crystal
  { c1: '#0b4466', c2: '#0284c7', c3: '#6a184a', glow: '#7dd3fc', accent: '#e0f2fe', line: '#f472b6', charm: '🧊', corner: '💠' },
  // 9: Acid lime & deep jade
  { c1: '#1d4707', c2: '#3f6212', c3: '#0b4134', glow: '#a3e635', accent: '#d9f99d', line: '#34d399', charm: '☢️', corner: '🧪' },
  // 10: Hot coral & plum nebula
  { c1: '#681226', c2: '#be123c', c3: '#3c1054', glow: '#f43f5e', accent: '#fda4af', line: '#e879f9', charm: '☄️', corner: '🚀' },
  // 11: Imperial violet & gold crown
  { c1: '#2a0e5e', c2: '#6d28d9', c3: '#6b3b10', glow: '#fde047', accent: '#fef08a', line: '#a78bfa', charm: '👑', corner: '🌟' },
];

const EXTRA_CHARMS = ['🛰️', '🧲', '🛡️', '💫', '🎊', '🎯', '🪐', '✨', '🔷', '🏆', '🎇', '🪄'];
const EXTRA_CORNERS = ['❄️', '🎄', '🎁', '⭐', '⚡', '💎', '🔥', '👑', '🚀', '🔮', '🌟', '⚙️'];

export function getStationCardSkin(index: number, accentHex: string, boosted: boolean): StationCardSkin {
  const safeIdx = Math.max(0, Math.floor(index));
  const paletteIndex = safeIdx % PALETTES.length;
  const pal = PALETTES[paletteIndex];
  const texture = TEXTURES[(safeIdx * 3 + Math.floor(safeIdx / 4)) % TEXTURES.length];
  const particleKind = PARTICLE_KINDS[(safeIdx * 7 + Math.floor(safeIdx / 3)) % PARTICLE_KINDS.length];
  const svgMotif = SVG_MOTIFS[(safeIdx * 3 + 1 + Math.floor(safeIdx / 5)) % SVG_MOTIFS.length];
  const frameStyle = FRAME_STYLES[safeIdx % FRAME_STYLES.length];
  const isLegendary = safeIdx >= 35;

  const angle = 112 + ((safeIdx * 31) % 140);
  const shimmerDelay = `${((safeIdx * 0.43) % 4.5).toFixed(2)}s`;

  const charmEmoji =
    safeIdx < PALETTES.length ? pal.charm : EXTRA_CHARMS[(safeIdx * 5) % EXTRA_CHARMS.length];
  const cornerEmoji =
    safeIdx < PALETTES.length ? pal.corner : EXTRA_CORNERS[(safeIdx * 7) % EXTRA_CORNERS.length];

  const borderColor = boosted ? '#fde047' : pal.glow;
  const glowRgb = boosted ? 'rgba(253, 224, 71, 0.56)' : `${pal.glow}66`;

  const style: CSSProperties = {
    background: `linear-gradient(${angle}deg, ${pal.c1}f5 0%, ${pal.c2}eb 48%, ${pal.c3}f5 100%)`,
    borderColor,
    boxShadow: `0 8px 22px -6px ${glowRgb}, inset 0 1px 0 rgba(255, 255, 255, 0.30), inset 0 -1px 0 rgba(0, 0, 0, 0.42)`,
    ['--card-glow' as string]: pal.glow,
    ['--card-accent' as string]: pal.line,
    ['--shimmer-delay' as string]: shimmerDelay,
  };

  const tierLabel =
    safeIdx >= 45
      ? 'МИФИЧЕСКИЙ'
      : safeIdx >= 30
      ? 'ЛЕГЕНДАРНЫЙ'
      : safeIdx >= 18
      ? 'ЭПИЧЕСКИЙ'
      : safeIdx >= 8
      ? 'РЕДКИЙ'
      : 'ПРОМЫШЛ.';

  return {
    style,
    textureClass: `card-tex-${texture}`,
    glowColor: pal.glow,
    secondaryColor: pal.accent,
    accentLineColor: pal.line,
    badgeGradient: `linear-gradient(135deg, ${pal.glow}ee 0%, ${accentHex}ee 100%)`,
    barGradient: `linear-gradient(90deg, ${pal.glow} 0%, ${pal.accent} 52%, ${pal.line} 100%)`,
    charmEmoji,
    cornerEmoji,
    garlandColors: [pal.glow, pal.accent, pal.line, '#fef08a'],
    tierLabel,
    shimmerDelay,
    isLegendary,
    particleKind,
    svgMotif,
    frameStyle,
    paletteIndex,
  };
}
