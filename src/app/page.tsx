import Link from "next/link";
import { Activity, ArrowRight, BarChart3, BrainCircuit, CheckCircle2, Dumbbell, LineChart, ShieldCheck, Soup, Users } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const modules = [
  { icon: Soup, title: "Nutrition tracking", copy: "Verified foods, custom foods, frozen macro logs, coach targets, and daily adherence checks." },
  { icon: Dumbbell, title: "Workout tracking", copy: "Mesocycle sessions, standalone lifts, cardio, recovery work, sets, RIR, RPE, rest, and PR history." },
  { icon: BrainCircuit, title: "Adaptive progression", copy: "Volume, fatigue, PR velocity, and RIR signals become next-week recommendations." },
  { icon: Users, title: "Coach-client management", copy: "Consent-aware coaching with assigned plans, private notes, contract windows, and client reports." },
  { icon: BarChart3, title: "Analytics", copy: "Weight trends, macro adherence, session history, volume by muscle group, and platform-level admin metrics." },
  { icon: ShieldCheck, title: "Role-aware controls", copy: "Free, Premium, Coach Plan, and Admin Only features are clearly labeled and permission gated." },
];

const premium = ["Premium mesocycles", "Advanced analytics", "Adaptive recommendations", "Coach assigned plans", "Client compliance reports", "Admin content moderation"];

export default function Home() {
  return (
    <main className="forge-bg min-h-screen overflow-hidden">
      <PublicNav />

      <section className="mx-auto grid min-h-[calc(100vh-86px)] max-w-7xl items-center gap-10 px-6 pb-16 pt-6 lg:grid-cols-[1fr_0.9fr]">
        <div>
          <Badge>Elite fitness operating system</Badge>
          <h1 className="mt-6 max-w-4xl text-5xl font-black leading-[0.95] tracking-tight text-white sm:text-7xl">
            IronForge AI Fitness
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-300">
            A performance command center for athletes and coaches: nutrition logging, standalone workouts, mesocycle progression, client oversight, and admin-grade platform management in one Next.js system.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register">
              <Button size="lg">Join Now <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <Link href="/why-choose-us">
              <Button size="lg" variant="secondary">See the platform</Button>
            </Link>
          </div>
        </div>

        <Card className="gradient-border p-5">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-cyan-200">Command center</p>
              <h2 className="mt-1 text-2xl font-black">Today’s athlete ops</h2>
            </div>
            <Activity className="h-8 w-8 text-lime-300" />
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[
              ["Calories", "2,704 / 3,000 kcal", 90],
              ["Protein", "188 / 205 g", 92],
              ["Workout", "Upper Forge complete", 100],
              ["Coach plan", "Threshold met", 94],
            ].map(([label, value, progress]) => (
              <div key={label} className="rounded-md border border-white/10 bg-white/5 p-4">
                <p className="text-xs uppercase tracking-[0.16em] text-zinc-500">{label}</p>
                <p className="mt-2 text-xl font-bold text-white">{value}</p>
                <Progress value={Number(progress)} className="mt-3" />
              </div>
            ))}
          </div>
          <div className="mt-5 rounded-md border border-cyan-300/20 bg-cyan-300/10 p-4">
            <p className="text-sm font-semibold text-cyan-100">Adaptive progression</p>
            <p className="mt-1 text-sm leading-6 text-zinc-300">Bench top sets landed above target RIR. Next exposure recommends a 2.5% load increase and stable set volume.</p>
          </div>
        </Card>
      </section>

      <section className="border-y border-white/10 bg-black/25">
        <div className="mx-auto grid max-w-7xl gap-4 px-6 py-12 md:grid-cols-3">
          {[
            ["Real logs", "Meals and workouts store computed values, not placeholders."],
            ["Real coaching", "Client visibility depends on assignments, consent, and nutrition/workout access flags."],
            ["Real operations", "Admin views manage users, roles, content, analytics, and platform health."],
          ].map(([title, copy]) => (
            <div key={title}>
              <CheckCircle2 className="h-6 w-6 text-lime-200" />
              <h3 className="mt-3 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-zinc-400">{copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <Badge>What the platform does</Badge>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {modules.map((module) => (
            <Card key={module.title} className="p-5">
              <module.icon className="h-7 w-7 text-cyan-200" />
              <h3 className="mt-5 text-lg font-bold">{module.title}</h3>
              <p className="mt-3 text-sm leading-6 text-zinc-400">{module.copy}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-white/[0.03]">
        <div className="mx-auto grid max-w-7xl gap-8 px-6 py-16 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <Badge>Premium features</Badge>
            <h2 className="mt-4 text-3xl font-black">Built for athletes who log, coaches who manage, and admins who operate.</h2>
            <p className="mt-4 text-sm leading-7 text-zinc-400">Free users get the core ledger. Paid athletes unlock advanced analytics, premium training, adaptive recommendations, and coach plan workflows. Coaches and admins get their own role-specific workspaces instead of personal calorie widgets.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {premium.map((item) => (
              <div key={item} className="flex items-center gap-3 rounded-md border border-white/10 bg-black/25 px-4 py-3 text-sm font-semibold text-white">
                <LineChart className="h-4 w-4 text-lime-200" />
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="flex flex-wrap items-center justify-between gap-5 border-t border-white/10 pt-10">
          <div>
            <h2 className="text-3xl font-black">Ready to train with a system that remembers the details?</h2>
            <p className="mt-2 text-zinc-400">Create an account, complete your athletic profile, and start logging real training and nutrition.</p>
          </div>
          <Link href="/register">
            <Button size="lg">Start free <ArrowRight className="h-4 w-4" /></Button>
          </Link>
        </div>
      </section>
    </main>
  );
}
