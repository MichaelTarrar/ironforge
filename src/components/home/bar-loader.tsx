"use client";

import * as React from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { estimateOneRepMax } from "@/lib/prs";

const plates = {
  25: { height: 290, width: 38, fill: "#c93a2c", ink: "#ffffff" },
  20: { height: 290, width: 32, fill: "#ee7631", ink: "#150c05" },
  15: { height: 246, width: 28, fill: "#efb93f", ink: "#150c05" },
  10: { height: 198, width: 24, fill: "#4a4947", ink: "#f3f1ed" },
  5: { height: 146, width: 20, fill: "#dedad2", ink: "#150c05" },
} as const;

export type Plate = keyof typeof plates;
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

      <div className="forge-panel mx-auto mt-6 grid gap-6 rounded-lg p-5 sm:p-6 lg:grid-cols-[1fr_auto_auto] lg:items-center lg:gap-10">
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
                className="grid h-13 w-13 place-items-center rounded-full font-display text-lg transition duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-40"
                style={{ background: plates[size].fill, color: plates[size].ink }}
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
            <dd className="stat-number text-primary mt-2 text-4xl sm:text-5xl">{Math.round(reps === 1 ? total : estimateOneRepMax(total, reps))}<span className="ml-1 text-xl">kg</span></dd>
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

export function Barbell({ stack, total, className, viewBox }: { stack: Plate[]; total: number; className: string; viewBox: string }) {
  const placed = stack.reduce<Array<{ size: Plate; x: number; key: string }>>((list, size, index) => {
    const previous = list[index - 1];
    const x = previous ? previous.x + plates[previous.size].width : 0;
    return [...list, { size, x, key: `${size}-${stack.slice(0, index).filter((item) => item === size).length}` }];
  }, []);

  return (
    <svg viewBox={viewBox} className={className} role="img" aria-label={`Barbell loaded to ${total} kilograms`}>
      <Steel x={300} y={163} width={600} height={14} />
      {[1, -1].map((side) => (
        <g key={side} transform={side === 1 ? undefined : "translate(1200 0) scale(-1 1)"}>
          <Steel x={890} y={157} width={290} height={26} />
          {placed.map(({ size, x, key }) => {
            const { height, width, fill, ink } = plates[size];
            const left = 898 + x;
            const top = 170 - height / 2;
            const middle = left + width / 2;
            return (
              <g key={key} className="plate-in">
                <rect x={left} y={top} width={width} height={height} rx="7" fill={fill} />
                <rect x={left + 4} y={top + 10} width="3" height={height - 20} rx="1.5" fill="#fff" opacity="0.28" />
                <rect x={left + width - 3} y={top + 6} width="3" height={height - 12} fill="#000" opacity="0.32" />
                <text x={middle} y="170" fill={ink} fontSize="17" fontFamily="var(--font-display)" textAnchor="middle" dominantBaseline="central" transform={side === -1 ? `translate(${middle * 2} 0) scale(-1 1)` : undefined}>{size}</text>
              </g>
            );
          })}
          <Steel x={882} y={142} width={14} height={56} />
        </g>
      ))}
    </svg>
  );
}

/** A flat steel part: one body, one highlight, one shadow. */
function Steel({ x, y, width, height }: { x: number; y: number; width: number; height: number }) {
  return (
    <g>
      <rect x={x} y={y} width={width} height={height} rx="3" fill="#a9a59e" />
      <rect x={x} y={y + height * 0.2} width={width} height={height * 0.22} fill="#e4e1db" />
      <rect x={x} y={y + height * 0.78} width={width} height={height * 0.22} rx="2" fill="#7d7973" />
    </g>
  );
}
