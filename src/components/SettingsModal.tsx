import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  CloudUpload,
  Download,
  Gauge,
  LogIn,
  LogOut,
  Maximize2,
  Minimize2,
  Palette,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  THEME_BACKGROUNDS,
  type FpsLimit,
  type GraphicsQuality,
  type RealisticSettings,
  type ThemeBackgroundId,
} from '../tycoon/economy';

interface SettingsModalProps {
  open: boolean;
  graphicsQuality: GraphicsQuality;
  realistic: RealisticSettings;
  fpsLimit: FpsLimit;
  showFps: boolean;
  currentFps: number;
  themeBg: ThemeBackgroundId;
  muted: boolean;
  user: User | null;
  cloudBusy: boolean;
  cloudNote: string | null;
  onChangeGraphics: (q: GraphicsQuality) => void;
  onChangeRealistic: (next: RealisticSettings) => void;
  onChangeFpsLimit: (fps: FpsLimit) => void;
  onToggleShowFps: () => void;
  onChangeThemeBg: (t: ThemeBackgroundId) => void;
  onToggleMute: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onPushCloud: () => void;
  onPullCloud: () => void;
  onDownloadBackup: () => void;
  onClose: () => void;
}

const QUALITY_OPTIONS: { id: GraphicsQuality; label: string; desc: string }[] = [
  { id: 'low', label: 'Низкая', desc: 'Максимум скорости, базовый стиль' },
  { id: 'medium', label: 'Средняя', desc: 'Текстуры цехов и снег' },
  { id: 'ultra', label: 'Ультра', desc: 'Текстуры, тени, частицы и эффекты света' },
  {
    id: 'realistic',
    label: 'Реалистичный',
    desc: 'Тактический контраст: прожекторы, глубокие тени, частицы, детализированные рабочие и техника',
  },
];

const REALISTIC_TOGGLES: Array<{
  key: keyof RealisticSettings;
  label: string;
  desc: string;
}> = [
  { key: 'graphics', label: 'Графика', desc: 'Детализированные текстуры и металлические фаски' },
  { key: 'particles', label: 'Частицы', desc: 'Снегопад, искры, дым из труб и конфетти' },
  { key: 'shadows', label: 'Тени', desc: 'Глубокие объёмные тени и контраст карьеров' },
  { key: 'effects', label: 'Эффекты', desc: 'Свечение гирлянд, лучи прожекторов и вспышки' },
  { key: 'shimmer', label: 'Переливы', desc: 'Северное сияние и бегущие блики по цехам' },
];

const FPS_OPTIONS: FpsLimit[] = [60, 120, 240];

