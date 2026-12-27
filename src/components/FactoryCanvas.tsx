import React, { useEffect, useRef } from 'react';
import {
  DRONE_COOLDOWN_MS,
  STATIONS,
  formatMoney,
  getStationCycleOutput,
  getStationEffectiveCycleSeconds,
  type FpsLimit,
  type RealisticSettings,
  type StationDef,
  type StationTextureKind,
  type ThemeBackgroundId,
  type TycoonSaveState,
} from '../tycoon/economy';
import texQuarryUrl from '../assets/images/tex_ore_quarry_1798313298650.jpg';
import texConcreteUrl from '../assets/images/tex_concrete_floor_1798313297850.jpg';
import texIridescentUrl from '../assets/images/tex_iridescent_workspace_1798316994825.jpg';
import texFoundryUrl from '../assets/images/tex_cyber_foundry_1798316992746.jpg';

export interface FloatingTextEvent {
  id: number;
  floorIndex: number;
  text: string;
  color: string;
}

export interface FactoryCanvasProps {
  saveRef: React.MutableRefObject<TycoonSaveState>;
  floatingEventsRef: React.MutableRefObject<FloatingTextEvent[]>;
  realistic: RealisticSettings;
  themeBg: ThemeBackgroundId;
  fpsLimit: FpsLimit;
  onFpsUpdate?: (fps: number) => void;
  onSelectStation: (stationId: string) => void;
  onUnlockStation: (stationId: string) => void;
  onTapDrone: () => boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'smoke' | 'confetti' | 'ember';
}

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  speed: number;
  drift: number;
  phase: number;
  depth: number; // 0.4..1.0 parallax depth
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

const SURFACE_H = 164;
const FLOOR_H = 122;
const SHAFT_W = 62;
const BOTTOM_PAD = 44;

const TEXTURE_URLS: Record<StationTextureKind, string> = {
  quarry: texQuarryUrl,
  concrete: texConcreteUrl,
  iridescent: texIridescentUrl,
  foundry: texFoundryUrl,
};

