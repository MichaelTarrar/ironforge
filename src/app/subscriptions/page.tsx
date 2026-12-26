"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { PublicFooter, PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";
import { useMe } from "@/lib/session";
import { cn } from "@/lib/utils";

const plans = [
  { name: "Free", price: "$0", period: "", hot: false, features: ["Meal logging", "Basic workout logging", "Your own foods", "Athlete profile"] },
  { name: "Premium Athlete", price: "$19", period: "a month", hot: true, features: ["Everything in Free", "Advanced analytics", "Premium programs", "Next-weight suggestions", "Plans from your coach"] },
  { name: "Coach Pro", price: "$49", period: "a month", hot: false, features: ["Client dashboard", "Assign diets and workouts", "Private notes", "Client reports"] },
];

export default function SubscriptionsPage() {
  const signedIn = Boolean(useMe().data);
  return (
    <>
      <PublicNav />
      <main className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <h1 className="text-6xl leading-none sm:text-8xl">Pick your <span className="heat-text">plates</span></h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-soft">Start free. Move up when you want analytics, programs or coaching tools. An admin approves each upgrade, and no card is taken here.</p>
        <div className="mt-12 grid gap-5 lg:grid-cols-3 lg:items-stretch">
          {plans.map((plan) => (
            <div key={plan.name} className={cn("forge-panel flex flex-col rounded-lg p-7", plan.hot && "border-2 border-heat-orange shadow-[0_24px_80px_-32px_var(--heat-orange)] lg:-my-4 lg:py-11")}>
              <h2 className="text-2xl tracking-wide">{plan.name}</h2>
              <p className="mt-5 flex items-baseline gap-2"><span className={cn("stat-number text-7xl", plan.hot && "heat-text")}>{plan.price}</span><span className="font-semibold text-soft">{plan.period}</span></p>
              <ul className="mt-8 flex-1 space-y-3.5">
                {plan.features.map((feature) => <li key={feature} className="flex gap-3"><Check className="mt-0.5 h-5 w-5 shrink-0 text-primary" strokeWidth={3} />{feature}</li>)}
              </ul>
              <Link href={signedIn ? "/profile/subscription" : "/register"} className="mt-8 block"><Button size="lg" variant={plan.hot ? "default" : "secondary"} className="w-full">{signedIn ? "Manage your plan" : plan.price === "$0" ? "Start free" : `Get ${plan.name}`}</Button></Link>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
