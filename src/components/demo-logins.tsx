"use client";

import * as React from "react";
import { ArrowRight, ClipboardList, Crown, Dumbbell, Shield } from "lucide-react";
import { demoAccounts, demoPassword } from "@/lib/demo-accounts";
import { useSignIn } from "@/lib/session";
import { cn } from "@/lib/utils";

const icons = { premium: Crown, demo: Dumbbell, coach: ClipboardList, admin: Shield };

/** One click signs in. onPick lets the login form show which details are being used. */
export function DemoLogins({ onPick, className }: { onPick?: (email: string, password: string) => void; className?: string }) {
  const signIn = useSignIn();
  const [pending, setPending] = React.useState("");
  const [error, setError] = React.useState("");

  async function open(email: string) {
    setError("");
    setPending(email);
    onPick?.(email, demoPassword);
    try {
      await signIn({ email, password: demoPassword });
    } catch (cause) {
      setError((cause as Error).message);
      setPending("");
    }
  }

  return (
    <div>
      <div className={cn("grid gap-3", className)}>
        {demoAccounts.map((account) => {
          const Icon = icons[account.key];
          return (
            <button
              key={account.key}
              type="button"
              disabled={Boolean(pending)}
              onClick={() => open(account.email)}
              className="group forge-panel flex w-full items-center gap-4 rounded-md p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60"
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[4px] bg-primary-soft text-primary"><Icon className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg uppercase tracking-wide">{pending === account.email ? "Opening..." : account.role}</span>
                <span className="block truncate text-sm text-primary">{account.email}</span>
                <span className="mt-1 block text-sm leading-5 text-soft">{account.copy}</span>
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-soft transition group-hover:translate-x-1 group-hover:text-primary" />
            </button>
          );
        })}
      </div>
      {error ? <p role="alert" className="mt-3 rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">{error}</p> : null}
    </div>
  );
}
