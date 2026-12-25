"use client";

import Link from "next/link";
import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/client-api";
import { roleHomePath, type AccessSession } from "@/lib/access-control";

const plans = [
  { name: "Free", price: "$0", label: "Free", features: ["Nutrition logging", "Basic workout logging", "Custom food submissions", "Athletic profile"] },
  { name: "Premium Athlete", price: "$19/mo", label: "Premium", features: ["Advanced analytics", "Premium mesocycles", "Adaptive recommendations", "Coach assigned plans"] },
  { name: "Coach Pro", price: "$49/mo", label: "Coach Plan", features: ["Client dashboard", "Diet plan assignment", "Private coach notes", "Compliance reports"] },
];

export default function SubscriptionsPage() {
  const [joinHref, setJoinHref] = React.useState("/register");
  const [authenticated, setAuthenticated] = React.useState(false);

  React.useEffect(() => {
    let active = true;
    api<{ user: AccessSession }>("/api/auth/me")
      .then((data) => {
        if (active) setJoinHref(roleHomePath(data.user));
        if (active) setAuthenticated(true);
      })
      .catch(() => {
        if (active) setJoinHref("/register");
        if (active) setAuthenticated(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="bg-background min-h-screen">
      <PublicNav />
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight">Plans</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-soft">Start free. Upgrade when you want analytics, programs or coaching tools.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.name} className="p-5">
              <h2 className="text-xl font-bold">{plan.name}</h2>
              <p className="mt-2 text-3xl font-bold text-primary">{plan.price}</p>
              <div className="mt-5 space-y-3">
                {plan.features.map((feature) => (
                  <p key={feature} className="flex items-start gap-2 text-sm text-soft">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    {feature}
                  </p>
                ))}
              </div>
            </Card>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href={joinHref}><Button>Get started</Button></Link>
          {authenticated ? <Link href="/profile/subscription"><Button>Request / Upgrade</Button></Link> : null}
          <Link href="/login"><Button variant="secondary">Log In</Button></Link>
          <Link href="/coaching"><Button variant="secondary">Talk to Coach</Button></Link>
        </div>
      </section>
    </main>
  );
}
