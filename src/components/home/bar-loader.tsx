"use client";

import * as React from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { estimateOneRepMax } from "@/lib/prs";

const plates = {
  25: { height: 300, width: 46, fill: "#d9190f", edge: "#7d0a05", ink: "#fff" },
  20: { height: 300, width: 40, fill: "#ff6413", edge: "#9c3103", ink: "#160700" },
  15: { height: 262, width: 34, fill: "#ffc527", edge: "#a37406", ink: "#160700" },
  10: { height: 214, width: 28, fill: "#3a2e27", edge: "#15100d", ink: "#fbf3ea" },
  5: { height: 156, width: 22, fill: "#efe3d6", edge: "#9d8f81", ink: "#160700" },
} as const;

type Plate = keyof typeof plates;
const sizes: Plate[] = [25, 20, 15, 10, 5];
const barKg = 20;
const maxPerSide = 6;

export function BarLoader() {
  const [stack, setStack] = React.useState<Plate[]>([25, 20, 10]);
  const [reps, setReps] = React.useState(5);
  const total = barKg + 2 * stack.reduce((sum, plate) => sum + plate, 0);
  const full = stack.length >= maxPerSide;

  return (
    <div className="relative">
      <Barbell stack={stack} total={total} className="hidden h-auto w-full sm:block" viewBox="0 0 1200 340" />
      <Barbell stack={stack} total={total} className="h-auto w-full sm:hidden" viewBox="690 0 510 340" />

      <div className="forge-panel mx-auto mt-2 grid max-w-6xl gap-6 rounded-lg p-5 sm:p-6 lg:grid-cols-[1fr_auto_auto] lg:items-center lg:gap-10">
        <div>
          <p className="text-sm font-semibold text-soft">Add a pair of plates</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {sizes.map((size) => (
              <button
                key={size}
                type="button"
                disabled={full}
                onClick={() => setStack((current) => [...current, size].sort((a, b) => b - a))}
                aria-label={`Add a pair of ${size} kilogram plates`}
                className="grid h-13 w-13 place-items-center rounded-full border-4 font-display text-lg transition duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40"
                style={{ background: plates[size].fill, borderColor: plates[size].edge, color: plates[size].ink }}
              >
                {size}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setStack([])}
              disabled={!stack.length}
              className="ml-1 inline-flex h-11 items-center gap-2 rounded-[4px] border border-line px-3 text-sm font-semibold transition hover:border-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40"
            >
              <RotateCcw className="h-4 w-4" /> Strip the bar
            </button>
          </div>
          <p className="mt-3 text-sm text-soft" aria-live="polite">{full ? "The sleeves are full. Strip the bar to start again." : `${stack.length} of ${maxPerSide} pairs on a ${barKg} kg bar`}</p>
        </div>

        <div>
          <p className="text-sm font-semibold text-soft">Reps</p>
          <div className="mt-3 flex items-center gap-3">
            <Stepper label="One rep fewer" disabled={reps <= 1} onClick={() => setReps(reps - 1)}><Minus className="h-4 w-4" /></Stepper>
            <span className="stat-number w-10 text-center text-4xl">{reps}</span>
            <Stepper label="One rep more" disabled={reps >= 12} onClick={() => setReps(reps + 1)}><Plus className="h-4 w-4" /></Stepper>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-6 border-t border-line pt-5 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0" aria-live="polite">
          <div>
            <dt className="text-sm font-semibold text-soft">On the bar</dt>
            <dd className="stat-number mt-2 text-4xl sm:text-5xl">{total}<span className="ml-1 text-xl text-soft">kg</span></dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-soft">Estimated max</dt>
            <dd className="stat-number heat-text mt-2 text-4xl sm:text-5xl">{Math.round(reps === 1 ? total : estimateOneRepMax(total, reps))}<span className="ml-1 text-xl">kg</span></dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

function Stepper({ label, children, ...props }: { label: string; disabled: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} className="grid h-11 w-11 place-items-center rounded-[4px] border border-line transition hover:border-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-40" {...props}>
      {children}
    </button>
  );
}

function Barbell({ stack, total, className, viewBox }: { stack: Plate[]; total: number; className: string; viewBox: string }) {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const heat = Math.min(1, (total - barKg) / 250);
  const placed = stack.reduce<Array<{ size: Plate; x: number; key: string }>>((list, size, index) => {
    const previous = list[index - 1];
    const x = previous ? previous.x + plates[previous.size].width + 3 : 0;
    return [...list, { size, x, key: `${size}-${stack.slice(0, index).filter((item) => item === size).length}` }];
  }, []);

  return (
    <svg viewBox={viewBox} className={className} role="img" aria-label={`Barbell loaded to ${total} kilograms`}>
      <defs>
        <linearGradient id={`${id}steel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6d625b" /><stop offset="0.35" stopColor="#e9e0d8" /><stop offset="1" stopColor="#3a332f" />
        </linearGradient>
        <linearGradient id={`${id}hot`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e3231a" /><stop offset="0.3" stopColor="#ff6413" /><stop offset="0.5" stopColor="#ffd75e" /><stop offset="0.7" stopColor="#ff6413" /><stop offset="1" stopColor="#e3231a" />
        </linearGradient>
        <linearGradient id={`${id}round`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" /><stop offset="0.16" stopColor="#fff" stopOpacity="0" /><stop offset="0.75" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.5" />
        </linearGradient>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor="#ff6413" stopOpacity="0.55" /><stop offset="1" stopColor="#ff6413" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="600" cy="170" rx="560" ry="150" fill={`url(#${id}glow)`} style={{ opacity: 0.15 + heat * 0.85, transition: "opacity 600ms" }} />
      <rect x="20" y="158" width="1160" height="24" rx="6" fill={`url(#${id}steel)`} />
      <rect x="306" y="162" width="588" height="16" fill={`url(#${id}steel)`} />
      <rect x="306" y="162" width="588" height="16" fill={`url(#${id}hot)`} style={{ opacity: heat, transition: "opacity 600ms" }} />
      {[1, -1].map((side) => (
        <g key={side} transform={side === 1 ? undefined : "translate(1200 0) scale(-1 1)"}>
          <rect x="880" y="138" width="16" height="64" rx="4" fill={`url(#${id}steel)`} />
          {placed.map(({ size, x, key }) => {
            const plate = plates[size];
            const left = 899 + x;
            const middle = left + plate.width / 2;
            return (
              <g key={key} className="plate-in">
                <rect x={left} y={170 - plate.height / 2} width={plate.width} height={plate.height} rx="9" fill={plate.fill} stroke={plate.edge} strokeWidth="2" />
                <rect x={left + plate.width * 0.3} y={170 - plate.height / 2 + 14} width={plate.width * 0.4} height={plate.height - 28} rx="6" fill={plate.edge} opacity="0.35" />
                <rect x={left} y={170 - plate.height / 2} width={plate.width} height={plate.height} rx="9" fill={`url(#${id}round)`} />
                <text x={middle} y="170" fill={plate.ink} fontSize="20" fontFamily="var(--font-display)" textAnchor="middle" dominantBaseline="central" transform={`${side === -1 ? `translate(${middle * 2} 0) scale(-1 1) ` : ""}rotate(-90 ${middle} 170)`}>{size} KG</text>
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
