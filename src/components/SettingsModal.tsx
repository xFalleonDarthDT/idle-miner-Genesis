import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Cloud,
  CloudUpload,
  Download,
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
  type GraphicsQuality,
  type ThemeBackgroundId,
} from '../tycoon/economy';

interface SettingsModalProps {
  open: boolean;
  graphicsQuality: GraphicsQuality;
  themeBg: ThemeBackgroundId;
  muted: boolean;
  user: User | null;
  cloudBusy: boolean;
  cloudNote: string | null;
  onChangeGraphics: (q: GraphicsQuality) => void;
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
  { id: 'low', label: 'Низкая', desc: 'Максимум FPS, минимальные эффекты' },
  { id: 'medium', label: 'Средняя', desc: '3D-текстуры цехов и стабильный PBR-свет' },
  { id: 'ultra', label: 'Ультра', desc: 'Неоновые прожекторы, блики и живой 4D-тессеракт' },
  {
    id: 'realistic',
    label: 'Реалистичный',
    desc: 'Полный PBR-свет, динамические тени, отражения металла, объёмные лучи и стекло',
  },
];

export function SettingsModal({
  open,
  graphicsQuality,
  themeBg,
  muted,
  user,
  cloudBusy,
  cloudNote,
  onChangeGraphics,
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
        className="workspace-iridescent tycoon-scroll max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl border border-cyan-400/25 p-5 shadow-2xl shadow-cyan-950/50"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 id="settings-title" className="font-display text-xl font-bold text-white">
            Настройки, Фоны и Облако · V4.0
          </h2>
          <button
            type="button"
            aria-label="Закрыть настройки"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-cyan-400/25 bg-[#121c33] text-cyan-200 hover:border-amber-400/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Graphics Quality Preset */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-200">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>Графика 3D / 4D завода</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 rounded-lg border border-cyan-400/25 bg-[#0c1324] p-1">
            {QUALITY_OPTIONS.map((opt) => {
              const active = graphicsQuality === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`gfx-${opt.id}`}
                  onClick={() => onChangeGraphics(opt.id)}
                  className={`min-h-[40px] rounded-md px-2 py-1.5 text-xs font-bold whitespace-nowrap ${
                    active
                      ? opt.id === 'realistic'
                        ? 'bg-gradient-to-r from-cyan-400 via-sky-400 to-fuchsia-400 text-[#07111e] border-b-2 border-indigo-900 shadow-md shadow-cyan-500/30'
                        : 'bg-gradient-to-b from-amber-400 to-amber-600 text-[#0f1318] border-b-2 border-amber-800 shadow'
                      : 'text-sky-100/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-cyan-200/80">
            {QUALITY_OPTIONS.find((o) => o.id === graphicsQuality)?.desc}
          </p>
        </div>

        {/* Animated & Classic Background Themes */}
        <div className="mt-4 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
            <Palette className="h-3.5 w-3.5 text-emerald-400" />
            <span>Фон игры (Анимированный и Обычный)</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 rounded-lg border border-cyan-400/25 bg-[#0c1324] p-1.5">
            {THEME_BACKGROUNDS.map((tb) => {
              const active = themeBg === tb.id;
              return (
                <button
                  key={tb.id}
                  type="button"
                  data-testid={`theme-bg-${tb.id}`}
                  onClick={() => onChangeThemeBg(tb.id)}
                  className={`flex min-h-[38px] items-center justify-between gap-1 rounded-md px-2.5 py-1.5 text-left text-[11px] font-bold ${
                    active
                      ? tb.id === 'hacker'
                        ? 'bg-emerald-500 text-[#031109] border-b-2 border-emerald-900'
                        : 'bg-gradient-to-r from-cyan-400 to-sky-500 text-[#061321] border-b-2 border-sky-900'
                      : 'bg-white/5 text-cyan-100 hover:bg-white/12 hover:text-white'
                  }`}
                >
                  <span className="truncate">{tb.label}</span>
                  <span className="text-[9px] opacity-75 shrink-0">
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
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-emerald-400/50 border-b-[3px] border-b-emerald-800 bg-gradient-to-b from-emerald-400 to-emerald-600 px-3 py-2 text-xs font-extrabold text-[#051610] hover:brightness-110 active:translate-y-[1px]"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4 shrink-0" /> : <Maximize2 className="h-4 w-4 shrink-0" />}
            <span>{isFullscreen ? 'Свернуть' : 'Полный экран'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-amber-300/50 border-b-[3px] border-b-amber-800 bg-gradient-to-b from-amber-400 to-amber-600 px-3 py-2 text-xs font-extrabold text-[#0f1318] hover:brightness-110 active:translate-y-[1px]"
          >
            {muted ? <VolumeX className="h-4 w-4 shrink-0" /> : <Volume2 className="h-4 w-4 shrink-0" />}
            <span>{muted ? 'Звук: Выкл' : 'Звук: Вкл'}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadBackup}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-fuchsia-300/50 border-b-[3px] border-b-purple-900 bg-gradient-to-b from-fuchsia-400 to-purple-600 px-3 py-2 text-xs font-extrabold text-white hover:brightness-110 active:translate-y-[1px]"
          >
            <Download className="h-4 w-4 shrink-0" />
            <span>Скачать сейв</span>
          </button>
        </div>

        {/* Cloud Save Section (Google + Firestore) */}
        <div className="mt-4 rounded-lg border border-sky-400/35 bg-sky-500/12 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-300">
              <Cloud className="h-4 w-4" />
              <span>Облако, Рейтинг, Почта и Торговля</span>
            </div>
            {user && (
              <span className="truncate text-[11px] font-medium text-emerald-300 max-w-[160px]">
                {user.displayName || 'Игрок'}
              </span>
            )}
          </div>

          {!user ? (
            <>
              <p className="text-[11px] leading-relaxed text-sky-100/85">
                Войдите через Google, чтобы открыть облачное сохранение, живой Рейтинг игроков, Почту, Чат с друзьями и обмен заводами за Рубины.
              </p>
              <button
                type="button"
                disabled={cloudBusy}
                onClick={onSignInGoogle}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-sky-300/60 border-b-[3px] border-b-sky-800 bg-gradient-to-b from-sky-400 to-sky-600 px-4 py-2 text-xs font-extrabold text-[#071521] hover:brightness-110 active:translate-y-[1px]"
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
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-sky-300/60 border-b-[3px] border-b-sky-800 bg-gradient-to-b from-sky-400 to-sky-600 px-3 py-2 text-xs font-extrabold text-[#071521] hover:brightness-110"
                >
                  <CloudUpload className="h-4 w-4" />
                  <span>Сохранить</span>
                </button>
                <button
                  type="button"
                  disabled={cloudBusy}
                  onClick={onPullCloud}
                  className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg border border-emerald-300/60 border-b-[3px] border-b-emerald-900 bg-gradient-to-b from-emerald-400 to-emerald-600 px-3 py-2 text-xs font-extrabold text-[#051610] hover:brightness-110"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Загрузить</span>
                </button>
              </div>
              <button
                type="button"
                disabled={cloudBusy}
                onClick={onSignOutGoogle}
                className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Выйти из аккаунта</span>
              </button>
            </div>
          )}

          {cloudNote && (
            <div className="text-[11px] font-medium text-amber-200">{cloudNote}</div>
          )}
        </div>
      </div>
    </div>
  );
}
