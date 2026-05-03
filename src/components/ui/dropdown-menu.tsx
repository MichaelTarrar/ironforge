"use client";

import * as React from "react";

export function DropdownMenu({
  label,
  children,
}: {
  label: React.ReactNode;
  children: React.ReactNode;
}) {
  const [open, setOpen] = React.useState(false);
  return (
    <div className="relative">
      <button className="rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm" onClick={() => setOpen((value) => !value)}>
        {label}
      </button>
      {open ? <div className="absolute right-0 top-11 z-20 min-w-44 rounded-md border border-white/10 bg-zinc-950 p-2 shadow-xl">{children}</div> : null}
    </div>
  );
}
