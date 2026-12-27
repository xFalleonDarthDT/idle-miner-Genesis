import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Sparkles, X } from 'lucide-react';

interface TutorialRobot4DProps {
  visible: boolean;
  onFinish: () => void;
}

const TUTORIAL_STEPS = [
  {
    title: 'Привет! Я 4D-Бот Империи',
    text: 'Добро пожаловать в Обнову V5.0! Здесь настоящий долгий хардкор-фарм: первый карьер приносит 0.01 ₽ за цикл. Не торопись — строй великую империю шаг за шагом!',
  },
  {
    title: '50 цехов и пульт «Прокачать все»',
    text: 'Прокачивай карьеры, собирай вехи (x2 на 10, 25, 50 ур.) и разные улучшения (скорость, скидки, экономия света). Накопив 400 💎 в «Улучш.», откроешь кнопку прокачки ВСЕХ карьеров разом!',
  },
  {
    title: '⚡ Энерго-Магазин (30 генераторов)',
    text: 'Нажми «Магазин» в верхней панели, чтобы телепортироваться в зал энергии! Без достаточной мощности завод остановится. Покупай генераторы и следи за счётом за свет (₽/с).',
  },
  {
    title: 'Менеджеры, Биржа и Экспедиции',
    text: 'Нанимай 50 уникальных менеджеров (Скорость / Скидка / Прибыль) и активируй их буст! Заглядывай во вкладку «Биржа» — там живой рынок ресурсов, экспедиции и сейф смены.',
  },
  {
    title: 'Налог (30 дней ТОЛЬКО в сети!)',
    text: 'Завод начисляет гос. налог 6% с выручки. Оплата даёт бонус +10%. Если не платить 30 дней активной игры В СЕТИ — завод обнулят! Когда ты оффлайн, таймер НЕ тикает.',
  },
  {
    title: 'Престиж, Рубины и Рейтинг',
    text: 'Рубины ♦ добываются ТОЛЬКО с Перерождений (+0.030 ♦). Войди через Google в «Рейтинг · Чат», чтобы сразу появиться в таблице лидеров! Удачной смены — я отключаюсь!',
  },
];

// 16 vertices of a 4D hypercube (tesseract)
const VERTICES_4D: [number, number, number, number][] = [];
for (let i = 0; i < 16; i++) {
  VERTICES_4D.push([
    i & 1 ? 1 : -1,
    i & 2 ? 1 : -1,
    i & 4 ? 1 : -1,
    i & 8 ? 1 : -1,
  ]);
}
// 32 edges connecting vertices differing in exactly 1 bit
const EDGES_4D: [number, number][] = [];
for (let i = 0; i < 16; i++) {
  for (let b = 0; b < 4; b++) {
    const j = i ^ (1 << b);
    if (i < j) EDGES_4D.push([i, j]);
  }
}

