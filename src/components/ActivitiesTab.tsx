import { useEffect, useState } from 'react';
import {
  Compass,
  Gem,
  LockOpen,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Vault,
} from 'lucide-react';
import {
  EXPEDITIONS,
  MARKET_RESOURCES,
  getResourceUnitPrice,
  type ActivitiesState,
  type ResourceId,
} from '../tycoon/activities';
import { formatDuration, formatMoney } from '../tycoon/economy';

interface ActivitiesTabProps {
  activities: ActivitiesState;
  cash: number;
  incomePerSec: number;
  lastVaultSummary: string | null;
  onBuyResource: (resourceId: ResourceId, qty: number) => void;
  onSellResource: (resourceId: ResourceId, qty: number) => void;
  onStartExpedition: (expeditionId: string) => void;
  onClaimExpedition: (expeditionId: string) => void;
  onOpenVault: () => void;
}

function MiniSparkline({ values, color }: { values: number[]; color: string }) {
  const safeValues = values.length >= 2 ? values : [1, 1];
  const min = Math.min(...safeValues);
  const max = Math.max(...safeValues);
  const span = Math.max(0.05, max - min);
  const width = 92;
  const height = 28;
  const points = safeValues
    .map((v, i) => {
      const x = (i / (safeValues.length - 1)) * width;
      const y = height - 3 - ((v - min) / span) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const lastY =
    height - 3 - ((safeValues[safeValues.length - 1] - min) / span) * (height - 6);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="shrink-0 overflow-visible"
      aria-hidden="true"
    >
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
      <circle cx={width} cy={lastY} r="2.6" fill={color} />
    </svg>
  );
}

export function ActivitiesTab({
  activities,
  cash,
  incomePerSec,
  lastVaultSummary,
  onBuyResource,
  onSellResource,
  onStartExpedition,
  onClaimExpedition,
  onOpenVault,
}: ActivitiesTabProps) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, []);

  const vaultReady = now >= activities.nextVaultAt;
  const vaultWaitSec = Math.max(0, Math.ceil((activities.nextVaultAt - now) / 1000));

  return (
    <div className="space-y-4" data-testid="activities-tab">
      {/* Shift Vault (free every 2 min, zero free rubies) */}
      <div className="rounded-xl border border-amber-300/45 bg-gradient-to-br from-emerald-950/55 via-[#0d2424] to-rose-950/45 p-3.5 space-y-2.5 shadow-md">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-extrabold text-amber-200">
              <Vault className="h-4 w-4 shrink-0 text-amber-300" />
              <span>Сейф смены</span>
            </div>
            <p className="mt-0.5 text-[11px] text-emerald-100/85">
              Бесплатный бонус каждые 2 мин: слитки ₽, кристаллы 💎, турбо x2 или заряд лихорадки.
            </p>
          </div>
          <button
            type="button"
            data-testid="open-vault-btn"
            disabled={!vaultReady}
            onClick={onOpenVault}
            className={`min-h-[42px] shrink-0 rounded-lg px-3.5 py-2 font-mono-num text-xs font-extrabold whitespace-nowrap ${
              vaultReady ? 'xmas-btn-gold' : 'xmas-btn-dark opacity-70 cursor-not-allowed'
            }`}
          >
            {vaultReady ? (
              <span className="flex items-center gap-1.5">
                <LockOpen className="h-3.5 w-3.5" /> Открыть!
              </span>
            ) : (
              `Через ${formatDuration(vaultWaitSec)}`
            )}
          </button>
        </div>

        {lastVaultSummary && (
          <div className="flex items-center gap-1.5 rounded-md border border-emerald-400/35 bg-black/35 px-2.5 py-1.5 text-xs font-bold text-emerald-200">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span className="truncate">{lastVaultSummary}</span>
          </div>
        )}
      </div>

      {/* Resource Stock Market */}
      <div className="space-y-2.5" data-testid="resource-market">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-300">
            Биржа ресурсов (курс каждые 12с)
          </h3>
          <span className="font-mono-num text-[11px] text-emerald-200/80">
            Баланс: {formatMoney(cash)}
          </span>
        </div>

        <div className="space-y-2">
          {MARKET_RESOURCES.map((def) => {
            const item = activities.market[def.id];
            const price = getResourceUnitPrice(def, item, incomePerSec);
            const prevMult =
              item.history.length >= 2 ? item.history[item.history.length - 2] : item.multiplier;
            const deltaPct = Math.round(((item.multiplier - prevMult) / Math.max(0.1, prevMult)) * 100);
            const up = item.multiplier >= prevMult;
            const lineColor = up ? '#34d399' : '#fb7185';
            const canBuy1 = cash >= price;
            const canBuy10 = cash >= price * 10;
            const pnl =
              item.owned > 0 && item.avgCost > 0
                ? Math.round((price - item.avgCost) * item.owned)
                : 0;

            return (
              <div
                key={def.id}
                data-testid={`market-row-${def.id}`}
                className="rounded-lg border border-sky-400/25 bg-[#092024]/92 p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border font-mono-num text-xs font-extrabold text-white"
                      style={{
                        borderColor: `${def.color}88`,
                        backgroundColor: `${def.color}26`,
                      }}
                    >
                      {def.symbol}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-bold text-white">
                        <span>{def.name}</span>
                        <span
                          className={`flex items-center gap-0.5 rounded px-1 py-0.5 font-mono-num text-[10px] font-extrabold ${
                            up
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          {deltaPct >= 0 ? `+${deltaPct}%` : `${deltaPct}%`}
                        </span>
                      </div>
                      <div className="font-mono-num text-[11px] text-emerald-100/80">
                        {formatMoney(price)} / шт.
                        {item.owned > 0 && (
                          <span className="ml-1.5 text-sky-200">
                            · У вас: {item.owned}
                            {pnl !== 0 && (
                              <span className={pnl > 0 ? ' text-emerald-300' : ' text-rose-300'}>
                                {' '}
                                ({pnl > 0 ? '+' : ''}
                                {formatMoney(pnl)})
                              </span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <MiniSparkline values={item.history} color={lineColor} />
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    data-testid={`buy-${def.id}-1`}
                    disabled={!canBuy1}
                    onClick={() => onBuyResource(def.id, 1)}
                    className={`min-h-[34px] rounded-md px-2 py-1 font-mono-num text-[11px] font-extrabold whitespace-nowrap ${
                      canBuy1 ? 'xmas-btn-green' : 'xmas-btn-dark opacity-55 cursor-not-allowed'
                    }`}
                  >
                    Купить +1
                  </button>
                  <button
                    type="button"
                    data-testid={`buy-${def.id}-10`}
                    disabled={!canBuy10}
                    onClick={() => onBuyResource(def.id, 10)}
                    className={`min-h-[34px] rounded-md px-2 py-1 font-mono-num text-[11px] font-extrabold whitespace-nowrap ${
                      canBuy10 ? 'xmas-btn-ice' : 'xmas-btn-dark opacity-55 cursor-not-allowed'
                    }`}
                  >
                    Купить +10
                  </button>
                  <button
                    type="button"
                    data-testid={`sell-${def.id}-all`}
                    disabled={item.owned <= 0}
                    onClick={() => onSellResource(def.id, item.owned)}
                    className={`min-h-[34px] rounded-md px-2 py-1 font-mono-num text-[11px] font-extrabold whitespace-nowrap ${
                      item.owned > 0 ? 'xmas-btn-gold' : 'xmas-btn-dark opacity-50 cursor-not-allowed'
                    }`}
                  >
                    Продать всё
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Expeditions */}
      <div className="space-y-2.5" data-testid="expeditions-list">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-300">
            <Compass className="h-3.5 w-3.5 text-amber-300" />
            <span>Экспедиции (выполнено: {activities.completedExpeditionsCount})</span>
          </div>
        </div>

        <div className="space-y-2">
          {EXPEDITIONS.map((exp) => {
            const active = activities.activeExpeditions[exp.id];
            const estCash = Math.max(exp.minCash, Math.floor(incomePerSec * exp.cashSecondsReward));
            const remainingSec = active ? Math.max(0, Math.ceil((active.endsAt - now) / 1000)) : 0;
            const ready = Boolean(active && now >= active.endsAt);
            const pct = active
              ? Math.min(100, Math.max(0, ((now - active.startedAt) / Math.max(1, active.endsAt - active.startedAt)) * 100))
              : 0;

            return (
              <div
                key={exp.id}
                data-testid={`expedition-${exp.id}`}
                className="rounded-lg border p-3 space-y-2"
                style={{
                  borderColor: `${exp.accentColor}55`,
                  background: `linear-gradient(135deg, ${exp.accentColor}1f 0%, rgba(10, 28, 30, 0.94) 65%)`,
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-white truncate">{exp.name}</div>
                    <div className="text-[11px] text-emerald-100/80">{exp.desc}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-num text-[11px] text-amber-200">
                      <span>+{formatMoney(estCash)}</span>
                      <span className="flex items-center gap-0.5 text-sky-300">
                        <Gem className="h-3 w-3" /> +{exp.rewardGems}
                      </span>
                      {exp.bonusTurboSec > 0 && (
                        <span className="text-emerald-300">+{exp.bonusTurboSec}с x2</span>
                      )}
                      {exp.bonusFeverCharge > 0 && (
                        <span className="text-rose-200">+{exp.bonusFeverCharge}% жар</span>
                      )}
                    </div>
                  </div>

                  {!active ? (
                    <button
                      type="button"
                      data-testid={`start-${exp.id}`}
                      onClick={() => onStartExpedition(exp.id)}
                      className="xmas-btn-red min-h-[40px] shrink-0 rounded-lg px-3 py-1.5 font-mono-num text-xs font-extrabold whitespace-nowrap"
                    >
                      Старт ({formatDuration(exp.durationSec)})
                    </button>
                  ) : ready ? (
                    <button
                      type="button"
                      data-testid={`claim-${exp.id}`}
                      onClick={() => onClaimExpedition(exp.id)}
                      className="xmas-btn-green min-h-[40px] shrink-0 rounded-lg px-3 py-1.5 text-xs font-extrabold whitespace-nowrap"
                    >
                      Забрать!
                    </button>
                  ) : (
                    <span className="shrink-0 rounded-lg border border-amber-300/35 bg-black/40 px-2.5 py-2 font-mono-num text-xs font-bold text-amber-200">
                      {formatDuration(remainingSec)}
                    </span>
                  )}
                </div>

                {active && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/45">
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: ready ? '#34d399' : exp.accentColor,
                      }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
