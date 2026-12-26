import { useEffect, useRef } from 'react';
import backdropUrl from '../assets/images/tycoon_valley_backdrop_1798313297556.jpg';
import concreteUrl from '../assets/images/tex_concrete_floor_1798313297850.jpg';
import quarryUrl from '../assets/images/tex_ore_quarry_1798313298650.jpg';
import iridescentUrl from '../assets/images/tex_iridescent_workspace_1798316994825.jpg';
import foundryUrl from '../assets/images/tex_cyber_foundry_1798316992746.jpg';
import {
  STATIONS,
  formatMoney,
  getStationIncomePerSec,
  type GraphicsQuality,
  type TycoonSaveState,
} from '../tycoon/economy';

interface FactoryCanvasProps {
  state: TycoonSaveState;
  graphicsQuality: GraphicsQuality;
  onUnlockFloor: (stationId: string) => void;
  onCatchDrone: () => { cash: number; gems: number; rubies: number };
  onPulseEventRef?: React.MutableRefObject<((stationId: string, amount: number, isUpgrade?: boolean) => void) | null>;
}

interface FloatingCoin {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  text: string;
  color: string;
}

interface Spark {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface SteamPuff {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
}

interface SupplyDrone {
  active: boolean;
  x: number;
  y: number;
  dir: 1 | -1;
  speed: number;
  cooldown: number;
}

const MAX_FLOATS = 36;
const MAX_SPARKS = 110;
const MAX_STEAM = 28;

export function FactoryCanvas({
  state,
  graphicsQuality,
  onUnlockFloor,
  onCatchDrone,
  onPulseEventRef,
}: FactoryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const qualityRef = useRef<GraphicsQuality>(graphicsQuality);
  qualityRef.current = graphicsQuality;

  const callbacksRef = useRef({ onUnlockFloor, onCatchDrone });
  callbacksRef.current = { onUnlockFloor, onCatchDrone };

  const floatsRef = useRef<FloatingCoin[]>(
    Array.from({ length: MAX_FLOATS }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, text: '', color: '#fbbf24',
    })),
  );
  const sparksRef = useRef<Spark[]>(
    Array.from({ length: MAX_SPARKS }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0.6, size: 3, color: '#fbbf24',
    })),
  );
  const steamRef = useRef<SteamPuff[]>(
    Array.from({ length: MAX_STEAM }, () => ({
      active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1.4, radius: 5,
    })),
  );
  const droneRef = useRef<SupplyDrone>({
    active: false,
    x: -60,
    y: 34,
    dir: 1,
    speed: 64,
    cooldown: 4,
  });

  const floorPulseRef = useRef<Record<string, number>>({});
  const scrollYRef = useRef(0);
  const dragStateRef = useRef<{ active: boolean; startY: number; startScroll: number; moved: boolean }>({
    active: false,
    startY: 0,
    startScroll: 0,
    moved: false,
  });

  const layoutMetricsRef = useRef<{
    surfaceH: number;
    floorH: number;
    shaftX: number;
    shaftW: number;
    width: number;
    height: number;
    worldH: number;
  }>({ surfaceH: 84, floorH: 56, shaftX: 400, shaftW: 54, width: 640, height: 600, worldH: 760 });

  const spawnFloat = (x: number, y: number, text: string, color: string) => {
    const pool = floatsRef.current;
    for (let i = 0; i < pool.length; i++) {
      if (!pool[i].active) {
        pool[i].active = true;
        pool[i].x = x + (Math.random() - 0.5) * 20;
        pool[i].y = y;
        pool[i].vx = (Math.random() - 0.5) * 16;
        pool[i].vy = -48 - Math.random() * 18;
        pool[i].life = 0;
        pool[i].maxLife = 0.95;
        pool[i].text = text;
        pool[i].color = color;
        return;
      }
    }
  };

  const spawnSparks = (x: number, y: number, color: string, count = 8) => {
    const q = qualityRef.current;
    const adjusted =
      q === 'low'
        ? Math.max(2, Math.floor(count * 0.4))
        : q === 'ultra' || q === 'realistic'
        ? Math.ceil(count * 1.4)
        : count;
    const pool = sparksRef.current;
    let spawned = 0;
    for (let i = 0; i < pool.length && spawned < adjusted; i++) {
      if (!pool[i].active) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 110;
        pool[i].active = true;
        pool[i].x = x;
        pool[i].y = y;
        pool[i].vx = Math.cos(angle) * speed;
        pool[i].vy = Math.sin(angle) * speed - 32;
        pool[i].life = 0;
        pool[i].maxLife = 0.35 + Math.random() * 0.28;
        pool[i].size = 2.5 + Math.random() * 2.5;
        pool[i].color = color;
        spawned += 1;
      }
    }
  };

  const spawnSteam = (x: number, y: number) => {
    const pool = steamRef.current;
    for (let i = 0; i < pool.length; i++) {
      if (!pool[i].active) {
        pool[i].active = true;
        pool[i].x = x + (Math.random() - 0.5) * 4;
        pool[i].y = y;
        pool[i].vx = 8 + Math.random() * 12;
        pool[i].vy = -16 - Math.random() * 12;
        pool[i].life = 0;
        pool[i].maxLife = 1.2 + Math.random() * 0.6;
        pool[i].radius = 4 + Math.random() * 3.5;
        return;
      }
    }
  };

  useEffect(() => {
    if (!onPulseEventRef) return;
    onPulseEventRef.current = (stationId: string, amount: number, isUpgrade = false) => {
      const idx = STATIONS.findIndex((s) => s.id === stationId);
      if (idx < 0) return;
      const m = layoutMetricsRef.current;
      const fx = m.shaftX * 0.55;
      const fy = m.surfaceH + idx * m.floorH + m.floorH * 0.45;
      floorPulseRef.current[stationId] = 1;
      if (isUpgrade) {
        spawnFloat(fx, fy, 'УРОВЕНЬ + СКОРОСТЬ ▲', '#4ade80');
        spawnSparks(fx, fy, '#4ade80', 10);
      } else if (amount > 0) {
        spawnFloat(fx, fy, `+${formatMoney(amount)}`, STATIONS[idx].crateColor);
        spawnSparks(fx, fy, STATIONS[idx].accentColor, 6);
      }
    };
    return () => {
      onPulseEventRef.current = null;
    };
  }, [onPulseEventRef]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cacheKey = '';

    const loadImg = (src: string): HTMLImageElement => {
      const img = new Image();
      img.onload = () => {
        cacheKey = '';
      };
      img.src = src;
      return img;
    };
    const bgImg = loadImg(backdropUrl);
    const concreteImg = loadImg(concreteUrl);
    const quarryImg = loadImg(quarryUrl);
    const iridescentImg = loadImg(iridescentUrl);
    const foundryImg = loadImg(foundryUrl);

    let concreteTile: HTMLCanvasElement | null = null;
    let quarryTile: HTMLCanvasElement | null = null;
    let iridescentTile: HTMLCanvasElement | null = null;
    let foundryTile: HTMLCanvasElement | null = null;

    const bgCache = document.createElement('canvas');
    const bgCacheCtx = bgCache.getContext('2d');

    const buildTileCanvas = (img: HTMLImageElement, targetSize: number): HTMLCanvasElement | null => {
      if (!img.complete || img.naturalWidth === 0) return null;
      const off = document.createElement('canvas');
      off.width = targetSize;
      off.height = targetSize;
      const octx = off.getContext('2d');
      if (!octx) return null;
      octx.drawImage(img, 0, 0, targetSize, targetSize);
      return off;
    };

    const pickTile = (kind: string): HTMLCanvasElement | null => {
      if (kind === 'iridescent') return iridescentTile || concreteTile;
      if (kind === 'foundry') return foundryTile || quarryTile;
      if (kind === 'quarry') return quarryTile || iridescentTile;
      return concreteTile || iridescentTile;
    };

    const drawTiledTexture = (
      targetCtx: CanvasRenderingContext2D,
      tile: HTMLCanvasElement,
      x: number,
      y: number,
      width: number,
      height: number,
    ) => {
      const tw = tile.width;
      const th = tile.height;
      if (tw <= 0 || th <= 0) return;
      for (let py = y; py < y + height; py += th) {
        for (let px = x; px < x + width; px += tw) {
          targetCtx.drawImage(tile, px, py, tw, th);
        }
      }
    };

    const rebuildStaticBackdrop = (s: TycoonSaveState, quality: GraphicsQuality) => {
      const m = layoutMetricsRef.current;
      if (!bgCacheCtx) return;
      const { width: w, worldH, surfaceH, floorH, shaftX, shaftW } = m;
      bgCache.width = w;
      bgCache.height = worldH;

      // Sky & Industrial Valley Backdrop
      if (bgImg.complete && bgImg.naturalWidth > 0) {
        const scale = Math.max(w / bgImg.naturalWidth, (surfaceH + 24) / bgImg.naturalHeight);
        const dw = bgImg.naturalWidth * scale;
        const dh = bgImg.naturalHeight * scale;
        bgCacheCtx.drawImage(bgImg, w - dw, surfaceH - dh * 0.72, dw, dh);
      } else {
        const sky = bgCacheCtx.createLinearGradient(0, 0, 0, surfaceH);
        sky.addColorStop(0, '#0f1c3f');
        sky.addColorStop(1, '#3b1c4a');
        bgCacheCtx.fillStyle = sky;
        bgCacheCtx.fillRect(0, 0, w, surfaceH);
      }

      const skyScrim = bgCacheCtx.createLinearGradient(0, 0, 0, surfaceH);
      skyScrim.addColorStop(0, 'rgba(11, 19, 43, 0.36)');
      skyScrim.addColorStop(1, 'rgba(20, 16, 46, 0.14)');
      bgCacheCtx.fillStyle = skyScrim;
      bgCacheCtx.fillRect(0, 0, w, surfaceH);

      // Surface road & hazard stripes
      const roadY = surfaceH - 18;
      bgCacheCtx.fillStyle = '#1b2438';
      bgCacheCtx.fillRect(0, roadY, w, 18);
      bgCacheCtx.fillStyle = '#f59e0b';
      for (let hx = 0; hx < w; hx += 28) {
        bgCacheCtx.fillRect(hx, roadY + 13, 14, 5);
      }

      // Surface Dispatch Building + Smokestacks
      bgCacheCtx.fillStyle = '#152038';
      bgCacheCtx.fillRect(10, roadY - 46, 84, 46);
      bgCacheCtx.fillStyle = '#2563eb';
      bgCacheCtx.fillRect(10, roadY - 52, 84, 6);
      bgCacheCtx.fillStyle = '#334155';
      bgCacheCtx.fillRect(18, roadY - 68, 9, 16);
      bgCacheCtx.fillRect(32, roadY - 64, 8, 12);
      bgCacheCtx.fillStyle = '#38bdf8';
      bgCacheCtx.fillRect(18, roadY - 68, 9, 3);
      bgCacheCtx.fillRect(32, roadY - 64, 8, 3);
      bgCacheCtx.fillStyle = '#fbbf24';
      bgCacheCtx.fillRect(18, roadY - 38, 22, 16);
      bgCacheCtx.fillStyle = '#091022';
      bgCacheCtx.fillRect(50, roadY - 34, 34, 34);

      // Elevator Headframe
      bgCacheCtx.fillStyle = '#1e2c4a';
      bgCacheCtx.fillRect(shaftX - 2, 14, shaftW + 4, surfaceH - 14);
      bgCacheCtx.fillStyle = '#0e1629';
      bgCacheCtx.fillRect(shaftX + 4, 22, shaftW - 8, surfaceH - 24);
      bgCacheCtx.fillStyle = '#38bdf8';
      bgCacheCtx.beginPath();
      bgCacheCtx.arc(shaftX + shaftW / 2, 24, 9, 0, Math.PI * 2);
      bgCacheCtx.fill();
      bgCacheCtx.fillStyle = '#0f172a';
      bgCacheCtx.beginPath();
      bgCacheCtx.arc(shaftX + shaftW / 2, 24, 3.5, 0, Math.PI * 2);
      bgCacheCtx.fill();

      // 12 Workshops with vibrant iridescent/foundry workspace textures + Realistic volumetric lights
      const floorAreaW = shaftX - 8;
      const isRich = quality === 'ultra' || quality === 'realistic';
      for (let i = 0; i < STATIONS.length; i++) {
        const def = STATIONS[i];
        const prog = s.stations[def.id];
        const fy = surfaceH + i * floorH;

        bgCacheCtx.save();
        bgCacheCtx.beginPath();
        bgCacheCtx.rect(0, fy, floorAreaW, floorH);
        bgCacheCtx.clip();

        const tile = pickTile(def.textureKind);

        if (!prog?.unlocked) {
          // Colorful iridescent blueprint (zero flat gray!)
          const bpGrad = bgCacheCtx.createLinearGradient(0, fy, floorAreaW, fy + floorH);
          bpGrad.addColorStop(0, `${def.accentColor}30`);
          bpGrad.addColorStop(0.5, '#121936');
          bpGrad.addColorStop(1, '#1e133b');
          bgCacheCtx.fillStyle = bpGrad;
          bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);

          if (tile && quality !== 'low') {
            bgCacheCtx.globalAlpha = 0.28;
            drawTiledTexture(bgCacheCtx, tile, 0, fy, floorAreaW, floorH);
            bgCacheCtx.globalAlpha = 1;
          }

          bgCacheCtx.strokeStyle = `${def.accentColor}2e`;
          bgCacheCtx.lineWidth = 1;
          for (let gx = -floorH; gx < floorAreaW + floorH; gx += 24) {
            bgCacheCtx.beginPath();
            bgCacheCtx.moveTo(gx, fy + floorH);
            bgCacheCtx.lineTo(gx + floorH, fy);
            bgCacheCtx.stroke();
          }

          bgCacheCtx.fillStyle = `${def.accentColor}66`;
          bgCacheCtx.fillRect(0, fy, floorAreaW, 2);
          bgCacheCtx.fillRect(0, fy + floorH - 2, floorAreaW, 2);
        } else {
          // Unlocked Workspace Textured Interior
          if (tile) {
            drawTiledTexture(bgCacheCtx, tile, 0, fy, floorAreaW, floorH);
          } else {
            const fb = bgCacheCtx.createLinearGradient(0, fy, floorAreaW, fy + floorH);
            fb.addColorStop(0, '#101d38');
            fb.addColorStop(1, '#1d1438');
            bgCacheCtx.fillStyle = fb;
            bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);
          }

          // Iridescent color wash so every workshop radiates distinct vibrant hue
          const tint = bgCacheCtx.createLinearGradient(0, fy, floorAreaW, fy);
          tint.addColorStop(0, `${def.accentColor}28`);
          tint.addColorStop(0.55, 'rgba(11, 18, 38, 0.34)');
          tint.addColorStop(1, `${def.crateColor}22`);
          bgCacheCtx.fillStyle = tint;
          bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);

          // Overhead Spotlight Cones & Floor Specular Sheen
          if (quality !== 'low') {
            const lampPositions = isRich
              ? [floorAreaW * 0.2, floorAreaW * 0.52, floorAreaW * 0.82]
              : [floorAreaW * 0.3, floorAreaW * 0.7];
            for (const lx of lampPositions) {
              // Realistic volumetric trapezoidal cone + soft pool
              if (quality === 'realistic') {
                const cone = bgCacheCtx.createLinearGradient(lx, fy + 6, lx, fy + floorH - 8);
                cone.addColorStop(0, `${def.crateColor}55`);
                cone.addColorStop(1, 'rgba(0,0,0,0)');
                bgCacheCtx.fillStyle = cone;
                bgCacheCtx.beginPath();
                bgCacheCtx.moveTo(lx - 8, fy + 7);
                bgCacheCtx.lineTo(lx + 8, fy + 7);
                bgCacheCtx.lineTo(lx + 38, fy + floorH - 8);
                bgCacheCtx.lineTo(lx - 38, fy + floorH - 8);
                bgCacheCtx.closePath();
                bgCacheCtx.fill();
              } else {
                const lampGrad = bgCacheCtx.createRadialGradient(lx, fy + 6, 4, lx, fy + floorH * 0.55, floorH * 0.9);
                lampGrad.addColorStop(0, `${def.accentColor}44`);
                lampGrad.addColorStop(1, 'rgba(0,0,0,0)');
                bgCacheCtx.fillStyle = lampGrad;
                bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);
              }

              // Fixture housing
              bgCacheCtx.fillStyle = '#1e293b';
              bgCacheCtx.fillRect(lx - 10, fy + 4, 20, 4);
              bgCacheCtx.fillStyle = def.crateColor;
              bgCacheCtx.fillRect(lx - 6, fy + 7, 12, 2);
            }
          }

          // Realistic ambient occlusion ceiling/floor beams + specular strip
          if (quality === 'realistic') {
            const ao = bgCacheCtx.createLinearGradient(0, fy, 0, fy + 16);
            ao.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
            ao.addColorStop(1, 'rgba(2, 6, 23, 0)');
            bgCacheCtx.fillStyle = ao;
            bgCacheCtx.fillRect(0, fy, floorAreaW, 16);

            // Polished metallic floor sheen strip
            bgCacheCtx.fillStyle = `${def.crateColor}44`;
            bgCacheCtx.fillRect(0, fy + floorH - 7, floorAreaW, 2);
          }

          bgCacheCtx.fillStyle = '#0e172a';
          bgCacheCtx.fillRect(0, fy, floorAreaW, 5);
          bgCacheCtx.fillStyle = '#18243f';
          bgCacheCtx.fillRect(0, fy + floorH - 8, floorAreaW, 8);
          bgCacheCtx.fillStyle = def.accentColor;
          bgCacheCtx.fillRect(0, fy + floorH - 8, floorAreaW, 2);

          if (isRich) {
            bgCacheCtx.fillStyle = 'rgba(103, 232, 249, 0.08)';
            bgCacheCtx.fillRect(floorAreaW * 0.42, fy + 5, 4, floorH - 13);
            bgCacheCtx.fillRect(floorAreaW * 0.78, fy + 5, 4, floorH - 13);
          }
        }
        bgCacheCtx.restore();
      }

      // Iridescent Elevator Shaft
      const shaftGrad = bgCacheCtx.createLinearGradient(shaftX, surfaceH, shaftX + shaftW, worldH);
      shaftGrad.addColorStop(0, '#0f1b38');
      shaftGrad.addColorStop(0.5, '#19133a');
      shaftGrad.addColorStop(1, '#0b2230');
      bgCacheCtx.fillStyle = shaftGrad;
      bgCacheCtx.fillRect(shaftX, surfaceH, shaftW, worldH - surfaceH);
      bgCacheCtx.strokeStyle = '#38bdf8';
      bgCacheCtx.lineWidth = 1.5;
      bgCacheCtx.strokeRect(shaftX, surfaceH, shaftW, worldH - surfaceH);
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const q = qualityRef.current;
      const maxDpr = q === 'low' ? 1 : q === 'medium' ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(260, Math.floor(rect.height));
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const surfaceH = w >= 1024 ? 82 : 70;
      const floorH = Math.max(54, Math.floor((h - surfaceH - 12) / STATIONS.length));
      const worldH = surfaceH + STATIONS.length * floorH + 8;
      const shaftW = Math.max(38, Math.min(58, Math.floor(w * 0.09)));
      const shaftX = w - shaftW - 8;
      layoutMetricsRef.current = { surfaceH, floorH, shaftX, shaftW, width: w, height: h, worldH };
      scrollYRef.current = Math.max(0, Math.min(scrollYRef.current, Math.max(0, worldH - h)));
      cacheKey = '';
    };

    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let rafId = 0;
    let lastTs = performance.now();
    let animTime = 0;
    let lastDrawTime = 0;
    let steamAccum = 0;
    let feverSparkAccum = 0;
    let lastAppliedQuality = qualityRef.current;

    const drawFrame = (now: number) => {
      rafId = requestAnimationFrame(drawFrame);
      if (now - lastDrawTime < 15) return;
      lastDrawTime = now;

      const quality = qualityRef.current;
      if (quality !== lastAppliedQuality) {
        lastAppliedQuality = quality;
        resize();
      }

      const rawDt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      animTime += rawDt;

      if (!concreteTile && concreteImg.complete && concreteImg.naturalWidth > 0) {
        concreteTile = buildTileCanvas(concreteImg, 128);
        cacheKey = '';
      }
      if (!quarryTile && quarryImg.complete && quarryImg.naturalWidth > 0) {
        quarryTile = buildTileCanvas(quarryImg, 128);
        cacheKey = '';
      }
      if (!iridescentTile && iridescentImg.complete && iridescentImg.naturalWidth > 0) {
        iridescentTile = buildTileCanvas(iridescentImg, 144);
        cacheKey = '';
      }
      if (!foundryTile && foundryImg.complete && foundryImg.naturalWidth > 0) {
        foundryTile = buildTileCanvas(foundryImg, 144);
        cacheKey = '';
      }

      const s = stateRef.current;
      const m = layoutMetricsRef.current;
      const { width: w, height: h, worldH, surfaceH, floorH, shaftX, shaftW } = m;
      const feverActive = s.feverRemaining > 0 || s.rubyUpgrades.includes('cheat_perm_fever');
      const isRich = quality === 'ultra' || quality === 'realistic';
      const isRealistic = quality === 'realistic';

      const unlockedMask = STATIONS.map((st) => (s.stations[st.id]?.unlocked ? '1' : '0')).join('');
      const nextKey = `${w}x${worldH}:${quality}:${unlockedMask}:${bgImg.complete && bgImg.naturalWidth > 0 ? 1 : 0}:${concreteTile ? 1 : 0}:${quarryTile ? 1 : 0}:${iridescentTile ? 1 : 0}:${foundryTile ? 1 : 0}`;
      if (nextKey !== cacheKey) {
        rebuildStaticBackdrop(s, quality);
        cacheKey = nextKey;
      }

      const maxScroll = Math.max(0, worldH - h);
      const scrollY = Math.max(0, Math.min(maxScroll, scrollYRef.current));
      scrollYRef.current = scrollY;

      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.translate(0, -scrollY);
      ctx.drawImage(bgCache, 0, 0);

      // Ambient drifting clouds across sky
      if (isRich) {
        ctx.fillStyle = isRealistic ? 'rgba(186, 230, 253, 0.13)' : 'rgba(255, 255, 255, 0.08)';
        for (let ci = 0; ci < 3; ci++) {
          const cx = ((animTime * (10 + ci * 4) + ci * 210) % (w + 120)) - 60;
          const cy = 14 + ci * 11;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 26, 7, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + 14, cy - 3, 18, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Smokestack steam emission
      const roadY = surfaceH - 18;
      if (quality !== 'low') {
        steamAccum += rawDt;
        const interval = isRich ? 0.2 : 0.42;
        if (steamAccum >= interval) {
          steamAccum = 0;
          spawnSteam(22, roadY - 70);
          if (isRich) spawnSteam(36, roadY - 66);
        }
      }
      const steamPool = steamRef.current;
      for (let i = 0; i < steamPool.length; i++) {
        const st = steamPool[i];
        if (!st.active) continue;
        st.life += rawDt;
        if (st.life >= st.maxLife) {
          st.active = false;
          continue;
        }
        st.x += st.vx * rawDt;
        st.y += st.vy * rawDt;
        const t = st.life / st.maxLife;
        ctx.globalAlpha = (1 - t) * (isRealistic ? 0.45 : 0.34);
        ctx.fillStyle = feverActive ? '#67e8f9' : isRealistic && t < 0.28 ? '#fed7aa' : '#e2e8f0';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius + t * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (feverActive && quality !== 'low') {
        feverSparkAccum += rawDt;
        if (feverSparkAccum >= 0.14) {
          feverSparkAccum = 0;
          spawnSparks(
            Math.random() * (shaftX - 20),
            surfaceH + Math.random() * (worldH - surfaceH),
            Math.random() > 0.5 ? '#38bdf8' : '#fde047',
            3,
          );
        }
      }

      // Golden Supply Drone
      const drone = droneRef.current;
      if (!drone.active) {
        drone.cooldown -= rawDt;
        if (drone.cooldown <= 0) {
          drone.active = true;
          drone.dir = Math.random() > 0.5 ? 1 : -1;
          drone.x = drone.dir === 1 ? -34 : w + 34;
          drone.y = Math.max(22, surfaceH * 0.36);
          drone.speed = Math.max(48, Math.min(82, w * 0.11));
        }
      } else {
        drone.x += drone.dir * drone.speed * rawDt;
        drone.y = Math.max(22, surfaceH * 0.36) + Math.sin(animTime * 4.5) * 4;
        if ((drone.dir === 1 && drone.x > w + 45) || (drone.dir === -1 && drone.x < -45)) {
          drone.active = false;
          drone.cooldown = 12 + Math.random() * 8;
        } else {
          drawSupplyDrone(ctx, drone.x, drone.y, animTime, isRich, isRealistic);
        }
      }

      // Surface Delivery Truck with Real-Time Ground Shadow in Realistic mode
      const truckCycle = (animTime * (feverActive ? 0.5 : 0.28)) % 1;
      const truckT = truckCycle < 0.5 ? truckCycle * 2 : 2 - truckCycle * 2;
      const truckStartX = 104;
      const truckEndX = Math.max(truckStartX + 30, shaftX - 66);
      const truckX = truckStartX + (truckEndX - truckStartX) * truckT;
      const truckDir = truckCycle < 0.5 ? 1 : -1;
      drawCargoTruck(ctx, truckX, roadY, truckDir, s.adBoostRemaining > 0 || feverActive, isRealistic);

      // 12 Workshops Dynamic Rendering
      const floorAreaW = shaftX - 8;
      for (let i = 0; i < STATIONS.length; i++) {
        const def = STATIONS[i];
        const prog = s.stations[def.id];
        const fy = surfaceH + i * floorH;
        const pulse = floorPulseRef.current[def.id] || 0;
        if (pulse > 0) {
          floorPulseRef.current[def.id] = Math.max(0, pulse - rawDt * 3.5);
        }

        if (!prog?.unlocked) {
          const canBuy = s.cash >= def.unlockCost;
          if (quality !== 'low') {
            const scanX = ((animTime * 95 + i * 70) % (floorAreaW - 36)) + 12;
            ctx.fillStyle = canBuy ? 'rgba(251, 191, 36, 0.24)' : `${def.accentColor}26`;
            ctx.fillRect(scanX, fy + 4, 22, floorH - 8);
          }

          ctx.strokeStyle = canBuy ? '#fbbf24' : `${def.accentColor}88`;
          ctx.lineWidth = canBuy ? 2 : 1.2;
          ctx.strokeRect(10, fy + 4, floorAreaW - 20, floorH - 8);

          ctx.fillStyle = canBuy ? '#fbbf24' : def.accentColor;
          ctx.beginPath();
          ctx.arc(24, fy + floorH / 2, 4.5, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = canBuy ? '#fde68a' : def.crateColor;
          ctx.font = floorAreaW < 380 ? '700 11px "Outfit", sans-serif' : '700 12px "Outfit", sans-serif';
          ctx.textBaseline = 'middle';
          const lockedLabel =
            floorAreaW < 380
              ? `${i + 1}. ${def.name} · ${formatMoney(def.unlockCost)}`
              : `Этаж ${i + 1}. ${def.name} — Купить за ${formatMoney(def.unlockCost)}`;
          ctx.fillText(lockedLabel, 35, fy + floorH / 2);
          continue;
        }

        if (pulse > 0) {
          ctx.fillStyle = `rgba(103, 232, 249, ${pulse * 0.22})`;
          ctx.fillRect(0, fy, floorAreaW, floorH);
        }

        // Moving Conveyor Belt
        const beltX = Math.min(114, floorAreaW * 0.24);
        const beltW = floorAreaW - beltX - 16;
        const beltY = fy + floorH - 16;
        if (isRealistic) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.fillRect(beltX + 2, beltY + 8, beltW, 4);
        }
        ctx.fillStyle = '#0c1324';
        ctx.fillRect(beltX, beltY, beltW, 8);
        const levelSpeedFactor = 1 + Math.min(3.5, Math.sqrt(Math.max(0, prog.level - 1)) * 0.14);
        const speedScale =
          levelSpeedFactor *
          (prog.boostRemaining > 0 ? 1.8 : 1) *
          (s.adBoostRemaining > 0 ? 1.35 : 1) *
          (feverActive ? 1.9 : 1);
        const treadShift = (animTime * 42 * speedScale) % 18;
        ctx.fillStyle = feverActive ? '#38bdf8' : def.accentColor;
        ctx.globalAlpha = feverActive ? 0.9 : 0.42;
        for (let tx = beltX + treadShift; tx < beltX + beltW - 4; tx += 18) {
          ctx.fillRect(tx, beltY + 2, 7, 4);
        }
        ctx.globalAlpha = 1;

        for (let c = 0; c < 3; c++) {
          const ct = (animTime * 0.28 * speedScale + c / 3) % 1;
          const cx = beltX + ct * (beltW - 16);
          if (isRealistic) {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
            ctx.fillRect(cx + 2, beltY - 1, 12, 3);
          }
          ctx.fillStyle = feverActive ? '#fde047' : def.crateColor;
          ctx.fillRect(cx, beltY - 9, 11, 8);
          if (isRealistic) {
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fillRect(cx + 1, beltY - 8, 9, 2);
          }
          ctx.strokeStyle = '#0b1222';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(cx, beltY - 9, 11, 8);
        }

        const machineT = animTime * (1.8 + Math.min(3, prog.level * 0.04)) * Math.min(4, speedScale);
        drawStationMachine(ctx, def.id, 34, fy + floorH - 8, machineT, def.accentColor, prog.hasManager, isRealistic);

        const badgeW = Math.min(198, floorAreaW * 0.54);
        ctx.fillStyle = 'rgba(10, 17, 36, 0.85)';
        ctx.fillRect(10, fy + 6, badgeW, 17);

        ctx.fillStyle = '#f8fafc';
        ctx.font = floorAreaW < 380 ? '700 10px "Outfit", sans-serif' : '700 11px "Outfit", sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${i + 1}. ${def.name} · Ур.${prog.level}`, 15, fy + 14.5);

        const rate = getStationIncomePerSec(def, s);
        const rateText = `АВТО · ${formatMoney(rate)}/с`;
        ctx.font = '700 10px "JetBrains Mono", monospace';
        const rateW = Math.min(148, ctx.measureText(rateText).width + 12);
        ctx.fillStyle = 'rgba(10, 17, 36, 0.85)';
        ctx.fillRect(floorAreaW - rateW - 6, fy + 6, rateW, 17);
        ctx.fillStyle = feverActive ? '#67e8f9' : '#86efac';
        ctx.textAlign = 'right';
        ctx.fillText(rateText, floorAreaW - 12, fy + 14.5);
        ctx.textAlign = 'left';

        const barW = Math.min(150, floorAreaW * 0.34);
        const barX = floorAreaW - barW - 10;
        const barY = fy + 24;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(barX, barY, barW, 4);
        ctx.fillStyle = feverActive ? '#38bdf8' : prog.boostRemaining > 0 ? '#fde047' : def.accentColor;
        ctx.fillRect(barX, barY, barW * Math.min(1, Math.max(0.04, prog.cycleProgress)), 4);

        if (prog.boostRemaining > 0 || feverActive) {
          ctx.strokeStyle = feverActive ? '#38bdf8' : '#fbbf24';
          ctx.lineWidth = 1.8;
          ctx.strokeRect(2, fy + 2, floorAreaW - 4, floorH - 4);
        }
      }

      // Vertical Cargo Elevator Moving Cab across all unlocked floors
      const unlockedFloors = STATIONS.filter((st) => s.stations[st.id]?.unlocked).length;
      const maxTravel = Math.max(floorH, unlockedFloors * floorH - floorH * 0.4);
      const elevWave = (Math.sin(animTime * (feverActive ? 2.4 : 1.35)) + 1) * 0.5;
      const cabY = surfaceH + 8 + elevWave * maxTravel;
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(shaftX + shaftW / 2, 24);
      ctx.lineTo(shaftX + shaftW / 2, cabY);
      ctx.stroke();

      if (isRealistic) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(shaftX + 9, cabY + 4, shaftW - 14, 24);
      }
      ctx.fillStyle = feverActive ? '#38bdf8' : '#f59e0b';
      ctx.fillRect(shaftX + 7, cabY, shaftW - 14, 22);
      ctx.fillStyle = '#091224';
      ctx.fillRect(shaftX + 12, cabY + 4, shaftW - 24, 9);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(shaftX + 14, cabY + 15, 10, 5);

      // Pooled Sparks & Floating Text
      const sparks = sparksRef.current;
      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        if (!sp.active) continue;
        sp.life += rawDt;
        if (sp.life >= sp.maxLife) {
          sp.active = false;
          continue;
        }
        sp.vy += 240 * rawDt;
        sp.x += sp.vx * rawDt;
        sp.y += sp.vy * rawDt;
        ctx.globalAlpha = 1 - sp.life / sp.maxLife;
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.x - sp.size * 0.5, sp.y - sp.size * 0.5, sp.size, sp.size);
      }
      ctx.globalAlpha = 1;

      const floats = floatsRef.current;
      for (let i = 0; i < floats.length; i++) {
        const fl = floats[i];
        if (!fl.active) continue;
        fl.life += rawDt;
        if (fl.life >= fl.maxLife) {
          fl.active = false;
          continue;
        }
        fl.x += fl.vx * rawDt;
        fl.y += fl.vy * rawDt;
        ctx.globalAlpha = 1 - Math.pow(fl.life / fl.maxLife, 1.5);
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0b0d10';
        ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
      ctx.restore();

      // Scroll thumb indicator when world exceeds viewport
      if (maxScroll > 4) {
        const trackH = h - 24;
        const thumbH = Math.max(28, (h / worldH) * trackH);
        const thumbY = 12 + (scrollY / maxScroll) * (trackH - thumbH);
        ctx.fillStyle = 'rgba(103, 232, 249, 0.45)';
        ctx.fillRect(w - 4, thumbY, 3, thumbH);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const m = layoutMetricsRef.current;
    const maxScroll = Math.max(0, m.worldH - m.height);
    if (maxScroll <= 0) return;
    scrollYRef.current = Math.max(0, Math.min(maxScroll, scrollYRef.current + e.deltaY * 0.65));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragStateRef.current = {
      active: true,
      startY: e.clientY,
      startScroll: scrollYRef.current,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragStateRef.current;
    if (!d.active) return;
    const delta = d.startY - e.clientY;
    if (Math.abs(delta) > 6) {
      d.moved = true;
      const m = layoutMetricsRef.current;
      const maxScroll = Math.max(0, m.worldH - m.height);
      scrollYRef.current = Math.max(0, Math.min(maxScroll, d.startScroll + delta));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const wasDragged = dragStateRef.current.moved;
    dragStateRef.current.active = false;
    if (wasDragged) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top + scrollYRef.current;
    const m = layoutMetricsRef.current;
    const s = stateRef.current;

    const drone = droneRef.current;
    if (drone.active && Math.hypot(x - drone.x, y - drone.y) <= 36) {
      drone.active = false;
      drone.cooldown = 14 + Math.random() * 8;
      const reward = callbacksRef.current.onCatchDrone();
      spawnFloat(drone.x, drone.y - 8, `+${formatMoney(reward.cash)}`, '#fde047');
      spawnFloat(drone.x + 18, drone.y + 10, `+${reward.gems} 💎`, '#34d399');
      if (reward.rubies > 0) {
        spawnFloat(drone.x - 16, drone.y + 14, `+${reward.rubies} ♦ РУБИН!`, '#fb7185');
      }
      spawnSparks(drone.x, drone.y, '#fbbf24', 20);
      return;
    }

    // Pure auto-production: unlocked floors do NOT pay on tap; locked affordable floors unlock!
    if (y >= m.surfaceH) {
      const floorIdx = Math.max(0, Math.min(STATIONS.length - 1, Math.floor((y - m.surfaceH) / m.floorH)));
      const def = STATIONS[floorIdx];
      const prog = s.stations[def.id];
      if (prog && !prog.unlocked && s.cash >= def.unlockCost) {
        floorPulseRef.current[def.id] = 1;
        spawnFloat(x, y - 6, 'ЦЕХ КУПЛЕН · АВТО!', '#4ade80');
        spawnSparks(x, y, '#4ade80', 14);
        callbacksRef.current.onUnlockFloor(def.id);
      }
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => { dragStateRef.current.active = false; }}
      data-testid="factory-canvas"
      className="h-full w-full cursor-grab active:cursor-grabbing select-none block touch-none"
    />
  );
}

function drawSupplyDrone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  rich: boolean,
  realistic: boolean,
) {
  ctx.save();
  ctx.translate(x, y);

  if (rich) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, realistic ? 34 : 26);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.42)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, realistic ? 34 : 26, 0, Math.PI * 2);
    ctx.fill();
  }

  const rotorW = 11 + Math.sin(t * 28) * 5;
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-13 - rotorW * 0.5, -12, rotorW, 2.5);
  ctx.fillRect(13 - rotorW * 0.5, -12, rotorW, 2.5);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-14, -10, 2, 5);
  ctx.fillRect(12, -10, 2, 5);

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(-18, -6, 36, 11, 5);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#fb7185';
  ctx.fillRect(-7, 5, 14, 9);
  ctx.strokeStyle = '#881337';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-7, 5, 14, 9);

  ctx.fillStyle = Math.sin(t * 10) > 0 ? '#fef08a' : '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, -1, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCargoTruck(
  ctx: CanvasRenderingContext2D,
  x: number,
  roadY: number,
  dir: number,
  boosted: boolean,
  realistic: boolean,
) {
  ctx.save();
  ctx.translate(x + 28, roadY);
  ctx.scale(dir, 1);

  if (realistic) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 29, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Warm headlight cone
    ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
    ctx.beginPath();
    ctx.moveTo(24, -12);
    ctx.lineTo(54, -20);
    ctx.lineTo(54, -2);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = boosted ? '#f59e0b' : '#38bdf8';
  ctx.fillRect(-26, -24, 34, 18);
  if (realistic) {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-25, -24, 32, 4);
  }
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(-22, -20, 12, 8);
  ctx.fillStyle = '#d97706';
  ctx.fillRect(9, -20, 15, 14);
  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(15, -18, 7, 6);
  ctx.fillStyle = '#090b0e';
  for (const wx of [-18, -2, 17]) {
    ctx.beginPath();
    ctx.arc(wx, -4, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStationMachine(
  ctx: CanvasRenderingContext2D,
  id: string,
  x: number,
  floorY: number,
  t: number,
  accent: string,
  hasManager: boolean,
  realistic: boolean,
) {
  ctx.save();
  ctx.translate(x, floorY);

  if (realistic) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.beginPath();
    ctx.ellipse(2, 0, 22, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (id === 'quarry') {
    const bob = Math.sin(t * 3.2) * 3;
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(-8, -22 + bob * 0.4, 14, 14);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(-1, -24 + bob * 0.4, 7, Math.PI, 0);
    ctx.fill();
    ctx.save();
    ctx.translate(8, -14 + bob);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, -3, 18, 6);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(18, -5);
    ctx.lineTo(28, 0);
    ctx.lineTo(18, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (id === 'crusher') {
    for (const [gx, dir] of [[-8, 1], [10, -1]] as const) {
      ctx.save();
      ctx.translate(gx, -18);
      ctx.rotate(t * dir);
      ctx.fillStyle = '#475569';
      ctx.fillRect(-10, -3, 20, 6);
      ctx.fillRect(-3, -10, 6, 20);
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.restore();
    }
  } else if (id === 'smelter') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-16, -32, 34, 32);
    const glow = 0.65 + Math.sin(t * 3) * 0.35;
    ctx.fillStyle = `rgba(249, 115, 22, ${glow})`;
    ctx.fillRect(-10, -23, 22, 15);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-5, -17, 12, 7);
  } else if (id === 'assembly') {
    const swing = Math.sin(t * 2.2) * 0.45;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-10, -9, 22, 9);
    ctx.save();
    ctx.translate(0, -9);
    ctx.rotate(swing - 0.3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-3, -18, 6, 18);
    ctx.translate(0, -18);
    ctx.rotate(-swing * 1.4 + 0.9);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-2, -14, 4, 14);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -15, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (id === 'logistics' || id === 'gravport') {
    const hoverY = -22 + Math.sin(t * 2.8) * 4;
    ctx.fillStyle = id === 'gravport' ? '#312e81' : '#4c1d95';
    ctx.fillRect(-14, hoverY, 28, 9);
    ctx.fillStyle = accent;
    ctx.fillRect(-20, hoverY - 4, 12, 2);
    ctx.fillRect(8, hoverY - 4, 12, 2);
    ctx.fillStyle = '#c4b5fd';
    ctx.fillRect(-7, hoverY + 9, 14, 9);
  } else if (id === 'cryo' || id === 'nanoforge') {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-14, -30, 28, 30);
    const pulse = 0.65 + 0.35 * Math.sin(t * 3.5);
    ctx.fillStyle = accent;
    ctx.globalAlpha = pulse;
    ctx.fillRect(-8, -26, 16, 20);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(-3, -22, 6, 12);
  } else if (id === 'plasma' || id === 'orbital') {
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(-16, -28, 32, 28);
    ctx.save();
    ctx.translate(0, -16);
    ctx.rotate(t * 2.4);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 1.4);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -16, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Reactor / Singularity spinning core
    ctx.fillStyle = '#141936';
    ctx.fillRect(-14, -32, 28, 32);
    ctx.save();
    ctx.translate(0, -17);
    ctx.rotate(t * 1.8);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.restore();
    ctx.fillStyle = id === 'singularity' ? '#f0abfc' : '#86efac';
    ctx.beginPath();
    ctx.arc(0, -17, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hasManager) {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(-20, -28, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