export function TutorialRobot4D({ visible, onFinish }: TutorialRobot4DProps) {
  const [step, setStep] = useState(0);
  const [exiting, setExiting] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const size = 96;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const draw = (time: number) => {
      const t = time * 0.0011;
      ctx.clearRect(0, 0, size, size);

      const cx = size / 2;
      const cy = size / 2;

      // Soft hologram halo behind tesseract
      const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 44);
      halo.addColorStop(0, 'rgba(56, 189, 248, 0.42)');
      halo.addColorStop(0.55, 'rgba(192, 132, 252, 0.18)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, 44, 0, Math.PI * 2);
      ctx.fill();

      // Rotate in XW and YZ planes -> authentic 4D hypercube projection!
      const a1 = t * 0.9;
      const a2 = t * 0.65;
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);
      const c2 = Math.cos(a2);
      const s2 = Math.sin(a2);

      const projected: [number, number, number][] = VERTICES_4D.map(([x, y, z, w]) => {
        // XW rotation
        const x1 = x * c1 - w * s1;
        const w1 = x * s1 + w * c1;
        // YZ rotation
        const y1 = y * c2 - z * s2;
        const z1 = y * s2 + z * c2;
        // XZ gentle spin
        const xr = x1 * Math.cos(t * 0.4) - z1 * Math.sin(t * 0.4);
        const zr = x1 * Math.sin(t * 0.4) + z1 * Math.cos(t * 0.4);
        // 4D -> 3D perspective
        const d4 = 2.8;
        const scale4 = 1 / (d4 - w1);
        const px3 = xr * scale4;
        const py3 = y1 * scale4;
        const pz3 = zr * scale4;
        // 3D -> 2D perspective
        const scale3 = 66 / (2.2 - pz3);
        return [cx + px3 * scale3, cy + py3 * scale3, w1];
      });

      // Draw edges
      for (const [i, j] of EDGES_4D) {
        const p1 = projected[i];
        const p2 = projected[j];
        const depth = (p1[2] + p2[2]) * 0.25 + 0.5;
        ctx.beginPath();
        ctx.moveTo(p1[0], p1[1]);
        ctx.lineTo(p2[0], p2[1]);
        ctx.strokeStyle = depth > 0.5 ? '#67e8f9' : '#c084fc';
        ctx.lineWidth = depth > 0.5 ? 1.8 : 1.1;
        ctx.globalAlpha = 0.48 + depth * 0.45;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Glowing vertices
      for (const p of projected) {
        ctx.beginPath();
        ctx.arc(p[0], p[1], 1.7, 0, Math.PI * 2);
        ctx.fillStyle = p[2] > 0 ? '#fde047' : '#e0f2fe';
        ctx.fill();
      }

      // Futuristic visor core / robot eye in the center
      ctx.fillStyle = '#071c2b';
      ctx.beginPath();
      ctx.roundRect(cx - 13, cy - 8, 26, 16, 6);
      ctx.fill();
      ctx.strokeStyle = '#67e8f9';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const blink = Math.sin(t * 2.1) > 0.94 ? 1 : 4;
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.ellipse(cx - 5.5, cy, 3, blink, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 5.5, cy, 3, blink, 0, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [visible]);

  if (!visible) return null;

  const current = TUTORIAL_STEPS[step];
  const isLast = step === TUTORIAL_STEPS.length - 1;

  const complete = () => {
    setExiting(true);
    window.setTimeout(onFinish, 320);
  };

  return (
    <div
      data-testid="tutorial-robot-4d"
      className={`pointer-events-auto fixed left-2 right-2 bottom-2 sm:right-auto sm:left-12 sm:bottom-5 z-40 flex sm:max-w-[430px] items-end gap-2 sm:gap-2.5 transition-all duration-300 ${
        exiting ? 'opacity-0 translate-y-4 scale-95' : 'opacity-100 translate-y-0 scale-100'
      }`}
    >
      {/* Floating 4D Holographic Tesseract Robot */}
      <div className="robot-4d-float relative shrink-0 rounded-2xl border border-cyan-300/60 bg-[#051829]/88 p-0.5 sm:p-1 shadow-[0_0_28px_rgba(34,211,238,0.4)] backdrop-blur-md">
        <canvas ref={canvasRef} className="!h-[76px] !w-[76px] sm:!h-[96px] sm:!w-[96px]" />
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-full border border-cyan-300/70 bg-cyan-950 px-2 py-0.5 text-[9px] font-black tracking-wider text-cyan-200 whitespace-nowrap shadow">
          4D-БОТ
        </span>
      </div>

      {/* Speech Bubble */}
      <div className="relative min-w-0 flex-1 rounded-2xl border-2 border-cyan-300/60 bg-gradient-to-br from-[#071f36]/96 via-[#12163b]/96 to-[#09272b]/96 p-2.5 sm:p-3.5 shadow-[0_12px_36px_rgba(6,182,212,0.3)] backdrop-blur-md">
        <button
          type="button"
          aria-label="Закрыть обучение"
          onClick={complete}
          className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-md text-cyan-200/70 hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>

        <div className="flex items-center gap-1.5 pr-6 text-xs font-extrabold text-cyan-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <span>{current.title}</span>
        </div>

        <p className="mt-1.5 text-[11px] sm:text-xs leading-relaxed text-white/90">
          {current.text}
        </p>

        <div className="mt-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            {TUTORIAL_STEPS.map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-all ${
                  idx === step ? 'w-4 bg-amber-300' : 'w-1.5 bg-cyan-200/35'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {!isLast && (
              <button
                type="button"
                onClick={complete}
                className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-cyan-100 hover:bg-white/15"
              >
                Пропустить
              </button>
            )}
            <button
              type="button"
              data-testid="tutorial-next-btn"
              onClick={() => (isLast ? complete() : setStep((s) => s + 1))}
              className="xmas-btn-ice flex items-center gap-1 rounded-lg px-3 py-1 text-[11px] font-extrabold whitespace-nowrap"
            >
              <span>{isLast ? 'Готово!' : 'Далее'}</span>
              {!isLast && <ChevronRight className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