export function SettingsModal({
  open,
  graphicsQuality,
  realistic,
  fpsLimit,
  showFps,
  currentFps,
  themeBg,
  muted,
  user,
  cloudBusy,
  cloudNote,
  onChangeGraphics,
  onChangeRealistic,
  onChangeFpsLimit,
  onToggleShowFps,
  onChangeThemeBg,
  onToggleMute,
  onSignInGoogle,
  onSignOutGoogle,
  onPushCloud,
  onPullCloud,
  onDownloadBackup,
  onClose,
}: SettingsModalProps) {
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));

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

  const activeTheme = THEME_BACKGROUNDS.find((t) => t.id === themeBg) ?? THEME_BACKGROUNDS[0];

  const handleToggleItem = (key: keyof RealisticSettings) => {
    onChangeRealistic({
      ...realistic,
      [key]: !realistic[key],
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="workspace-iridescent tycoon-scroll max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-amber-300/35 p-5 shadow-2xl shadow-emerald-950/60"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="settings-title" className="font-display text-xl font-bold text-white">
            🎄 Настройки, Реалистичность и FPS
          </h2>
          <button
            type="button"
            aria-label="Закрыть настройки"
            onClick={onClose}
            className="xmas-btn-red flex h-10 w-10 items-center justify-center rounded-lg"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Graphics Presets */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>Качество графики (Пресет)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-lg border border-emerald-400/30 bg-[#071d1b] p-1">
            {QUALITY_OPTIONS.map((opt) => {
              const active = graphicsQuality === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`gfx-${opt.id}`}
                  onClick={() => onChangeGraphics(opt.id)}
                  className={`min-h-[40px] rounded-md px-2 py-1.5 text-xs font-bold whitespace-nowrap ${
                    active ? 'xmas-btn-gold' : 'xmas-btn-dark opacity-85'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-emerald-100/80">
            {QUALITY_OPTIONS.find((o) => o.id === graphicsQuality)?.desc}
          </p>
        </div>

        {/* 5 Granular Realistic Settings */}
        <div className="mt-4 space-y-2 rounded-lg border border-emerald-400/30 bg-emerald-950/35 p-3">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
            ✨ Точная реалистичность
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {REALISTIC_TOGGLES.map((item) => {
              const enabled = realistic[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  data-testid={`real-${item.key}`}
                  onClick={() => handleToggleItem(item.key)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left transition ${
                    enabled ? 'xmas-btn-green' : 'xmas-btn-dark opacity-80'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold">{item.label}</div>
                    <div className="truncate text-[10px] opacity-85">{item.desc}</div>
                  </div>
                  <span className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold bg-black/25">
                    {enabled ? 'ВКЛ' : 'ВЫКЛ'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* FPS Limit & Counter */}
        <div className="mt-4 space-y-2 rounded-lg border border-sky-400/30 bg-sky-950/30 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-200">
              <Gauge className="h-3.5 w-3.5 text-sky-300" />
              <span>Лимит и счётчик FPS</span>
            </div>
            <span className="font-mono-num rounded bg-black/40 px-2 py-0.5 text-xs font-bold text-amber-300">
              Сейчас: {currentFps} FPS
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {FPS_OPTIONS.map((fps) => (
              <button
                key={fps}
                type="button"
                data-testid={`fps-limit-${fps}`}
                onClick={() => onChangeFpsLimit(fps)}
                className={`min-h-[40px] rounded-lg px-2 py-1.5 text-xs font-extrabold ${
                  fpsLimit === fps ? 'xmas-btn-gold' : 'xmas-btn-dark'
                }`}
              >
                {fps} FPS
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="toggle-show-fps"
            onClick={onToggleShowFps}
            className={`flex min-h-[40px] w-full items-center justify-between rounded-lg px-3 py-1.5 text-xs font-extrabold ${
              showFps ? 'xmas-btn-ice' : 'xmas-btn-dark'
            }`}
          >
            <span>Показывать счётчик FPS на экране</span>
            <span>{showFps ? 'ВКЛ' : 'ВЫКЛ'}</span>
          </button>

          <p
            data-testid="fps-vsync-hint"
            className="rounded-md bg-black/30 px-2.5 py-1.5 text-[11px] leading-snug text-sky-100/85"
          >
            Браузер ограничивает кадры частотой монитора (VSync): на экране 60 Гц будет до 60 FPS, на 120/240 Гц — до 120/240 FPS.
          </p>
        </div>

        {/* Animated & Classic Background Themes */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <Palette className="h-3.5 w-3.5 text-emerald-400" />
            <span>Фон игры</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 rounded-lg border border-emerald-400/30 bg-[#071d1b] p-1.5">
            {THEME_BACKGROUNDS.map((tb) => {
              const active = themeBg === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  data-testid={`theme-bg-${tb.id}`}
                  onClick={() => onChangeThemeBg(tb.id)}
                  className={`flex min-h-[38px] items-center justify-between gap-1 rounded-md px-2.5 py-1.5 text-left text-[11px] font-bold ${
                    active ? 'xmas-btn-red' : 'xmas-btn-dark'
                  }`}
                >
                  <span className="truncate">{tb.label}</span>
                  <span className="text-[9px] opacity-80 shrink-0">
                    {tb.category === 'animated' ? 'LIVE' : 'STD'}
                  </span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-emerald-200/80">{activeTheme.desc}</p>
        </div>

        {/* Screen & Audio & Local Backup */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="xmas-btn-green flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4 shrink-0" /> : <Maximize2 className="h-4 w-4 shrink-0" />}
            <span>{isFullscreen ? 'Свернуть' : 'Полный экран'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="xmas-btn-gold flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold"
          >
            {muted ? <VolumeX className="h-4 w-4 shrink-0" /> : <Volume2 className="h-4 w-4 shrink-0" />}
            <span>{muted ? 'Звук: Выкл' : 'Звук: Вкл'}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadBackup}
            className="xmas-btn-red flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Скачать сейв</span>
          </button>
        </div>

        {/* Cloud Save Section (Google + Firestore) */}
        <div className="mt-4 rounded-lg border border-sky-300/35 bg-sky-950/35 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-200">
              <Cloud className="h-4 w-4" />
              <span>Google Аккаунт, Облако и Рейтинг</span>
            </div>
            {user && (
              <span className="truncate text-[11px] font-medium text-emerald-300 max-w-[160px]">
                {user.displayName || user.email || 'Игрок'}
              </span>
            )}
          </div>

          {!user ? (
            <>
              <p className="text-[11px] leading-relaxed text-sky-100/85">
                Войдите через Google для облачного сохранения, живого Рейтинга, Почты и торговли заводами за Рубины.
              </p>
              <button
                type="button"
                disabled={cloudBusy}
                onClick={onSignInGoogle}
                className="xmas-btn-ice flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold"
              >
                <LogIn className="h-4 w-4" />
                <span>{cloudBusy ? 'Вход...' : 'Войти через Google'}</span>
              </button>
            </>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={onPushCloud}
                  className="xmas-btn-ice flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>Сохранить</span>
                </button>
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={onPullCloud}
                  className="xmas-btn-green flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-extrabold"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Загрузить</span>
                </button>
              </div>
              <button
                type="button"
                disabled={cloudBusy}
                onClick={onSignOutGoogle}
                className="xmas-btn-dark flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Выйти из аккаунта</span>
              </button>
            </div>
          )}

          {cloudNote && (
            <div className="rounded-md bg-black/35 px-2.5 py-2 text-[11px] font-medium leading-snug text-amber-200">
              {cloudNote}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
