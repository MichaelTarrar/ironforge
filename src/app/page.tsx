import Link from "next/link";
import { Activity, ArrowRight, BarChart3, BrainCircuit, Dumbbell, ShieldCheck, Soup, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const features = [
  { icon: BrainCircuit, title: "Adaptive hypertrophy engine", copy: "RIR, RPE, completed volume, and PR velocity become load and set recommendations." },
  { icon: Soup, title: "Nutrition command center", copy: "Search verified foods, freeze macro values at log time, and compare today against targets." },
  { icon: Users, title: "Coach-client operating system", copy: "Consent-aware nutrition, workout, and metric access backed by role permissions." },
  { icon: BarChart3, title: "Analytics and PR tracking", copy: "Bodyweight, macro adherence, weekly muscle volume, and estimated 1RM trends." },
];

const platformProof = [
  { icon: ShieldCheck, title: "RBAC guarded", copy: "Every protected operation authenticates, resolves permissions, gates routes, then checks ownership or coach consent." },
  { icon: Dumbbell, title: "Mesocycle native", copy: "Templates, active blocks, workout sessions, set logging, volume records, and deload weeks are first-class." },
  { icon: BarChart3, title: "Operator grade", copy: "Dashboards surface adherence, body metrics, muscle group volume, PRs, and adaptive adjustment history." },
];

export default function Home() {
  return (
    <main className="forge-bg min-h-screen overflow-hidden">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-md bg-lime-300 font-black text-black">IF</span>
          <span className="font-black uppercase tracking-[0.18em] text-white">IronForge</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-zinc-300 hover:text-white">Login</Link>
          <Link href="/register">
            <Button size="sm">Start free</Button>
          </Link>
        </div>
      </nav>

      <section className="mx-auto grid min-h-[calc(100vh-96px)] max-w-7xl items-center gap-10 px-6 pb-14 pt-4 lg:grid-cols-[1.02fr_0.98fr]">
        <div>
          <Badge>Enterprise fitness intelligence</Badge>
          <h1 className="mt-6 max-w-4xl text-5xl font-black leading-[0.95] tracking-tight text-white sm:text-7xl">
            IronForge AI Fitness
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-zinc-300">
            A premium training and nutrition platform for lifters, coaches, and operators who need adaptive progression, macro accuracy, consent-aware coaching, and real analytics in one system.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register">
              <Button size="lg">Create account <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <Link href="/login">
              <Button size="lg" variant="secondary">Demo login</Button>
            </Link>
          </div>
        </div>

        <div className="relative">
          <Card className="gradient-border p-5">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-cyan-200">Athlete command</p>
                <h2 className="mt-1 text-2xl font-black">Week 3 Upper Forge</h2>
              </div>
              <Activity className="h-8 w-8 text-lime-300" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                ["Calories", "2,186 / 2,850", 77],
                ["Protein", "164g / 190g", 86],
                ["Chest volume", "13 sets", 82],
                ["Recovery load", "Green", 91],
              ].map(([label, value, progress]) => (
                <div key={label} className="rounded-lg border border-white/10 bg-white/5 p-4">
                  <p className="text-xs uppercase tracking-[0.16em] text-zinc-500">{label}</p>
                  <p className="mt-2 text-xl font-bold text-white">{value}</p>
                  <Progress value={Number(progress)} className="mt-3" />
                </div>
              ))}
            </div>
            <div className="mt-5 rounded-lg border border-lime-300/20 bg-lime-300/10 p-4">
              <p className="text-sm font-semibold text-lime-100">Adaptive recommendation</p>
              <p className="mt-1 text-sm text-zinc-300">Bench press RIR averaged 3.4 against target 2. Add 2.5% load next exposure.</p>
            </div>
          </Card>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-4 px-6 pb-20 md:grid-cols-2 xl:grid-cols-4">
        {features.map((feature) => (
          <Card key={feature.title} className="p-5">
            <feature.icon className="h-7 w-7 text-cyan-200" />
            <h3 className="mt-5 text-lg font-bold">{feature.title}</h3>
            <p className="mt-3 text-sm leading-6 text-zinc-400">{feature.copy}</p>
          </Card>
        ))}
      </section>

      <section className="border-t border-white/10 bg-black/25">
        <div className="mx-auto grid max-w-7xl gap-6 px-6 py-14 md:grid-cols-3">
          {platformProof.map(({ icon: Icon, title, copy }) => (
            <div key={title} className="flex gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-white/8 text-lime-200">
                <Icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1 text-sm leading-6 text-zinc-400">{copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
