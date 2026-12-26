import { useEffect, useRef } from 'react';
import backdropUrl from '../assets/images/tycoon_valley_backdrop_1798313297556.jpg';
import concreteUrl from '../assets/images/tex_concrete_floor_1798313297850.jpg';
import quarryUrl from '../assets/images/tex_ore_quarry_1798313298650.jpg';
import {
  STATIONS,
  formatMoney,
  getManualTapReward,
  getStationIncomePerSec,
  type GraphicsQuality,
  type TycoonSaveState,
} from '../tycoon/economy';

interface FactoryCanvasProps {
  state: TycoonSaveState;
  graphicsQuality: GraphicsQuality;
  comboMultiplier: number;
  onTapFloor: (stationId: string) => void;
  onUnlockFloor: (stationId: string) => void;
  onCatchDrone: () => { cash: number; gems: number };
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
const MAX_SPARKS = 80;
const MAX_STEAM = 24;

export function FactoryCanvas({
  state,
  graphicsQuality,
  comboMultiplier,
  onTapFloor,
  onUnlockFloor,
  onCatchDrone,
  onPulseEventRef,
}: FactoryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const qualityRef = useRef<GraphicsQuality>(graphicsQuality);
  qualityRef.current = graphicsQuality;
  const comboRef = useRef(comboMultiplier);
  comboRef.current = comboMultiplier;

  const callbacksRef = useRef({ onTapFloor, onUnlockFloor, onCatchDrone });
  callbacksRef.current = { onTapFloor, onUnlockFloor, onCatchDrone };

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
    speed: 62,
    cooldown: 5,
  });

  const floorPulseRef = useRef<Record<string, number>>({});
  const layoutMetricsRef = useRef<{
    surfaceH: number;
    floorH: number;
    shaftX: number;
    shaftW: number;
    width: number;
    height: number;
  }>({ surfaceH: 88, floorH: 82, shaftX: 400, shaftW: 54, width: 640, height: 600 });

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
    const adjusted = q === 'low' ? Math.max(2, Math.floor(count * 0.4)) : q === 'ultra' ? Math.ceil(count * 1.4) : count;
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
        pool[i].radius = 4 + Math.random() * 3;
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
        spawnFloat(fx, fy, 'УРОВЕНЬ ▲', '#4ade80');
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

    const loadImg = (src: string): HTMLImageElement => {
      const img = new Image();
      img.src = src;
      return img;
    };
    const bgImg = loadImg(backdropUrl);
    const concreteImg = loadImg(concreteUrl);
    const quarryImg = loadImg(quarryUrl);

    let concretePattern: CanvasPattern | null = null;
    let quarryPattern: CanvasPattern | null = null;

    const bgCache = document.createElement('canvas');
    const bgCacheCtx = bgCache.getContext('2d');
    let cacheKey = '';

    const buildScaledPattern = (img: HTMLImageElement, targetSize: number): CanvasPattern | null => {
      if (!img.complete || img.naturalWidth === 0) return null;
      const off = document.createElement('canvas');
      off.width = targetSize;
      off.height = targetSize;
      const octx = off.getContext('2d');
      if (!octx) return null;
      octx.drawImage(img, 0, 0, targetSize, targetSize);
      return ctx.createPattern(off, 'repeat');
    };

    const rebuildStaticBackdrop = (s: TycoonSaveState, quality: GraphicsQuality) => {
      const m = layoutMetricsRef.current;
      if (!bgCacheCtx) return;
      const { width: w, height: h, surfaceH, floorH, shaftX, shaftW } = m;
      bgCache.width = w;
      bgCache.height = h;

      if (bgImg.complete && bgImg.naturalWidth > 0) {
        const scale = Math.max(w / bgImg.naturalWidth, (surfaceH + 24) / bgImg.naturalHeight);
        const dw = bgImg.naturalWidth * scale;
        const dh = bgImg.naturalHeight * scale;
        bgCacheCtx.drawImage(bgImg, w - dw, surfaceH - dh * 0.72, dw, dh);
      } else {
        const sky = bgCacheCtx.createLinearGradient(0, 0, 0, surfaceH);
        sky.addColorStop(0, '#1f2937');
        sky.addColorStop(1, '#78350f');
        bgCacheCtx.fillStyle = sky;
        bgCacheCtx.fillRect(0, 0, w, surfaceH);
      }

      const skyScrim = bgCacheCtx.createLinearGradient(0, 0, 0, surfaceH);
      skyScrim.addColorStop(0, 'rgba(15, 19, 24, 0.42)');
      skyScrim.addColorStop(1, 'rgba(20, 23, 28, 0.12)');
      bgCacheCtx.fillStyle = skyScrim;
      bgCacheCtx.fillRect(0, 0, w, surfaceH);

      // Surface road & hazard stripes
      const roadY = surfaceH - 18;
      bgCacheCtx.fillStyle = '#272c35';
      bgCacheCtx.fillRect(0, roadY, w, 18);
      bgCacheCtx.fillStyle = '#f59e0b';
      for (let hx = 0; hx < w; hx += 28) {
        bgCacheCtx.fillRect(hx, roadY + 13, 14, 5);
      }

      // Surface Dispatch Building + Twin Smokestacks
      bgCacheCtx.fillStyle = '#1e242d';
      bgCacheCtx.fillRect(10, roadY - 46, 84, 46);
      bgCacheCtx.fillStyle = '#334155';
      bgCacheCtx.fillRect(10, roadY - 52, 84, 6);
      // Smokestack pipes
      bgCacheCtx.fillStyle = '#475569';
      bgCacheCtx.fillRect(18, roadY - 68, 9, 16);
      bgCacheCtx.fillRect(32, roadY - 64, 8, 12);
      bgCacheCtx.fillStyle = '#f59e0b';
      bgCacheCtx.fillRect(18, roadY - 68, 9, 3);
      bgCacheCtx.fillRect(32, roadY - 64, 8, 3);
      bgCacheCtx.fillStyle = '#f59e0b';
      bgCacheCtx.fillRect(18, roadY - 38, 22, 16);
      bgCacheCtx.fillStyle = '#0f172a';
      bgCacheCtx.fillRect(50, roadY - 34, 34, 34);

      // Elevator Headframe
      bgCacheCtx.fillStyle = '#334155';
      bgCacheCtx.fillRect(shaftX - 2, 14, shaftW + 4, surfaceH - 14);
      bgCacheCtx.fillStyle = '#181c24';
      bgCacheCtx.fillRect(shaftX + 4, 22, shaftW - 8, surfaceH - 24);
      bgCacheCtx.fillStyle = '#f59e0b';
      bgCacheCtx.beginPath();
      bgCacheCtx.arc(shaftX + shaftW / 2, 24, 9, 0, Math.PI * 2);
      bgCacheCtx.fill();
      bgCacheCtx.fillStyle = '#181c24';
      bgCacheCtx.beginPath();
      bgCacheCtx.arc(shaftX + shaftW / 2, 24, 3.5, 0, Math.PI * 2);
      bgCacheCtx.fill();

      // Floors static textures, steel beams, warm light cones
      const floorAreaW = shaftX - 8;
      for (let i = 0; i < STATIONS.length; i++) {
        const def = STATIONS[i];
        const prog = s.stations[def.id];
        const fy = surfaceH + i * floorH;

        bgCacheCtx.save();
        bgCacheCtx.beginPath();
        bgCacheCtx.rect(0, fy, floorAreaW, floorH);
        bgCacheCtx.clip();

        if (!prog?.unlocked) {
          if (quarryPattern && quality !== 'low') {
            bgCacheCtx.globalAlpha = 0.25;
            bgCacheCtx.fillStyle = quarryPattern;
            bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);
            bgCacheCtx.globalAlpha = 1;
          } else {
            bgCacheCtx.fillStyle = '#12151a';
            bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);
          }
          bgCacheCtx.fillStyle = 'rgba(11, 13, 17, 0.72)';
          bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);
        } else {
          const pat = def.textureKind === 'quarry' ? quarryPattern : concretePattern;
          if (pat) {
            bgCacheCtx.fillStyle = pat;
            bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);
            bgCacheCtx.fillStyle = quality === 'ultra' ? 'rgba(14, 18, 24, 0.36)' : 'rgba(14, 18, 24, 0.45)';
            bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);
          } else {
            bgCacheCtx.fillStyle = def.textureKind === 'quarry' ? '#1e1b20' : '#21262e';
            bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);
          }

          if (quality !== 'low') {
            const lampPositions = quality === 'ultra'
              ? [floorAreaW * 0.2, floorAreaW * 0.5, floorAreaW * 0.8]
              : [floorAreaW * 0.28, floorAreaW * 0.68];
            for (const lx of lampPositions) {
              const lampGrad = bgCacheCtx.createRadialGradient(lx, fy + 6, 4, lx, fy + floorH * 0.55, floorH * 0.95);
              lampGrad.addColorStop(0, `${def.accentColor}${quality === 'ultra' ? '38' : '26'}`);
              lampGrad.addColorStop(1, 'rgba(0,0,0,0)');
              bgCacheCtx.fillStyle = lampGrad;
              bgCacheCtx.fillRect(0, fy, floorAreaW, floorH);

              // Overhead lamp fixture
              bgCacheCtx.fillStyle = '#334155';
              bgCacheCtx.fillRect(lx - 10, fy + 5, 20, 4);
              bgCacheCtx.fillStyle = def.crateColor;
              bgCacheCtx.fillRect(lx - 6, fy + 8, 12, 2);
            }
          }

          // Steel girder ceiling & floor deck with bevel trim
          bgCacheCtx.fillStyle = '#181c23';
          bgCacheCtx.fillRect(0, fy, floorAreaW, 6);
          bgCacheCtx.fillStyle = '#2b323d';
          bgCacheCtx.fillRect(0, fy + floorH - 9, floorAreaW, 9);
          bgCacheCtx.fillStyle = def.accentColor;
          bgCacheCtx.fillRect(0, fy + floorH - 9, floorAreaW, 2);

          if (quality === 'ultra') {
            // Subtle riveted pillars
            bgCacheCtx.fillStyle = 'rgba(255,255,255,0.05)';
            bgCacheCtx.fillRect(floorAreaW * 0.42, fy + 6, 4, floorH - 15);
            bgCacheCtx.fillRect(floorAreaW * 0.78, fy + 6, 4, floorH - 15);
          }
        }
        bgCacheCtx.restore();
      }

      bgCacheCtx.fillStyle = '#181d25';
      bgCacheCtx.fillRect(shaftX, surfaceH, shaftW, h - surfaceH);
      bgCacheCtx.strokeStyle = '#334155';
      bgCacheCtx.lineWidth = 2;
      bgCacheCtx.strokeRect(shaftX, surfaceH, shaftW, h - surfaceH);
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
      const surfaceH = Math.max(70, Math.min(102, Math.floor(h * 0.16)));
      const bottomPad = w >= 1024 ? 26 : 8;
      const floorH = Math.max(40, Math.floor((h - surfaceH - bottomPad) / STATIONS.length));
      const shaftW = Math.max(38, Math.min(60, Math.floor(w * 0.09)));
      const shaftX = w - shaftW - 8;
      layoutMetricsRef.current = { surfaceH, floorH, shaftX, shaftW, width: w, height: h };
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

      if (!concretePattern && concreteImg.complete && concreteImg.naturalWidth > 0) {
        concretePattern = buildScaledPattern(concreteImg, 128);
        cacheKey = '';
      }
      if (!quarryPattern && quarryImg.complete && quarryImg.naturalWidth > 0) {
        quarryPattern = buildScaledPattern(quarryImg, 128);
        cacheKey = '';
      }

      const s = stateRef.current;
      const m = layoutMetricsRef.current;
      const { width: w, height: h, surfaceH, floorH, shaftX, shaftW } = m;

      const unlockedMask = STATIONS.map((st) => (s.stations[st.id]?.unlocked ? '1' : '0')).join('');
      const nextKey = `${w}x${h}:${quality}:${unlockedMask}:${bgImg.complete ? 1 : 0}:${concretePattern ? 1 : 0}:${quarryPattern ? 1 : 0}`;
      if (nextKey !== cacheKey) {
        rebuildStaticBackdrop(s, quality);
        cacheKey = nextKey;
      }

      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(bgCache, 0, 0);

      // Ultra ambient drifting clouds across sky
      if (quality === 'ultra') {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        for (let ci = 0; ci < 3; ci++) {
          const cx = ((animTime * (10 + ci * 4) + ci * 210) % (w + 120)) - 60;
          const cy = 14 + ci * 12;
          ctx.beginPath();
          ctx.ellipse(cx, cy, 26, 7, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + 14, cy - 3, 18, 6, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Smokestack steam emission (medium & ultra)
      const roadY = surfaceH - 18;
      if (quality !== 'low') {
        steamAccum += rawDt;
        const interval = quality === 'ultra' ? 0.22 : 0.42;
        if (steamAccum >= interval) {
          steamAccum = 0;
          spawnSteam(22, roadY - 70);
          if (quality === 'ultra') spawnSteam(36, roadY - 66);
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
        ctx.globalAlpha = (1 - t) * 0.35;
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.radius + t * 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Golden Supply Drone lifecycle & drawing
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
          drone.cooldown = 14 + Math.random() * 9;
        } else {
          drawSupplyDrone(ctx, drone.x, drone.y, animTime, quality === 'ultra');
        }
      }

      // Surface Delivery Truck
      const truckCycle = (animTime * 0.28) % 1;
      const truckT = truckCycle < 0.5 ? truckCycle * 2 : 2 - truckCycle * 2;
      const truckStartX = 104;
      const truckEndX = Math.max(truckStartX + 30, shaftX - 66);
      const truckX = truckStartX + (truckEndX - truckStartX) * truckT;
      const truckDir = truckCycle < 0.5 ? 1 : -1;
      drawCargoTruck(ctx, truckX, roadY, truckDir, s.adBoostRemaining > 0);

      // Floor dynamic animations & overlays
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
          ctx.fillStyle = s.cash >= def.unlockCost ? 'rgba(245, 158, 11, 0.2)' : 'rgba(255,255,255,0.04)';
          ctx.fillRect(10, fy + 4, floorAreaW - 20, floorH - 8);
          ctx.strokeStyle = s.cash >= def.unlockCost ? '#f59e0b' : 'rgba(255,255,255,0.14)';
          ctx.lineWidth = s.cash >= def.unlockCost ? 1.5 : 1;
          ctx.strokeRect(10, fy + 4, floorAreaW - 20, floorH - 8);

          ctx.fillStyle = s.cash >= def.unlockCost ? '#fde68a' : '#9ca3af';
          ctx.font = floorAreaW < 380 ? '600 11px "Outfit", sans-serif' : '700 12px "Outfit", sans-serif';
          ctx.textBaseline = 'middle';
          const lockedLabel = floorAreaW < 380
            ? `${i + 1}. ${def.name} · ${formatMoney(def.unlockCost)}`
            : `Этаж ${i + 1}. ${def.name} — Открыть за ${formatMoney(def.unlockCost)}`;
          ctx.fillText(lockedLabel, 18, fy + floorH / 2);
          continue;
        }

        if (pulse > 0) {
          ctx.fillStyle = `rgba(251, 191, 36, ${pulse * 0.18})`;
          ctx.fillRect(0, fy, floorAreaW, floorH);
        }

        // Ultra twinkling glints in quarry/reactor floors
        if (quality === 'ultra' && (def.id === 'quarry' || def.id === 'reactor')) {
          const glintAlpha = 0.25 + 0.45 * Math.abs(Math.sin(animTime * 3.1 + i * 2));
          ctx.fillStyle = def.crateColor;
          ctx.globalAlpha = glintAlpha;
          ctx.fillRect(floorAreaW * 0.34, fy + floorH * 0.35, 3, 3);
          ctx.fillRect(floorAreaW * 0.72, fy + floorH * 0.48, 3, 3);
          ctx.globalAlpha = 1;
        }

        // Moving Conveyor Belt
        const beltX = Math.min(120, floorAreaW * 0.25);
        const beltW = floorAreaW - beltX - 16;
        const beltY = fy + floorH - 18;
        ctx.fillStyle = '#111419';
        ctx.fillRect(beltX, beltY, beltW, 9);
        const speedScale = (prog.hasManager ? 1 : 0.45) * (prog.boostRemaining > 0 ? 2.1 : 1) * (s.adBoostRemaining > 0 ? 1.5 : 1);
        const treadShift = (animTime * 48 * speedScale) % 18;
        ctx.fillStyle = '#3f4756';
        for (let tx = beltX + treadShift; tx < beltX + beltW - 4; tx += 18) {
          ctx.fillRect(tx, beltY + 2, 7, 5);
        }

        for (let c = 0; c < 3; c++) {
          const ct = ((animTime * 0.34 * speedScale + c / 3) % 1);
          const cx = beltX + ct * (beltW - 16);
          ctx.fillStyle = def.crateColor;
          ctx.fillRect(cx, beltY - 10, 12, 9);
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(cx, beltY - 10, 12, 9);
        }

        const machineT = animTime * (1.8 + Math.min(3, prog.level * 0.04)) * speedScale;
        drawStationMachine(ctx, def.id, 36, fy + floorH - 9, machineT, def.accentColor, prog.hasManager);

        const badgeW = Math.min(198, floorAreaW * 0.56);
        ctx.fillStyle = 'rgba(13, 17, 23, 0.84)';
        ctx.fillRect(10, fy + 8, badgeW, 18);

        ctx.fillStyle = '#f8fafc';
        ctx.font = floorAreaW < 380 ? '700 10px "Outfit", sans-serif' : '700 11px "Outfit", sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${def.name} · Ур.${prog.level}`, 16, fy + 17);

        const rate = getStationIncomePerSec(def, s);
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(
          prog.hasManager ? `${formatMoney(rate)}/с` : 'Ручной клик',
          floorAreaW - 10,
          fy + 16,
        );
        ctx.textAlign = 'left';

        const barW = Math.min(160, floorAreaW * 0.34);
        const barX = floorAreaW - barW - 12;
        const barY = fy + 27;
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(barX, barY, barW, 4);
        ctx.fillStyle = prog.boostRemaining > 0 ? '#fde047' : def.accentColor;
        ctx.fillRect(barX, barY, barW * Math.min(1, Math.max(0.03, prog.cycleProgress)), 4);

        if (prog.boostRemaining > 0) {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2;
          ctx.strokeRect(2, fy + 2, floorAreaW - 4, floorH - 4);
        }
      }

      // Vertical Cargo Elevator Moving Cab
      const unlockedFloors = STATIONS.filter((st) => s.stations[st.id]?.unlocked).length;
      const maxTravel = Math.max(floorH, unlockedFloors * floorH - floorH * 0.4);
      const elevWave = (Math.sin(animTime * 1.45) + 1) * 0.5;
      const cabY = surfaceH + 10 + elevWave * maxTravel;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(shaftX + shaftW / 2, 24);
      ctx.lineTo(shaftX + shaftW / 2, cabY);
      ctx.stroke();

      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(shaftX + 7, cabY, shaftW - 14, 24);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(shaftX + 12, cabY + 5, shaftW - 24, 10);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(shaftX + 14, cabY + 17, 10, 6);

      // Pooled Sparks & Floating Coins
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
        ctx.font = '700 14px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#0b0d10';
        ctx.fillText(fl.text, fl.x + 1, fl.y + 1);
        ctx.fillStyle = fl.color;
        ctx.fillText(fl.text, fl.x, fl.y);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const m = layoutMetricsRef.current;
    const s = stateRef.current;

    // Check Golden Supply Drone hit first
    const drone = droneRef.current;
    if (drone.active && Math.hypot(x - drone.x, y - drone.y) <= 34) {
      drone.active = false;
      drone.cooldown = 16 + Math.random() * 10;
      const reward = callbacksRef.current.onCatchDrone();
      spawnFloat(drone.x, drone.y - 8, `+${formatMoney(reward.cash)}`, '#fde047');
      spawnFloat(drone.x + 18, drone.y + 10, `+${reward.gems} 💎`, '#34d399');
      spawnSparks(drone.x, drone.y, '#fbbf24', 18);
      return;
    }

    let floorIdx = Math.floor((y - m.surfaceH) / m.floorH);
    if (y < m.surfaceH) floorIdx = 0;
    floorIdx = Math.max(0, Math.min(STATIONS.length - 1, floorIdx));

    const def = STATIONS[floorIdx];
    const prog = s.stations[def.id];
    if (prog?.unlocked) {
      floorPulseRef.current[def.id] = 1;
      const gain = getManualTapReward(def, s) * comboRef.current;
      spawnFloat(x, y - 6, `+${formatMoney(gain)}`, def.crateColor);
      spawnSparks(x, y, def.accentColor, 8);
      callbacksRef.current.onTapFloor(def.id);
    } else if (s.cash >= def.unlockCost) {
      floorPulseRef.current[def.id] = 1;
      spawnFloat(x, y - 6, 'ОТКРЫТО!', '#4ade80');
      spawnSparks(x, y, '#4ade80', 14);
      callbacksRef.current.onUnlockFloor(def.id);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      data-testid="factory-canvas"
      className="h-full w-full cursor-pointer select-none block"
    />
  );
}

