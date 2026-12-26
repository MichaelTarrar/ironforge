/** A ring that fills towards a target. */
export function Gauge({ percent, value, unit, size = 190 }: { percent: number; value: string; unit: string; size?: number }) {
  const length = 2 * Math.PI * 80;
  const filled = Math.min(100, Math.max(0, percent)) / 100;
  return (
    <div className="relative mx-auto grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${value} ${unit}, ${Math.round(percent)}% of target`}>
      <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90">
        <circle cx="100" cy="100" r="80" fill="none" stroke="var(--muted)" strokeWidth="20" />
        {filled > 0 ? <circle cx="100" cy="100" r="80" fill="none" stroke="var(--heat-orange)" strokeWidth="20" strokeDasharray={`${length * filled} ${length}`} /> : null}
      </svg>
      <div className="relative text-center">
        <p className="stat-number text-4xl">{value}</p>
        <p className="mt-1 text-sm font-semibold text-soft">{unit}</p>
      </div>
    </div>
  );
}
