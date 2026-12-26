import { useEffect, useState } from 'react';
import {
  Download,
  Maximize2,
  Minimize2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GraphicsQuality } from '../tycoon/economy';
import { downloadStandaloneHtml } from '../tycoon/standaloneHtml';

interface SettingsModalProps {
  open: boolean;
  graphicsQuality: GraphicsQuality;
  muted: boolean;
  onChangeGraphics: (q: GraphicsQuality) => void;
  onToggleMute: () => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: { id: GraphicsQuality; label: string; desc: string }[] = [
  { id: 'low', label: 'Низкая', desc: 'Максимум FPS, без дыма и свечения' },
  { id: 'medium', label: 'Средняя', desc: 'Текстуры, лампы и пар завода' },
  { id: 'ultra', label: 'Ультра', desc: 'Объёмный свет, облака, искры и блики' },
];

export function SettingsModal({
  open,
  graphicsQuality,
  muted,
  onChangeGraphics,
  onToggleMute,
  onClose,
}: SettingsModalProps) {
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    const syncFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', syncFs);
    return () => document.removeEventListener('fullscreenchange', syncFs);
  }, []);

  if (!open) return null;

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleDownload = () => {
    downloadStandaloneHtml();
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="w-full max-w-md rounded-xl border border-white/15 bg-[#181c23] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="settings-title" className="font-display text-xl font-bold text-white">
            Настройки и экспорт
          </h2>
          <button
            type="button"
            aria-label="Закрыть настройки"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1d222b] text-stone-300 hover:border-amber-400/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Graphics Quality Preset */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-stone-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>Графика завода</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-white/10 bg-[#12151a] p-1">
            {QUALITY_OPTIONS.map((opt) => {
              const active = graphicsQuality === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeGraphics(opt.id)}
                  className={`min-h-[40px] rounded-md px-2 py-1.5 text-xs font-bold whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-b from-amber-400 to-amber-600 text-[#0f1318] border-b-2 border-amber-800 shadow'
                      : 'text-stone-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-stone-400">
            {QUALITY_OPTIONS.find((o) => o.id === graphicsQuality)?.desc}
          </p>
        </div>

        {/* Screen & Audio */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-emerald-400/50 border-b-[3px] border-b-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 px-3 py-2 text-xs font-extrabold text-[#051610] hover:brightness-110 active:translate-y-[1px]"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span>{isFullscreen ? 'Свернуть экран' : 'На весь экран'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-amber-300/50 border-b-[3px] border-b-amber-800 bg-gradient-to-b from-amber-400 to-amber-600 px-3 py-2 text-xs font-extrabold text-[#0f1318] hover:brightness-110 active:translate-y-[1px]"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span>{muted ? 'Звук: Выкл' : 'Звук: Вкл'}</span>
          </button>
        </div>

        {/* Standalone index.html export for VS Code & GitHub */}
        <div className="mt-4 rounded-lg border border-sky-400/30 bg-sky-500/10 p-3 space-y-2">
          <div className="text-xs font-bold text-sky-300">
            Готовый файл для VS Code и GitHub
          </div>
          <p className="text-[11px] leading-relaxed text-stone-300">
            Скачайте единый автономный <span className="font-mono-num text-white">index.html</span> — его можно сразу открыть в VS Code и загрузить в GitHub Pages без сборки.
          </p>
          <button
            type="button"
            onClick={handleDownload}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-sky-300/60 border-b-[3px] border-b-sky-800 bg-gradient-to-b from-sky-400 to-sky-600 px-4 py-2 text-xs font-extrabold text-[#071521] hover:brightness-110 active:translate-y-[1px]"
          >
            <Download className="h-4 w-4" />
            <span>
              {downloaded ? 'Скачано: index.html ✓' : 'Скачать index.html (VS Code / GitHub)'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