function drawSupplyDrone(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  ultra: boolean,
) {
  ctx.save();
  ctx.translate(x, y);

  if (ultra) {
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 28);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.38)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rotors
  const rotorW = 11 + Math.sin(t * 28) * 5;
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(-13 - rotorW * 0.5, -12, rotorW, 2.5);
  ctx.fillRect(13 - rotorW * 0.5, -12, rotorW, 2.5);
  ctx.fillStyle = '#94a3b8';
  ctx.fillRect(-14, -10, 2, 5);
  ctx.fillRect(12, -10, 2, 5);

  // Golden hull + cargo pod
  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.roundRect(-18, -6, 36, 11, 5);
  ctx.fill();
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Emerald gem crate below
  ctx.fillStyle = '#10b981';
  ctx.fillRect(-7, 5, 14, 9);
  ctx.strokeStyle = '#064e3b';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-7, 5, 14, 9);

  // Beacon dot
  ctx.fillStyle = Math.sin(t * 10) > 0 ? '#fef08a' : '#38bdf8';
  ctx.beginPath();
  ctx.arc(0, -1, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCargoTruck(ctx: CanvasRenderingContext2D, x: number, roadY: number, dir: number, boosted: boolean) {
  ctx.save();
  ctx.translate(x + 28, roadY);
  ctx.scale(dir, 1);

  ctx.fillStyle = boosted ? '#f59e0b' : '#cbd5e1';
  ctx.fillRect(-26, -24, 34, 18);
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
) {
  ctx.save();
  ctx.translate(x, floorY);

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
    ctx.fillStyle = '#334155';
    ctx.fillRect(-16, -34, 34, 34);
    const glow = 0.65 + Math.sin(t * 3) * 0.35;
    ctx.fillStyle = `rgba(249, 115, 22, ${glow})`;
    ctx.fillRect(-10, -24, 22, 16);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-5, -18, 12, 8);
  } else if (id === 'assembly') {
    const swing = Math.sin(t * 2.2) * 0.45;
    ctx.fillStyle = '#334155';
    ctx.fillRect(-10, -10, 22, 10);
    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(swing - 0.3);
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-3, -20, 6, 20);
    ctx.translate(0, -20);
    ctx.rotate(-swing * 1.4 + 0.9);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(-2, -16, 4, 16);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(0, -17, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (id === 'logistics') {
    const hoverY = -24 + Math.sin(t * 2.8) * 4;
    ctx.fillStyle = '#4c1d95';
    ctx.fillRect(-14, hoverY, 28, 9);
    ctx.fillStyle = '#a78bfa';
    ctx.fillRect(-20, hoverY - 4, 12, 2);
    ctx.fillRect(8, hoverY - 4, 12, 2);
    ctx.fillStyle = '#c4b5fd';
    ctx.fillRect(-7, hoverY + 9, 14, 9);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-14, -34, 28, 34);
    ctx.save();
    ctx.translate(0, -18);
    ctx.rotate(t * 1.6);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(-9, -9, 18, 18);
    ctx.restore();
    ctx.fillStyle = '#86efac';
    ctx.beginPath();
    ctx.arc(0, -18, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (hasManager) {
    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(-20, -30, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
