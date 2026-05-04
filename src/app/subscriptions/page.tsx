"use client";

import Link from "next/link";
import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/client-api";
import { roleHomePath, type AccessSession } from "@/lib/access-control";

const plans = [
  { name: "Free", price: "$0", label: "Free", features: ["Nutrition logging", "Basic workout logging", "Custom food submissions", "Athletic profile"] },
  { name: "Premium Athlete", price: "$19/mo", label: "Premium", features: ["Advanced analytics", "Premium mesocycles", "Adaptive recommendations", "Coach assigned plans"] },
  { name: "Coach Pro", price: "$49/mo", label: "Coach Plan", features: ["Client dashboard", "Diet plan assignment", "Private coach notes", "Compliance reports"] },
  { name: "Admin Internal", price: "Internal", label: "Admin Only", features: ["User management", "Role and permission overview", "Food and exercise moderation", "Platform health"] },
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
    <main className="forge-bg min-h-screen">
      <PublicNav />
      <section className="mx-auto max-w-7xl px-6 py-16">
        <Badge>Subscriptions</Badge>
        <h1 className="mt-5 max-w-3xl text-5xl font-black tracking-tight">Clear plans for athletes, coaches, and operators.</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-zinc-300">Plans explain what each role can use. Access is granted only through account creation, login, or administrator-managed subscription assignment.</p>
        <div className="mt-10 grid gap-4 lg:grid-cols-4">
          {plans.map((plan) => (
            <Card key={plan.name} className="p-5">
              <Badge>{plan.label}</Badge>
              <h2 className="mt-5 text-2xl font-black">{plan.name}</h2>
              <p className="mt-2 text-3xl font-black text-lime-200">{plan.price}</p>
              <div className="mt-5 space-y-3">
                {plan.features.map((feature) => (
                  <p key={feature} className="flex items-start gap-2 text-sm text-zinc-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-200" />
                    {feature}
                  </p>
                ))}
              </div>
            </Card>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <Link href={joinHref}><Button>Join Now</Button></Link>
          {authenticated ? <Link href="/profile/subscription"><Button>Request / Upgrade</Button></Link> : null}
          <Link href="/login"><Button variant="secondary">Log In</Button></Link>
          <Link href="/coaching"><Button variant="secondary">Talk to Coach</Button></Link>
        </div>
      </section>
    </main>
  );
}
