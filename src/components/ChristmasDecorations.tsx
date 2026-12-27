import React from 'react';

interface ChristmasDecorationsProps {
  showSnow: boolean;
  showEffects: boolean;
}

const BULB_COLORS = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#f472b6', '#fb923c'];

const FLAKES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 4.2 + 1) % 98}%`,
  size: `${3 + (i % 4) * 1.5}px`,
  duration: `${8 + (i % 6) * 2.2}s`,
  delay: `${-(i * 0.8)}s`,
}));

export const ChristmasDecorations: React.FC<ChristmasDecorationsProps> = ({
  showSnow,
  showEffects,
}) => {
  return (
    <>
      {/* Hanging twinkling garland strip along the very top edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-around overflow-hidden px-1"
      >
        {Array.from({ length: 20 }, (_, i) => {
          const color = BULB_COLORS[i % BULB_COLORS.length];
          return (
            <div key={i} className="flex flex-col items-center">
              <div className="h-1.5 w-0.5 bg-emerald-950/90" />
              <div
                className={`h-2.5 w-2.5 rounded-full ${showEffects ? 'xmas-bulb' : ''}`}
                style={{
                  backgroundColor: color,
                  animationDelay: `${(i % 5) * 0.35}s`,
                  boxShadow: showEffects ? `0 0 8px 1px ${color}` : 'none',
                }}
              />
            </div>
          );
        })}
      </div>

      {/* Subtle decorative ornaments in bottom corners */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-2 left-2 z-20 hidden sm:flex items-center gap-1.5 text-lg opacity-80 drop-shadow"
      >
        <span>🎄</span>
        <span>🎁</span>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-2 right-2 z-20 hidden sm:flex items-center gap-1.5 text-lg opacity-80 drop-shadow"
      >
        <span>⛄</span>
        <span>❄️</span>
      </div>

      {/* Light ambient snowfall scattered across the entire UI */}
      {showSnow && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
          {FLAKES.map((f) => (
            <span
              key={f.id}
              className="xmas-flake absolute -top-4 rounded-full bg-white/80"
              style={{
                left: f.left,
                width: f.size,
                height: f.size,
                animationDuration: f.duration,
                animationDelay: f.delay,
              }}
            />
          ))}
        </div>
      )}
    </>
  );
};
