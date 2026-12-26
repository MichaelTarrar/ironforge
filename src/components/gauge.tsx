import * as React from "react";

/** A ring that fills from red to yellow. */
export function Gauge({ percent, value, unit, size = 190 }: { percent: number; value: string; unit: string; size?: number }) {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const length = 2 * Math.PI * 80;
  const filled = Math.min(100, Math.max(0, percent)) / 100;
  return (
    <div className="relative mx-auto grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${value} ${unit}, ${Math.round(percent)}% of target`}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90">
        <defs><linearGradient id={id} x1="0" y1="1" x2="1" y2="0"><stop offset="0" stopColor="var(--heat-red)" /><stop offset="0.5" stopColor="var(--heat-orange)" /><stop offset="1" stopColor="var(--heat-yellow)" /></linearGradient></defs>
        <circle cx="100" cy="100" r="80" fill="none" stroke="var(--muted)" strokeWidth="20" />
        {filled > 0 ? <circle cx="100" cy="100" r="80" fill="none" stroke={`url(#${id})`} strokeWidth="20" strokeDasharray={`${length * filled} ${length}`} /> : null}
      </svg>
      <div className="relative text-center">
        <p className="stat-number text-4xl">{value}</p>
        <p className="mt-1 text-sm font-semibold text-soft">{unit}</p>
      </div>
    </div>
  );
}
