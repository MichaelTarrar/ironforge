import type { ReactNode } from "react";

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold text-foreground">
      {label}
      <span className="mt-2 block">{children}</span>
      {error ? <span className="mt-1 block text-sm font-medium text-danger">{error}</span> : null}
    </label>
  );
}
