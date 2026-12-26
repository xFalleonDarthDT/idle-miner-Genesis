import { useEffect, useRef } from 'react';
import { THEME_BACKGROUNDS, type ThemeBackgroundId } from '../tycoon/economy';

interface AnimatedBackgroundProps {
  themeBg: ThemeBackgroundId;
}

export function AnimatedBackground({ themeBg }: AnimatedBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeDef = THEME_BACKGROUNDS.find((t) => t.id === themeBg) ?? THEME_BACKGROUNDS[0];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const isAnimated =
      themeBg === 'hacker' ||
      themeBg === 'cosmos' ||
      themeBg === 'cyber_synth' ||
      themeBg === 'lava_forge';

    let width = 0;
    let height = 0;
    let rafId = 0;
    let lastDraw = 0;

    // Hacker Matrix columns
    const chars = '0123456789ABCDEF♦₽★4DXYZ$#%@';
    let drops: number[] = [];

    // Cosmos stars
    const stars = Array.from({ length: 110 }, (_, i) => ({
      x: ((i * 73) % 1000) / 1000,
      y: ((i * 197) % 1000) / 1000,
      r: 0.7 + (i % 4) * 0.55,
      speed: 0.008 + (i % 7) * 0.004,
      phase: i * 0.9,
    }));

    // Lava embers
    const embers = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 89) % 1000) / 1000,
      y: ((i * 131) % 1000) / 1000,
      r: 1.5 + (i % 4) * 1.1,
      vy: 0.03 + (i % 5) * 0.015,
      drift: (i % 2 === 0 ? 1 : -1) * 0.01,
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = width;
      canvas.height = height;
      const colCount = Math.max(12, Math.floor(width / 18));
      drops = Array.from({ length: colCount }, (_, idx) => -((idx * 7) % 35));
    };

    resize();
    window.addEventListener('resize', resize);

    let gridOffset = 0;

    const renderFrame = (now: number) => {
      rafId = window.requestAnimationFrame(renderFrame);
      if (prefersReducedMotion && lastDraw > 0) return;
      if (now - lastDraw < 42) return; // ~24fps to save GPU for 3D WebGL
      lastDraw = now;

      if (themeBg === 'hacker') {
        ctx.fillStyle = 'rgba(3, 17, 9, 0.22)';
        ctx.fillRect(0, 0, width, height);
        ctx.font = 'bold 14px "JetBrains Mono", monospace';
        const colWidth = 18;
        for (let i = 0; i < drops.length; i++) {
          const ch = chars[Math.floor(Math.random() * chars.length)];
          const x = i * colWidth;
          const y = drops[i] * 18;
          ctx.fillStyle = Math.random() > 0.85 ? '#bbf7d0' : '#22c55e';
          ctx.fillText(ch, x, y);
          if (y > height && Math.random() > 0.96) {
            drops[i] = 0;
          }
          drops[i] += 1;
        }
        return;
      }

      if (themeBg === 'cosmos') {
        const grad = ctx.createLinearGradient(0, 0, width, height);
        grad.addColorStop(0, '#040615');
        grad.addColorStop(0.5, '#0b102c');
        grad.addColorStop(1, '#140c30');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        const t = now * 0.001;
        for (const s of stars) {
          const sy = ((s.y + t * s.speed) % 1) * height;
          const sx = s.x * width;
          const alpha = 0.45 + 0.5 * Math.sin(t * 2 + s.phase);
          ctx.fillStyle = `rgba(186, 230, 253, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      if (themeBg === 'cyber_synth') {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#130521');
        grad.addColorStop(0.55, '#2b0d42');
        grad.addColorStop(1, '#09142c');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        const horizon = height * 0.55;
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.25)';
        ctx.lineWidth = 1;
        gridOffset = (gridOffset + 1.5) % 40;
        for (let y = horizon; y < height; y += 28) {
          const yy = y + (gridOffset * (y - horizon)) / Math.max(1, height - horizon);
          ctx.beginPath();
          ctx.moveTo(0, yy);
          ctx.lineTo(width, yy);
          ctx.stroke();
        }
        for (let i = -8; i <= 8; i++) {
          ctx.beginPath();
          ctx.moveTo(width * 0.5 + i * 28, horizon);
          ctx.lineTo(width * 0.5 + i * 180, height);
          ctx.stroke();
        }
        return;
      }

      if (themeBg === 'lava_forge') {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#150705');
        grad.addColorStop(0.65, '#290d07');
        grad.addColorStop(1, '#431407');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        const t = now * 0.001;
        for (const em of embers) {
          const ey = (1 - ((em.y + t * em.vy) % 1)) * height;
          const ex = ((em.x + Math.sin(t + em.x * 10) * 0.02 + 1) % 1) * width;
          ctx.fillStyle = 'rgba(251, 146, 60, 0.62)';
          ctx.beginPath();
          ctx.arc(ex, ey, em.r, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      // Static or CSS-driven themes clear canvas once
      ctx.clearRect(0, 0, width, height);
    };

    if (isAnimated) {
      rafId = window.requestAnimationFrame(renderFrame);
    } else {
      ctx.clearRect(0, 0, width, height);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [themeBg]);

  const bgGradientStyle =
    themeBg === 'hacker'
      ? 'bg-[#031109]'
      : themeBg === 'cosmos'
      ? 'bg-gradient-to-br from-[#040615] via-[#0b102c] to-[#140c30]'
      : themeBg === 'cyber_synth'
      ? 'bg-gradient-to-b from-[#130521] via-[#2b0d42] to-[#09142c]'
      : themeBg === 'lava_forge'
      ? 'bg-gradient-to-b from-[#150705] via-[#290d07] to-[#431407]'
      : themeBg === 'classic_dark'
      ? 'bg-[#11151c]'
      : themeBg === 'industrial_steel'
      ? 'bg-gradient-to-b from-[#1b2430] to-[#121923]'
      : 'workspace-iridescent';

  return (
    <div
      aria-hidden="true"
      data-theme-bg={themeDef.id}
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${bgGradientStyle}`}
    >
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
}