const ORNAMENT_COLORS = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6', '#fb923c'];

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawCautionStripes(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#eab308';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#18181b';
  for (let sx = x - h; sx < x + w + h; sx += 12) {
    ctx.beginPath();
    ctx.moveTo(sx, y + h);
    ctx.lineTo(sx + 6, y + h);
    ctx.lineTo(sx + 6 + h, y);
    ctx.lineTo(sx + h, y);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawChristmasTree(
  ctx: CanvasRenderingContext2D,
  cx: number,
  baseY: number,
  scale: number,
  t: number,
  effects: boolean,
  shadows: boolean,
) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(scale, scale);

  if (shadows) {
    const shGrad = ctx.createRadialGradient(0, 2, 4, 0, 2, 28);
    shGrad.addColorStop(0, 'rgba(0,0,0,0.55)');
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(0, 2, 28, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#3f2616';
  ctx.fillRect(-5, -14, 10, 16);

  const tiers = [
    { y: -12, w: 30, h: 26 },
    { y: -28, w: 24, h: 24 },
    { y: -44, w: 18, h: 22 },
  ];
  for (const tr of tiers) {
    const grad = ctx.createLinearGradient(-tr.w * 0.5, tr.y - tr.h, tr.w * 0.6, tr.y);
    grad.addColorStop(0, '#166534');
    grad.addColorStop(0.55, '#0f4c31');
    grad.addColorStop(1, '#052e16');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, tr.y - tr.h);
    ctx.lineTo(-tr.w, tr.y);
    ctx.lineTo(tr.w, tr.y);
    ctx.closePath();
    ctx.fill();

    // Rim-lit snow accumulation
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-tr.w + 3, tr.y - 1);
    ctx.quadraticCurveTo(-tr.w * 0.4, tr.y - 6, 0, tr.y - 2);
    ctx.quadraticCurveTo(tr.w * 0.4, tr.y - 6, tr.w - 3, tr.y - 1);
    ctx.stroke();
  }

  const bulbs = [
    { x: -12, y: -18, c: '#ef4444' },
    { x: 10, y: -20, c: '#facc15' },
    { x: -2, y: -24, c: '#38bdf8' },
    { x: -8, y: -34, c: '#f472b6' },
    { x: 9, y: -35, c: '#ef4444' },
    { x: 0, y: -48, c: '#facc15' },
  ];
  for (let i = 0; i < bulbs.length; i++) {
    const b = bulbs[i];
    const pulse = 0.62 + 0.38 * Math.sin(t * 4.2 + i * 1.4);
    if (effects) {
      ctx.fillStyle = b.c;
      ctx.globalAlpha = 0.34 * pulse;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(b.x - 0.8, b.y - 0.8, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  const starY = -70;
  if (effects) {
    const stGrad = ctx.createRadialGradient(0, starY, 1, 0, starY, 14);
    stGrad.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
    stGrad.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = stGrad;
    ctx.beginPath();
    ctx.arc(0, starY, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const rad = i % 2 === 0 ? 7 : 3;
    const px = Math.cos(a) * rad;
    const py = starY + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Upgraded Tactical Industrial Human Worker (Warface-inspired detailed silhouette):
 * boots with tread, knee-padded cargo pants, armored hi-vis parka, articulated arms & tool,
 * visor goggles, safety helmet with working glowing headlamp beam!
 */
function drawRealisticWorker(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facing: number,
  t: number,
  phase: number,
  accentColor: string,
  toolKind: number,
  active: boolean,
  effects: boolean,
  shadows: boolean,
) {
  const walkSpeed = active ? 8.5 : 2.2;
  const stride = active ? Math.sin(t * walkSpeed + phase) : 0;
  const bob = active ? Math.abs(stride) * 2.2 : Math.sin(t * 2 + phase) * 0.6;

  ctx.save();
  ctx.translate(x, y);

  // Ground contact shadow
  if (shadows) {
    const sh = ctx.createRadialGradient(0, 1, 2, 0, 1, 14);
    sh.addColorStop(0, 'rgba(0,0,0,0.68)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(0, 1, 13, 4.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.scale(facing, 1);
  ctx.translate(0, -bob);

  // Back leg (darker for depth)
  const legSwing = stride * 4.5;
  ctx.save();
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, -13);
  ctx.lineTo(-2 - legSwing * 0.5, -7);
  ctx.lineTo(-2 - legSwing, -2);
  ctx.stroke();
  // Back boot
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-5 - legSwing, -3, 7, 3.5);
  ctx.restore();

  // Front leg + tactical knee pad + steel-toe boot
  ctx.save();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, -13);
  ctx.lineTo(2 + legSwing * 0.6, -7);
  ctx.lineTo(2 + legSwing, -2);
  ctx.stroke();
  // Knee pad
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(3 + legSwing * 0.6, -7, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Steel-toe boot
  ctx.fillStyle = '#0b1120';
  drawRoundedRect(ctx, -1 + legSwing, -3.5, 8.5, 4, 1.5);
  ctx.fill();
  ctx.fillStyle = '#64748b';
  ctx.fillRect(5 + legSwing, -2.5, 2.2, 2);
  ctx.restore();

  // Heavy winter tactical backpack
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, -10.5, -28, 6, 13, 2);
  ctx.fill();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 0.8;
  ctx.stroke();

  // Insulated industrial jacket / armored vest
  const torsoGrad = ctx.createLinearGradient(-6, -30, 7, -13);
  torsoGrad.addColorStop(0, active ? '#475569' : '#334155');
  torsoGrad.addColorStop(0.55, '#1e293b');
  torsoGrad.addColorStop(1, '#0f172a');
  ctx.fillStyle = torsoGrad;
  drawRoundedRect(ctx, -6.5, -29.5, 13, 17.5, 3.5);
  ctx.fill();

  // Festive red tactical scarf/trim collar + hi-vis reflective harness
  ctx.fillStyle = '#991b1b';
  ctx.fillRect(-6, -29.5, 12, 3.5);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(-6, -21, 12, 2.2);
  ctx.fillRect(-3.5, -28, 2, 14);
  ctx.fillRect(1.5, -28, 2, 14);
  // Utility belt & pouch
  ctx.fillStyle = '#090d16';
  ctx.fillRect(-6.8, -14.5, 13.6, 3);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-1.5, -14, 3, 2);

  // Back arm
  const armWave = Math.sin(t * 7 + phase) * 2.5;
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -26);
  ctx.lineTo(10, -21 + armWave * 0.4);
  ctx.stroke();

  // Head with realistic shading & neck
  ctx.fillStyle = '#d4a373';
  ctx.fillRect(-2, -32, 4, 3);
  const headGrad = ctx.createRadialGradient(1.5, -36, 1, 0, -35, 6);
  headGrad.addColorStop(0, '#f3c69f');
  headGrad.addColorStop(1, '#b07d56');
  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.arc(0, -35.5, 5.2, 0, Math.PI * 2);
  ctx.fill();

  // Tactical visor goggles
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, -0.5, -37.2, 6.2, 3.2, 1.2);
  ctx.fill();
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(0.6, -36.5, 4.4, 1.8);

  // Reinforced safety helmet (metallic highlight)
  const helmGrad = ctx.createLinearGradient(-5, -42, 5, -36);
  helmGrad.addColorStop(0, '#f8fafc');
  helmGrad.addColorStop(0.45, accentColor);
  helmGrad.addColorStop(1, '#1e293b');
  ctx.fillStyle = helmGrad;
  ctx.beginPath();
  ctx.arc(0, -36.5, 6.1, Math.PI * 1.02, -0.05);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-6, -37, 13, 1.8);

  // Headlamp + real volumetric cone beam!
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(4.8, -39.5, 2.8, 2.6);
  if (effects && active) {
    const beam = ctx.createLinearGradient(7.5, -38.2, 62, -26);
    beam.addColorStop(0, 'rgba(254, 249, 195, 0.42)');
    beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(7.5, -39);
    ctx.lineTo(62, -48);
    ctx.lineTo(62, -16);
    ctx.lineTo(7.5, -37.5);
    ctx.closePath();
    ctx.fill();
  }

  // Front articulated arm + industrial tool (wrench / welding torch / drill)
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-2, -26);
  ctx.lineTo(5, -21 + armWave * 0.5);
  ctx.lineTo(12, -22 + armWave * 0.6);
  ctx.stroke();

  // Tactical glove
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(12.2, -22 + armWave * 0.6, 2.4, 0, Math.PI * 2);
  ctx.fill();

  const ty = -22 + armWave * 0.6;
  if (toolKind % 3 === 0) {
    // Pneumatic welding torch with bright arc
    ctx.fillStyle = '#475569';
    ctx.fillRect(11, ty - 2, 10, 4);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(20, ty - 1, 3, 2);
    if (effects && active && Math.sin(t * 26 + phase) > 0.2) {
      ctx.fillStyle = 'rgba(186, 230, 253, 0.9)';
      ctx.beginPath();
      ctx.arc(24, ty, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.beginPath();
      ctx.arc(24, ty, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (toolKind % 3 === 1) {
    // Heavy wrench
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(11, ty);
    ctx.lineTo(20, ty - 5);
    ctx.stroke();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(21.5, ty - 5.5, 2.6, 0.4, Math.PI * 1.8);
    ctx.stroke();
  } else {
    // Tactical diagnostic tablet
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(11, ty - 6, 7, 9);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(12, ty - 5, 5, 6);
  }

  ctx.restore();
}

/**
 * Upgraded Heavy Industrial Machines (Warface-inspired multi-layered metal, rivets,
 * caution stripes, pistons, pressure gauges, specular highlights & glow)
 */
function drawRealisticMachine(
  ctx: CanvasRenderingContext2D,
  def: StationDef,
  x: number,
  y: number,
  h: number,
  t: number,
  speedFactor: number,
  graphics: boolean,
  effects: boolean,
  shadows: boolean,
) {
  const cy = y + h * 0.54;
  ctx.save();

  // Deep ambient occlusion contact shadow
  if (shadows) {
    const ao = ctx.createRadialGradient(x, y + h - 18, 6, x, y + h - 18, 42);
    ao.addColorStop(0, 'rgba(0,0,0,0.75)');
    ao.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ao;
    ctx.beginPath();
    ctx.ellipse(x, y + h - 18, 42, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Steel base pedestal + caution chevron strip
  ctx.fillStyle = '#1e293b';
  drawRoundedRect(ctx, x - 34, y + h - 29, 68, 12, 2);
  ctx.fill();
  if (graphics) {
    drawCautionStripes(ctx, x - 32, y + h - 27, 64, 5);
  }

  // Side exhaust/pressure pipe
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 32, cy - 2);
  ctx.lineTo(x - 42, cy - 2);
  ctx.lineTo(x - 42, y + h - 28);
  ctx.stroke();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 44, cy);
  ctx.lineTo(x - 44, y + h - 28);
  ctx.stroke();

  const kind = def.floorIndex % 4;
  if (kind === 0) {
    // HEAVY AUGER DRILL RIG with hydraulic pistons
    const pistonOffset = Math.sin(t * 7 * speedFactor) * 5;
    // Frame columns
    ctx.fillStyle = '#334155';
    ctx.fillRect(x - 28, y + 18, 6, h - 46);
    ctx.fillRect(x + 22, y + 18, 6, h - 46);

    // Hydraulic cylinders
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x - 16, y + 20, 4, 24 + pistonOffset);
    ctx.fillRect(x + 12, y + 20, 4, 24 + pistonOffset);

    // Drill housing motor block
    const housingGrad = ctx.createLinearGradient(x - 26, cy - 26, x + 26, cy + 4);
    housingGrad.addColorStop(0, '#475569');
    housingGrad.addColorStop(0.4, '#1e293b');
    housingGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = housingGrad;
    drawRoundedRect(ctx, x - 26, cy - 24 + pistonOffset, 52, 26, 4);
    ctx.fill();
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Bolts / rivets
    if (graphics) {
      ctx.fillStyle = '#94a3b8';
      for (const rx of [-21, -12, 12, 21]) {
        ctx.beginPath();
        ctx.arc(x + rx, cy - 19 + pistonOffset, 1.5, 0, Math.PI * 2);
        ctx.arc(x + rx, cy - 3 + pistonOffset, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Rotating spiral auger bit
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - 11, cy + 2 + pistonOffset);
    ctx.lineTo(x + 11, cy + 2 + pistonOffset);
    ctx.lineTo(x, cy + 31 + pistonOffset * 0.6);
    ctx.closePath();
    const bitGrad = ctx.createLinearGradient(x - 10, 0, x + 10, 0);
    bitGrad.addColorStop(0, '#475569');
    bitGrad.addColorStop(0.5, '#f8fafc');
    bitGrad.addColorStop(1, '#334155');
    ctx.fillStyle = bitGrad;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = 2.6;
    const stripeShift = (t * 28 * speedFactor) % 10;
    for (let sy = cy - 4 + stripeShift; sy < cy + 36; sy += 8) {
      ctx.beginPath();
      ctx.moveTo(x - 14, sy);
      ctx.lineTo(x + 14, sy - 6);
      ctx.stroke();
    }
    ctx.restore();
  } else if (kind === 1) {
    // ARMORED DUAL-GEAR CRUSHER
    const bodyGrad = ctx.createLinearGradient(x - 30, cy - 26, x + 30, cy + 20);
    bodyGrad.addColorStop(0, '#3f4f63');
    bodyGrad.addColorStop(0.5, '#1e293b');
    bodyGrad.addColorStop(1, '#090f1a');
    ctx.fillStyle = bodyGrad;
    drawRoundedRect(ctx, x - 30, cy - 24, 60, 44, 5);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Hopper funnel top
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(x - 24, cy - 24);
    ctx.lineTo(x - 32, cy - 38);
    ctx.lineTo(x + 32, cy - 38);
    ctx.lineTo(x + 24, cy - 24);
    ctx.closePath();
    ctx.fill();

    // Twin interlocking steel gears with teeth
    const rot = t * 3.4 * speedFactor;
    for (const [gx, dir] of [[-12, 1], [12, -1]] as const) {
      ctx.save();
      ctx.translate(x + gx, cy - 1);
      ctx.rotate(rot * dir);
      ctx.fillStyle = def.accentColor;
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-2.5, -13.5, 5, 27);
      }
      const gGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, 10);
      gGrad.addColorStop(0, '#e2e8f0');
      gGrad.addColorStop(0.6, '#475569');
      gGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = gGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (kind === 2) {
    // RIVETED SMELTER FURNACE with molten core & floor bounce light
    const fGrad = ctx.createLinearGradient(x - 28, cy - 30, x + 28, cy + 20);
    fGrad.addColorStop(0, '#3f3f46');
    fGrad.addColorStop(0.5, '#1f2937');
    fGrad.addColorStop(1, '#09090b');
    ctx.fillStyle = fGrad;
    drawRoundedRect(ctx, x - 28, cy - 28, 56, 48, 6);
    ctx.fill();
    ctx.strokeStyle = '#71717a';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Heavy exhaust hood
    ctx.fillStyle = '#27272a';
    ctx.fillRect(x - 16, y + 10, 32, cy - 28 - (y + 10));

    // Molten glowing furnace window + warm bounce light
    const flicker = 0.78 + 0.22 * Math.sin(t * 9 * speedFactor) * Math.cos(t * 5.2);
    if (effects) {
      const bloom = ctx.createRadialGradient(x, cy - 4, 4, x, cy - 2, 46);
      bloom.addColorStop(0, `rgba(251, 146, 60, ${0.48 * flicker})`);
      bloom.addColorStop(0.5, `rgba(234, 88, 12, ${0.22 * flicker})`);
      bloom.addColorStop(1, 'rgba(234, 88, 12, 0)');
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(x, cy - 2, 46, 0, Math.PI * 2);
      ctx.fill();
    }

    drawRoundedRect(ctx, x - 16, cy - 15, 32, 22, 4);
    const lavaGrad = ctx.createLinearGradient(x, cy - 15, x, cy + 7);
    lavaGrad.addColorStop(0, '#fef08a');
    lavaGrad.addColorStop(0.45, '#f97316');
    lavaGrad.addColorStop(1, '#9a3412');
    ctx.fillStyle = lavaGrad;
    ctx.fill();
    // Protective grate bars across furnace door
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 2.4;
    for (const bx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.moveTo(x + bx, cy - 15);
      ctx.lineTo(x + bx, cy + 7);
      ctx.stroke();
    }
  } else {
    // TACTICAL PLASMA / ENERGY TURBINE with cooling fins & gauge
    ctx.fillStyle = '#1e293b';
    drawRoundedRect(ctx, x - 32, cy - 24, 64, 42, 6);
    ctx.fill();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Cooling fins
    ctx.fillStyle = '#334155';
    for (let i = -24; i <= 24; i += 8) {
      ctx.fillRect(x + i - 2, cy - 29, 4, 5);
    }

    // Core glow
    const pulse = 1 + 0.09 * Math.sin(t * 6 * speedFactor);
    if (effects) {
      const pGrad = ctx.createRadialGradient(x, cy - 3, 2, x, cy - 3, 30 * pulse);
      pGrad.addColorStop(0, `${def.accentColor}cc`);
      pGrad.addColorStop(0.5, `${def.accentColor}44`);
      pGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(x, cy - 3, 30 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }

    // Containment ring
    ctx.strokeStyle = def.accentColor;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(x, cy - 3, 17, 0, Math.PI * 2);
    ctx.stroke();

    // Spinning turbine blades
    ctx.save();
    ctx.translate(x, cy - 3);
    ctx.rotate(t * 4.8 * speedFactor);
    ctx.fillStyle = '#e2e8f0';
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(13, -3);
      ctx.lineTo(14, 3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = def.crateColor;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Animated pressure gauge dial mounted on upper-right side of every machine
  if (graphics) {
    const gx = x + 31;
    const gy = cy - 16;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(gx, gy, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(gx, gy, 5.5, 0, Math.PI * 2);
    ctx.fill();
    const needleA = -Math.PI * 0.75 + (0.5 + 0.45 * Math.sin(t * 5 * speedFactor)) * Math.PI * 1.4;
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(needleA) * 4.5, gy + Math.sin(needleA) * 4.5);
    ctx.stroke();
  }

  ctx.restore();
}

/**
 * Detailed Tactical Snow Cargo Truck with reflective windshield, grille, spoked wheels & volumetric headlight beams
 */
function drawRealisticTruck(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  t: number,
  effects: boolean,
  shadows: boolean,
) {
  ctx.save();
  ctx.translate(x, groundY);

  if (shadows) {
    const sh = ctx.createRadialGradient(42, 0, 8, 42, 0, 56);
    sh.addColorStop(0, 'rgba(0,0,0,0.68)');
    sh.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.ellipse(42, 1, 56, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Headlight volumetric beam
  if (effects) {
    const beam = ctx.createLinearGradient(88, -14, 210, -8);
    beam.addColorStop(0, 'rgba(254, 249, 195, 0.46)');
    beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(88, -16);
    ctx.lineTo(210, -38);
    ctx.lineTo(210, 6);
    ctx.lineTo(88, -11);
    ctx.closePath();
    ctx.fill();
  }

  // Armored cargo container (Festive Crimson + steel ribs)
  const bedGrad = ctx.createLinearGradient(0, -44, 0, -14);
  bedGrad.addColorStop(0, '#dc2626');
  bedGrad.addColorStop(0.55, '#991b1b');
  bedGrad.addColorStop(1, '#450a0a');
  ctx.fillStyle = bedGrad;
  drawRoundedRect(ctx, 0, -44, 56, 30, 3);
  ctx.fill();
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Corrugated vertical container ribs
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1.4;
  for (let rx = 10; rx < 52; rx += 10) {
    ctx.beginPath();
    ctx.moveTo(rx, -42);
    ctx.lineTo(rx, -16);
    ctx.stroke();
  }
  // Snow layer on container roof
  ctx.fillStyle = '#f1f5f9';
  drawRoundedRect(ctx, -2, -48, 60, 6, 3);
  ctx.fill();

  // Steel chassis frame
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, -15, 86, 6);

  // Heavy cab body
  const cabGrad = ctx.createLinearGradient(58, -36, 86, -12);
  cabGrad.addColorStop(0, '#b91c1c');
  cabGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = cabGrad;
  ctx.beginPath();
  ctx.moveTo(58, -34);
  ctx.lineTo(75, -34);
  ctx.lineTo(84, -22);
  ctx.lineTo(88, -22);
  ctx.lineTo(88, -10);
  ctx.lineTo(58, -10);
  ctx.closePath();
  ctx.fill();

  // Reflective tinted windshield
  const winGrad = ctx.createLinearGradient(68, -31, 80, -22);
  winGrad.addColorStop(0, '#bae6fd');
  winGrad.addColorStop(0.4, '#0284c7');
  winGrad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = winGrad;
  ctx.beginPath();
  ctx.moveTo(68, -31);
  ctx.lineTo(74, -31);
  ctx.lineTo(81, -22);
  ctx.lineTo(68, -22);
  ctx.closePath();
  ctx.fill();

  // Headlight + chrome bumper
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(85, -13, 5, 4);
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(86, -18, 3, 4);

  // Twin heavy tires with spoked rims
  const wheelRot = t * 1.4;
  for (const wx of [15, 36, 72]) {
    ctx.save();
    ctx.translate(wx, -8);
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.2;
    ctx.rotate(wheelRot);
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.lineTo(4, 0);
    ctx.moveTo(0, -4);
    ctx.lineTo(0, 4);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Detailed Carbon-Fiber Gift Quadcopter Drone (with 45s cooldown, spinning rotors & nav LEDs)
 */
function drawRealisticQuadcopter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  effects: boolean,
) {
  ctx.save();
  ctx.translate(x, y);

  if (effects) {
    const glow = ctx.createRadialGradient(0, 4, 4, 0, 4, 34);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.34)');
    glow.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 4, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Carbon-fiber arms
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-24, -6);
  ctx.lineTo(24, -6);
  ctx.stroke();

  // Rotor motors & high-speed blurred propeller discs
  for (const rx of [-22, -10, 10, 22]) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(rx - 2, -11, 4, 6);
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.lineWidth = 2;
    const span = 7 + Math.sin(t * 48 + rx) * 1.5;
    ctx.beginPath();
    ctx.moveTo(rx - span, -12);
    ctx.lineTo(rx + span, -12);
    ctx.stroke();
  }

  // Navigation LEDs (red left / green right)
  const blink = Math.sin(t * 10) > 0;
  ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
  ctx.beginPath();
  ctx.arc(-22, -5, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = blink ? '#22c55e' : '#14532d';
  ctx.beginPath();
  ctx.arc(22, -5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Central fuselage
  ctx.fillStyle = '#0f172a';
  drawRoundedRect(ctx, -10, -8, 20, 7, 3);
  ctx.fill();
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Suspension cables + wrapped Christmas gift crate
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-6, -1);
  ctx.lineTo(-9, 7);
  ctx.moveTo(6, -1);
  ctx.lineTo(9, 7);
  ctx.stroke();

  const boxGrad = ctx.createLinearGradient(-11, 7, 11, 20);
  boxGrad.addColorStop(0, '#ef4444');
  boxGrad.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = boxGrad;
  drawRoundedRect(ctx, -11, 6, 22, 14, 3);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.fillRect(-2.5, 6, 5, 14);
  ctx.fillRect(-11, 11, 22, 3.5);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 10px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ПОДАРОК', 0, 31);

  ctx.restore();
}

export const FactoryCanvas: React.FC<FactoryCanvasProps> = ({
  saveRef,
  floatingEventsRef,
  realistic,
  themeBg,
  fpsLimit,
  onFpsUpdate,
  onSelectStation,
  onUnlockStation,
  onTapDrone,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const realisticRef = useRef(realistic);
  const themeRef = useRef(themeBg);
  const fpsLimitRef = useRef(fpsLimit);
  const onFpsRef = useRef(onFpsUpdate);
  const onSelectRef = useRef(onSelectStation);
  const onUnlockRef = useRef(onUnlockStation);
  const onDroneRef = useRef(onTapDrone);

  realisticRef.current = realistic;
  themeRef.current = themeBg;
  fpsLimitRef.current = fpsLimit;
  onFpsRef.current = onFpsUpdate;
  onSelectRef.current = onSelectStation;
  onUnlockRef.current = onUnlockStation;
  onDroneRef.current = onTapDrone;

  const scrollYRef = useRef(0);
  const dragStateRef = useRef({
    active: false,
    startY: 0,
    startScroll: 0,
    moved: false,
    pointerId: -1,
    velocity: 0,
    lastY: 0,
    lastTime: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const patterns: Partial<Record<StationTextureKind, CanvasPattern | null>> = {};
    (Object.keys(TEXTURE_URLS) as StationTextureKind[]).forEach((kind) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = TEXTURE_URLS[kind];
      img.onload = () => {
        try {
          patterns[kind] = ctx.createPattern(img, 'repeat');
        } catch {
          patterns[kind] = null;
        }
      };
    });

    const snow: SnowFlake[] = Array.from({ length: 76 }, (_, i) => ({
      x: (i * 0.37) % 1,
      y: (i * 0.61) % 1,
      r: 1.0 + (i % 4) * 0.68,
      speed: 0.04 + (i % 5) * 0.015,
      drift: 0.014 + (i % 3) * 0.008,
      phase: i * 0.9,
      depth: 0.45 + (i % 6) * 0.11,
    }));

    const particles: Particle[] = [];
    const floatingTexts: FloatingText[] = [];
    const seenEventIds = new Set<number>();

    // Anti-exploit gift drone state (real 45s cooldown + flies away when caught!)
    const droneState = {
      x: 160,
      y: 52,
      dir: 1,
      hitRadius: 34,
      cooldownUntil: 0,
      flyAway: false,
    };

    let width = 800;
    let height = 500;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(300, Math.floor(rect.width));
      height = Math.max(240, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, realisticRef.current.graphics ? 2 : 1.25);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const totalWorldHeight = SURFACE_H + STATIONS.length * FLOOR_H + BOTTOM_PAD;
    const clampScroll = (val: number) => Math.max(0, Math.min(Math.max(0, totalWorldHeight - height), val));

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      scrollYRef.current = clampScroll(scrollYRef.current + e.deltaY * 0.9);
      dragStateRef.current.velocity = 0;
    };

    const handlePointerDown = (e: PointerEvent) => {
      canvas.setPointerCapture(e.pointerId);
      dragStateRef.current = {
        active: true,
        startY: e.clientY,
        startScroll: scrollYRef.current,
        moved: false,
        pointerId: e.pointerId,
        velocity: 0,
        lastY: e.clientY,
        lastTime: performance.now(),
      };
    };

    const handlePointerMove = (e: PointerEvent) => {
      const d = dragStateRef.current;
      if (!d.active || d.pointerId !== e.pointerId) return;
      const dy = e.clientY - d.startY;
      if (Math.abs(dy) > 6) d.moved = true;
      scrollYRef.current = clampScroll(d.startScroll - dy);
      const now = performance.now();
      const dt = Math.max(4, now - d.lastTime);
      d.velocity = ((d.lastY - e.clientY) / dt) * 16;
      d.lastY = e.clientY;
      d.lastTime = now;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const d = dragStateRef.current;
      if (!d.active || d.pointerId !== e.pointerId) return;
      d.active = false;
      if (!d.moved) {
        const rect = canvas.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        const wy = cy + scrollYRef.current;

        const nowMs = Date.now();
        const droneAvailable = nowMs >= droneState.cooldownUntil && !droneState.flyAway;
        if (droneAvailable && Math.hypot(cx - droneState.x, wy - droneState.y) <= droneState.hitRadius) {
          const accepted = onDroneRef.current();
          if (accepted) {
            droneState.cooldownUntil = nowMs + DRONE_COOLDOWN_MS;
            droneState.flyAway = true;
            if (realisticRef.current.particles) {
              for (let i = 0; i < 18; i++) {
                const a = (Math.PI * 2 * i) / 18;
                particles.push({
                  x: droneState.x,
                  y: droneState.y,
                  vx: Math.cos(a) * (70 + Math.random() * 90),
                  vy: Math.sin(a) * (70 + Math.random() * 90),
                  life: 0,
                  maxLife: 0.6 + Math.random() * 0.25,
                  size: 3 + Math.random() * 2.5,
                  color: ORNAMENT_COLORS[i % ORNAMENT_COLORS.length],
                  kind: 'confetti',
                });
              }
            }
          }
          return;
        }

        if (wy >= SURFACE_H) {
          const idx = Math.floor((wy - SURFACE_H) / FLOOR_H);
          if (idx >= 0 && idx < STATIONS.length) {
            const def = STATIONS[idx];
            const prog = saveRef.current.stations[def.id];
            if (prog?.unlocked) {
              onSelectRef.current(def.id);
            } else {
              onUnlockRef.current(def.id);
            }
          }
        }
      }
    };

    canvas.addEventListener('wheel', handleWheel, { passive: false });
    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointercancel', handlePointerUp);

    let rafId = 0;
    let lastFrameTime = performance.now();
    let fpsAccumulator = 0;
    let fpsFrames = 0;
    let lastFpsReport = performance.now();
    let elapsedTime = 0;

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame);

      const limit = fpsLimitRef.current;
      const sinceLast = now - lastFrameTime;
      // Only throttle below monitor refresh when user chose a cap < 240
      if (limit < 240) {
        const minInterval = 1000 / Math.max(30, limit);
        const margin = limit >= 120 ? 2.5 : 1.5;
        if (sinceLast < minInterval - margin) {
          return;
        }
      }

      const dt = Math.min(0.05, Math.max(0.001, sinceLast / 1000));
      lastFrameTime = now;
      elapsedTime += dt;

      // Measure REAL rendered FPS cleanly
      fpsFrames += 1;
      fpsAccumulator += sinceLast;
      if (now - lastFpsReport >= 450) {
        const avgFps = fpsAccumulator > 0 ? Math.round((fpsFrames * 1000) / fpsAccumulator) : 60;
        onFpsRef.current?.(Math.min(limit, Math.max(1, avgFps)));
        fpsFrames = 0;
        fpsAccumulator = 0;
        lastFpsReport = now;
      }

      if (!dragStateRef.current.active && Math.abs(dragStateRef.current.velocity) > 0.15) {
        scrollYRef.current = clampScroll(scrollYRef.current + dragStateRef.current.velocity);
        dragStateRef.current.velocity *= 0.92;
      }

      const events = floatingEventsRef.current;
      if (events.length > 0) {
        for (const ev of events) {
          if (seenEventIds.has(ev.id)) continue;
          seenEventIds.add(ev.id);
          if (seenEventIds.size > 120) {
            const first = seenEventIds.values().next().value;
            if (first !== undefined) seenEventIds.delete(first);
          }
          const evY = ev.floorIndex < 0 ? 74 : SURFACE_H + ev.floorIndex * FLOOR_H + 40;
          floatingTexts.push({
            x: width * 0.56 + (Math.random() - 0.5) * 80,
            y: evY,
            vy: -42,
            text: ev.text,
            color: ev.color,
            life: 0,
            maxLife: 1.15,
          });
        }
        if (events.length > 24) events.splice(0, events.length - 12);
      }

      const opts = realisticRef.current;
      const state = saveRef.current;
      const scrollY = scrollYRef.current;
      const isXmas = themeRef.current === 'christmas';
      const feverActive = state.feverRemaining > 0;
      const nowMs = Date.now();

      // Update drone with real cooldown & fly-away exit
      if (droneState.flyAway) {
        droneState.y -= dt * 160;
        droneState.x += dt * 110;
        if (droneState.y < -80) {
          droneState.flyAway = false;
        }
      } else if (nowMs >= droneState.cooldownUntil) {
        droneState.x += droneState.dir * dt * 84;
        if (droneState.x > width - 66) droneState.dir = -1;
        if (droneState.x < SHAFT_W + 72) droneState.dir = 1;
        droneState.y = 54 + Math.sin(elapsedTime * 2.4) * 5;
      }

      // Base sky atmospheric tone (moody tactical arctic twilight)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (isXmas) {
        bgGrad.addColorStop(0, '#071521');
        bgGrad.addColorStop(0.55, '#0c2429');
        bgGrad.addColorStop(1, '#070f18');
      } else {
        bgGrad.addColorStop(0, '#0b132b');
        bgGrad.addColorStop(1, '#070b16');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(0, -scrollY);

      // === SURFACE DEPOT (Warface-inspired tactical snowy industrial compound) ===
      if (scrollY < SURFACE_H + 24) {
        // Distant misty mountain range
        ctx.fillStyle = '#0f2534';
        ctx.beginPath();
        ctx.moveTo(0, SURFACE_H - 18);
        ctx.lineTo(width * 0.12, 54);
        ctx.lineTo(width * 0.28, SURFACE_H - 40);
        ctx.lineTo(width * 0.48, 34);
        ctx.lineTo(width * 0.68, SURFACE_H - 34);
        ctx.lineTo(width * 0.85, 48);
        ctx.lineTo(width, SURFACE_H - 22);
        ctx.lineTo(width, SURFACE_H);
        ctx.lineTo(0, SURFACE_H);
        ctx.closePath();
        ctx.fill();

        // Snow ridge rim lighting on mountains
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.22)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(width * 0.48, 34);
        ctx.lineTo(width * 0.36, 76);
        ctx.moveTo(width * 0.85, 48);
        ctx.lineTo(width * 0.75, 86);
        ctx.stroke();

        // Northern aurora shimmer
        if (opts.shimmer && isXmas) {
          const aurora = ctx.createLinearGradient(0, 0, width, 74);
          aurora.addColorStop(0, 'rgba(16, 185, 129, 0.03)');
          aurora.addColorStop(0.35, `rgba(52, 211, 153, ${0.14 + 0.05 * Math.sin(elapsedTime * 1.4)})`);
          aurora.addColorStop(0.7, `rgba(56, 189, 248, ${0.13 + 0.05 * Math.cos(elapsedTime * 1.1)})`);
          aurora.addColorStop(1, 'rgba(232, 121, 249, 0.04)');
          ctx.fillStyle = aurora;
          ctx.beginPath();
          ctx.moveTo(0, 12);
          ctx.bezierCurveTo(
            width * 0.3,
            30 + Math.sin(elapsedTime) * 10,
            width * 0.7,
            4 + Math.cos(elapsedTime) * 10,
            width,
            26,
          );
          ctx.lineTo(width, 84);
          ctx.lineTo(0, 84);
          ctx.closePath();
          ctx.fill();
        }

        // Reinforced concrete + packed snow ground pad
        const groundGrad = ctx.createLinearGradient(0, SURFACE_H - 26, 0, SURFACE_H);
        groundGrad.addColorStop(0, '#dbeafe');
        groundGrad.addColorStop(0.35, '#94a3b8');
        groundGrad.addColorStop(1, '#334155');
        ctx.fillStyle = groundGrad;
        ctx.fillRect(0, SURFACE_H - 22, width, 22);

        // Armored warehouse building with corrugated ribs, steel roof & floodlights
        const bX = Math.max(SHAFT_W + 20, width * 0.14);
        const bW = Math.min(220, width * 0.34);
        const bY = SURFACE_H - 92;
        if (opts.shadows) {
          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.fillRect(bX + 8, bY + 6, bW, 70);
        }
        const bGrad = ctx.createLinearGradient(bX, bY, bX, bY + 70);
        bGrad.addColorStop(0, '#7f1d1d');
        bGrad.addColorStop(0.6, '#5c1418');
        bGrad.addColorStop(1, '#2a0d12');
        ctx.fillStyle = bGrad;
        drawRoundedRect(ctx, bX, bY, bW, 70, 5);
        ctx.fill();
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Steel corrugated vertical lines
        if (opts.graphics) {
          ctx.strokeStyle = 'rgba(0,0,0,0.28)';
          ctx.lineWidth = 1.2;
          for (let wx = bX + 12; wx < bX + bW - 8; wx += 14) {
            ctx.beginPath();
            ctx.moveTo(wx, bY + 6);
            ctx.lineTo(wx, bY + 66);
            ctx.stroke();
          }
        }

        // Heavy snow-covered pitched roof
        ctx.fillStyle = '#e2e8f0';
        drawRoundedRect(ctx, bX - 8, bY - 9, bW + 16, 14, 6);
        ctx.fill();

        // Industrial warm tungsten windows with bloom cones
        for (let i = 0; i < 3; i++) {
          const wx = bX + 20 + (i * (bW - 44)) / 2.2;
          if (opts.effects) {
            const wGlow = ctx.createRadialGradient(wx + 9, bY + 30, 2, wx + 9, bY + 30, 28);
            wGlow.addColorStop(0, 'rgba(254, 240, 138, 0.5)');
            wGlow.addColorStop(1, 'rgba(254, 240, 138, 0)');
            ctx.fillStyle = wGlow;
            ctx.beginPath();
            ctx.arc(wx + 9, bY + 30, 28, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(wx, bY + 22, 18, 18);
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(wx, bY + 22, 18, 18);
        }

        // Tall riveted smokestack + directional smoke plume
        const stackX = bX + bW - 30;
        ctx.fillStyle = '#334155';
        ctx.fillRect(stackX, bY - 40, 16, 36);
        drawCautionStripes(ctx, stackX, bY - 36, 16, 6);
        if (opts.particles && Math.random() < 0.35 && particles.length < 180) {
          particles.push({
            x: stackX + 8,
            y: bY - 42,
            vx: 14 + Math.random() * 14,
            vy: -24 - Math.random() * 18,
            life: 0,
            maxLife: 1.7,
            size: 5 + Math.random() * 6,
            color: 'rgba(203, 213, 225, 0.42)',
            kind: 'smoke',
          });
        }

        // Floodlight tower casting realistic light across snowy yard
        const poleX = bX + bW + 14;
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(poleX, SURFACE_H - 22);
        ctx.lineTo(poleX, SURFACE_H - 102);
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(poleX - 3, SURFACE_H - 105, 8, 5);
        if (opts.effects) {
          const cone = ctx.createLinearGradient(poleX, SURFACE_H - 102, poleX + 80, SURFACE_H - 18);
          cone.addColorStop(0, 'rgba(254, 249, 195, 0.3)');
          cone.addColorStop(1, 'rgba(254, 249, 195, 0)');
          ctx.fillStyle = cone;
          ctx.beginPath();
          ctx.moveTo(poleX, SURFACE_H - 102);
          ctx.lineTo(poleX + 115, SURFACE_H - 20);
          ctx.lineTo(poleX - 30, SURFACE_H - 20);
          ctx.closePath();
          ctx.fill();
        }

        // Detailed Tactical Cargo Truck
        const truckX = bX + bW + 24 + Math.sin(elapsedTime * 0.55) * 6;
        if (truckX + 100 < width - 10) {
          drawRealisticTruck(ctx, truckX, SURFACE_H - 22, elapsedTime, opts.effects, opts.shadows);
        }

        // Decorated Christmas trees on surface
        drawChristmasTree(ctx, width - 52, SURFACE_H - 20, 1.05, elapsedTime, opts.effects, opts.shadows);
        if (width > 540) {
          drawChristmasTree(ctx, width - 112, SURFACE_H - 20, 0.78, elapsedTime + 1.2, opts.effects, opts.shadows);
        }

        // Hanging top garland across surface
        ctx.strokeStyle = '#14532d';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, 10);
        for (let x = 0; x <= width; x += 64) {
          ctx.quadraticCurveTo(x + 32, 24, x + 64, 10);
        }
        ctx.stroke();
        for (let x = 20; x < width; x += 28) {
          const col = ORNAMENT_COLORS[Math.floor(x / 28) % ORNAMENT_COLORS.length];
          const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 4 + x * 0.05);
          if (opts.effects) {
            ctx.fillStyle = col;
            ctx.globalAlpha = 0.35 * pulse;
            ctx.beginPath();
            ctx.arc(x, 16 + Math.sin(x * 0.08) * 3, 7, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x, 16 + Math.sin(x * 0.08) * 3, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Render detailed quadcopter OR clean cooldown badge (no infinite spam!)
        if (nowMs >= droneState.cooldownUntil || droneState.flyAway) {
          drawRealisticQuadcopter(ctx, droneState.x, droneState.y, elapsedTime, opts.effects);
        } else {
          const secLeft = Math.ceil((droneState.cooldownUntil - nowMs) / 1000);
          ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
          drawRoundedRect(ctx, width * 0.5 - 56, 30, 112, 24, 6);
          ctx.fill();
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = '#cbd5e1';
          ctx.font = 'bold 10px JetBrains Mono, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`Дрон через ${secLeft}с`, width * 0.5, 45);
        }
      }

      // === REINFORCED STEEL ELEVATOR SHAFT ===
      ctx.fillStyle = '#090f1a';
      ctx.fillRect(0, SURFACE_H, SHAFT_W, totalWorldHeight - SURFACE_H);
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(SHAFT_W, SURFACE_H);
      ctx.lineTo(SHAFT_W, totalWorldHeight);
      ctx.stroke();

      // Cross-bracing steel trusses & cables
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
      ctx.lineWidth = 1.4;
      const braceStart = Math.max(SURFACE_H, Math.floor(scrollY / 60) * 60);
      const braceEnd = Math.min(totalWorldHeight, scrollY + height + 60);
      for (let by = braceStart; by < braceEnd; by += 60) {
        ctx.beginPath();
        ctx.moveTo(4, by);
        ctx.lineTo(SHAFT_W - 4, by + 60);
        ctx.moveTo(SHAFT_W - 4, by);
        ctx.lineTo(4, by + 60);
        ctx.stroke();
      }

      // Armored Elevator Cab with illuminated window
      const elevCycle = (elapsedTime * 0.32) % 2;
      const elevNorm = elevCycle < 1 ? elevCycle : 2 - elevCycle;
      const elevY = Math.max(SURFACE_H + 6, scrollY + elevNorm * (height - 104));
      if (elevY < totalWorldHeight - 40) {
        ctx.fillStyle = '#991b1b';
        drawRoundedRect(ctx, 8, elevY, SHAFT_W - 16, 36, 4);
        ctx.fill();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(14, elevY + 6, SHAFT_W - 28, 12);
        drawCautionStripes(ctx, 10, elevY + 28, SHAFT_W - 20, 5);
      }

      // === VIEWPORT-CULLED 50 WORKSHOPS ===
      const startIdx = Math.max(0, Math.floor((scrollY - SURFACE_H) / FLOOR_H) - 1);
      const endIdx = Math.min(STATIONS.length - 1, Math.ceil((scrollY + height - SURFACE_H) / FLOOR_H) + 1);

      for (let i = startIdx; i <= endIdx; i++) {
        const def = STATIONS[i];
        const prog = state.stations[def.id];
        const y = SURFACE_H + i * FLOOR_H;
        const laneX = SHAFT_W;
        const laneW = width - SHAFT_W;
        const unlocked = Boolean(prog?.unlocked);

        // Background texture + tactical grading
        if (opts.graphics && patterns[def.textureKind]) {
          ctx.save();
          ctx.translate(laneX, y);
          ctx.fillStyle = patterns[def.textureKind]!;
          ctx.fillRect(0, 0, laneW, FLOOR_H);
          ctx.restore();
          ctx.fillStyle = unlocked ? 'rgba(6, 15, 24, 0.54)' : 'rgba(5, 10, 18, 0.84)';
          ctx.fillRect(laneX, y, laneW, FLOOR_H);
        } else {
          ctx.fillStyle = unlocked ? (i % 2 === 0 ? '#0f1f2d' : '#12222c') : '#09101c';
          ctx.fillRect(laneX, y, laneW, FLOOR_H);
        }

        // Riveted I-beam divider with snow frosting
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(laneX, y, laneW, 6);
        ctx.fillStyle = unlocked ? 'rgba(226, 232, 240, 0.72)' : 'rgba(148, 163, 184, 0.28)';
        ctx.fillRect(laneX, y + 5, laneW, 2.5);

        // Vertical structural steel pillars
        if (unlocked && opts.graphics) {
          ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
          ctx.fillRect(laneX + laneW * 0.45, y + 6, 8, FLOOR_H - 6);
          ctx.fillRect(width - 14, y + 6, 8, FLOOR_H - 6);
        }

        // Shimmer / metallic light sweep
        if (unlocked && opts.shimmer) {
          const sweepX = laneX + (((elapsedTime * 115 + i * 75) % (laneW + 200)) - 100);
          const shimGrad = ctx.createLinearGradient(sweepX - 70, y, sweepX + 70, y);
          shimGrad.addColorStop(0, 'rgba(255,255,255,0)');
          shimGrad.addColorStop(0.5, feverActive ? 'rgba(250,204,21,0.2)' : 'rgba(125,211,252,0.13)');
          shimGrad.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = shimGrad;
          ctx.fillRect(laneX, y + 6, laneW, FLOOR_H - 6);
        }

        // Festive ornaments along unlocked ceiling
        if (unlocked) {
          const step = Math.max(60, Math.floor(laneW / 7));
          for (let ox = laneX + 36; ox < width - 24; ox += step) {
            const col = ORNAMENT_COLORS[(i + Math.floor(ox / step)) % ORNAMENT_COLORS.length];
            const pulse = 0.6 + 0.4 * Math.sin(elapsedTime * 3.5 + i + ox * 0.04);
            if (opts.effects) {
              ctx.fillStyle = col;
              ctx.globalAlpha = 0.28 * pulse;
              ctx.beginPath();
              ctx.arc(ox, y + 13, 7, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.arc(ox, y + 13, 2.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        if (!unlocked) {
          const canAfford = state.cash >= def.unlockCost;
          const btnW = Math.min(laneW - 36, 370);
          const btnX = laneX + (laneW - btnW) / 2;
          const btnY = y + 30;
          drawRoundedRect(ctx, btnX, btnY, btnW, 62, 10);
          ctx.fillStyle = canAfford ? 'rgba(21, 128, 61, 0.94)' : 'rgba(15, 23, 42, 0.9)';
          ctx.fill();
          ctx.strokeStyle = canAfford ? '#fde047' : 'rgba(148, 163, 184, 0.32)';
          ctx.lineWidth = canAfford ? 2.2 : 1.2;
          ctx.stroke();

          ctx.fillStyle = '#f8fafc';
          ctx.font = 'bold 14px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`#${def.floorIndex + 1} ${def.name}`, btnX + btnW / 2, btnY + 25);

          ctx.fillStyle = canAfford ? '#fde047' : '#94a3b8';
          ctx.font = '600 12px JetBrains Mono, monospace';
          ctx.fillText(
            canAfford
              ? `🎄 Нажмите, чтобы открыть — ${formatMoney(def.unlockCost)}`
              : `🔒 Нужно ${formatMoney(def.unlockCost)}`,
            btnX + btnW / 2,
            btnY + 46,
          );
          continue;
        }

        // Overhead volumetric industrial spotlight
        if (opts.effects) {
          const lightX = laneX + Math.max(100, laneW * 0.74);
          const cone = ctx.createLinearGradient(lightX, y + 6, lightX, y + FLOOR_H);
          cone.addColorStop(0, `${def.accentColor}45`);
          cone.addColorStop(0.7, `${def.accentColor}12`);
          cone.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = cone;
          ctx.beginPath();
          ctx.moveTo(lightX - 24, y + 6);
          ctx.lineTo(lightX + 24, y + 6);
          ctx.lineTo(lightX + 100, y + FLOOR_H);
          ctx.lineTo(lightX - 100, y + FLOOR_H);
          ctx.closePath();
          ctx.fill();
        }

        // Heavy roller conveyor track
        const trackY = y + FLOOR_H - 18;
        ctx.fillStyle = '#090d16';
        ctx.fillRect(laneX + 6, trackY, laneW - 12, 12);
        const rollerShift = (elapsedTime * 40) % 18;
        ctx.fillStyle = '#64748b';
        for (let rx = laneX + 12 + rollerShift; rx < width - 16; rx += 18) {
          ctx.beginPath();
          ctx.arc(rx, trackY + 6, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Detailed Industrial Machine
        const cycleSec = getStationEffectiveCycleSeconds(def, prog, state);
        const speedFactor = Math.min(2.6, Math.max(0.7, def.cycleSeconds / cycleSec));
        drawRealisticMachine(
          ctx,
          def,
          laneX + Math.max(104, laneW * 0.76),
          y,
          FLOOR_H,
          elapsedTime,
          speedFactor,
          opts.graphics,
          opts.effects,
          opts.shadows,
        );

        // Detailed Articulated Tactical Worker
        const walkSpan = Math.max(24, laneW * 0.13);
        const walkWave = Math.sin(elapsedTime * 1.15 + i);
        const facing = Math.cos(elapsedTime * 1.15 + i) >= 0 ? 1 : -1;
        const wx = laneX + laneW * 0.56 + walkWave * walkSpan;
        drawRealisticWorker(
          ctx,
          wx,
          trackY + 1,
          facing,
          elapsedTime,
          i * 1.3,
          def.accentColor,
          i,
          prog.hasManager || prog.level > 0,
          opts.effects,
          opts.shadows,
        );

        // Sliding steel-strapped ore crate
        const crateX = width - 52 - prog.cycleProgress * (laneW - 84);
        ctx.fillStyle = def.crateColor;
        drawRoundedRect(ctx, crateX - 11, trackY - 14, 22, 14, 2);
        ctx.fill();
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,0.4)';
        ctx.fillRect(crateX - 11, trackY - 8, 22, 2);

        // Crisp readout plaque
        ctx.textAlign = 'left';
        const labelX = laneX + 14;
        const plaqueW = Math.min(272, laneW * 0.48);
        ctx.fillStyle = opts.shadows ? 'rgba(6, 12, 22, 0.78)' : 'rgba(9, 16, 32, 0.8)';
        drawRoundedRect(ctx, labelX, y + 19, plaqueW, 56, 7);
        ctx.fill();
        ctx.strokeStyle = prog.boostRemaining > 0 ? '#fde047' : `${def.accentColor}aa`;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 13px Outfit, sans-serif';
        ctx.fillText(`#${def.floorIndex + 1} ${def.name}`, labelX + 10, y + 37);

        const cycleOut = getStationCycleOutput(def, state);
        ctx.fillStyle = '#fde047';
        ctx.font = '600 11px JetBrains Mono, monospace';
        ctx.fillText(`Ур.${prog.level} · +${formatMoney(cycleOut)}/${cycleSec.toFixed(1)}с`, labelX + 10, y + 54);

        const barW = plaqueW - 20;
        ctx.fillStyle = 'rgba(15,23,42,0.95)';
        drawRoundedRect(ctx, labelX + 10, y + 61, barW, 6, 3);
        ctx.fill();
        ctx.fillStyle = prog.boostRemaining > 0 ? '#fde047' : def.accentColor;
        drawRoundedRect(ctx, labelX + 10, y + 61, Math.max(4, barW * prog.cycleProgress), 6, 3);
        ctx.fill();

        if (prog.hasManager) {
          ctx.fillStyle = '#16a34a';
          ctx.beginPath();
          ctx.arc(labelX + plaqueW - 10, y + 29, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 9px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('М', labelX + plaqueW - 10, y + 32);
        }

        // Crisp high-energy welding sparks & embers
        if (opts.particles && Math.random() < 0.14 && particles.length < 180) {
          particles.push({
            x: laneX + Math.max(104, laneW * 0.76) + (Math.random() - 0.5) * 24,
            y: y + FLOOR_H * 0.48,
            vx: (Math.random() - 0.5) * 95,
            vy: -35 - Math.random() * 55,
            life: 0,
            maxLife: 0.42 + Math.random() * 0.25,
            size: 2.2,
            color: i % 4 === 2 ? '#fde047' : def.crateColor,
            kind: 'spark',
          });
        }
      }

      // === PARTICLES WITH SPARK TRAILS ===
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        const prevX = p.x;
        const prevY = p.y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.kind === 'spark' || p.kind === 'confetti') p.vy += 170 * dt;
        const alpha = 1 - p.life / p.maxLife;
        ctx.globalAlpha = alpha;
        if (p.kind === 'spark' && opts.effects) {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(prevX, prevY);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (p.kind === 'smoke' ? 1 + p.life * 1.4 : 1), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;

      // === FLOATING CASH TEXTS ===
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.life += dt;
        if (ft.life >= ft.maxLife) {
          floatingTexts.splice(i, 1);
          continue;
        }
        ft.y += ft.vy * dt;
        ctx.globalAlpha = 1 - ft.life / ft.maxLife;
        ctx.font = 'bold 14px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // === FOREGROUND PARALLAX SNOWFALL ===
      if (opts.particles) {
        for (let i = 0; i < snow.length; i++) {
          const sf = snow[i];
          sf.y += sf.speed * sf.depth * dt;
          if (sf.y > 1.02) {
            sf.y = -0.02;
            sf.x = Math.random();
          }
          const sx = ((sf.x + Math.sin(elapsedTime * 0.9 + sf.phase) * sf.drift) % 1 + 1) % 1;
          ctx.fillStyle = `rgba(240, 249, 255, ${(0.35 + sf.depth * 0.55).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx * width, sf.y * height, sf.r * sf.depth, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle Warface-style cinematic vignette when shadows/effects enabled
      if (opts.shadows && opts.effects) {
        const vig = ctx.createRadialGradient(
          width * 0.5,
          height * 0.5,
          Math.min(width, height) * 0.35,
          width * 0.5,
          height * 0.5,
          Math.max(width, height) * 0.72,
        );
        vig.addColorStop(0, 'rgba(0,0,0,0)');
        vig.addColorStop(1, 'rgba(2, 6, 14, 0.45)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, width, height);
      }

      // Scroll position indicator
      const maxScroll = Math.max(1, totalWorldHeight - height);
      const barH = Math.max(32, (height / totalWorldHeight) * height);
      const barY = (scrollY / maxScroll) * (height - barH);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(width - 5, 0, 3, height);
      ctx.fillStyle = 'rgba(253,224,71,0.65)';
      ctx.fillRect(width - 5, barY, 3, barH);
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('wheel', handleWheel);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [floatingEventsRef, saveRef]);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full block touch-none cursor-grab active:cursor-grabbing"
      aria-label="Скроллируемые карьеры и цеха Мега Завода"
    />
  );
};
