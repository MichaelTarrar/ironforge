"use client";

import * as React from "react";
import { recommendLoad } from "@/lib/progression";

const weight = 100;
const target = 2;

/** Runs the same rule the app uses after a finished workout. */
export function NextSet() {
  const [left, setLeft] = React.useState(4);
  const { type, percent } = recommendLoad(left, target);
  const next = weight * (1 + percent / 100);
  const verdict = { load_increase: "Go heavier", load_reduction: "Back it off", maintain: "Hold the weight" }[type];

  return (
    <div className="forge-panel rounded-lg p-6 sm:p-8">
      <label htmlFor="reps-left" className="text-lg font-semibold">You benched {weight} kg. How many more reps did you have in you?</label>
      <div className="mt-8 flex items-center gap-5">
        <input id="reps-left" type="range" min={0} max={5} value={left} onChange={(event) => setLeft(Number(event.target.value))} className="h-11 w-full accent-heat-orange" />
        <span className="stat-number w-12 text-right text-5xl">{left}</span>
      </div>
      <div className="flex justify-between pr-17 text-sm text-soft"><span>Nothing left</span><span>Plenty left</span></div>
      <div className="mt-8 grid gap-6 border-t border-line pt-6 sm:grid-cols-[1fr_auto] sm:items-end" aria-live="polite">
        <div>
          <p className="font-display text-3xl uppercase tracking-wide">{verdict}</p>
          <p className="mt-2 max-w-sm leading-6 text-soft">The target was {target} reps in reserve. {percent ? `Being off by more than one moves the load ${Math.abs(percent)}% ${percent > 0 ? "up" : "down"}.` : "You landed within one rep of it, so nothing changes."}</p>
        </div>
        <p className="stat-number text-primary text-6xl sm:text-7xl">{next.toFixed(1)}<span className="ml-1 text-2xl">kg</span></p>
      </div>
    </div>
  );
}
