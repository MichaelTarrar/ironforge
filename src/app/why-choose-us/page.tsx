import Link from "next/link";
import { BarChart3, BrainCircuit, Dumbbell, ShieldCheck, Soup, Users } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const reasons = [
  { icon: Soup, title: "Macro accuracy", copy: "Food logs store quantity and frozen calories, protein, carbs, and fat so historical totals do not drift." },
  { icon: Dumbbell, title: "Every workout type", copy: "Standalone strength, hypertrophy, cardio, mobility, recovery, sport, and mesocycle sessions can coexist." },
  { icon: BrainCircuit, title: "Adaptive engine", copy: "RIR, RPE, completed volume, and PR outcomes feed progression recommendations." },
  { icon: Users, title: "Coach visibility rules", copy: "Coaches only see assigned clients with active relationships, consent, and the right access flags." },
  { icon: ShieldCheck, title: "Real RBAC", copy: "Free, Premium, Coach Plan, and Admin Only flows are gated by roles and permissions." },
  { icon: BarChart3, title: "Operational dashboards", copy: "Admins manage the platform; coaches manage clients; athletes manage training and nutrition." },
];

export default function WhyChooseUsPage() {
  return (
    <main className="forge-bg min-h-screen">
      <PublicNav />
      <section className="mx-auto max-w-7xl px-6 py-16">
        <Badge>Why choose IronForge</Badge>
        <h1 className="mt-5 max-w-3xl text-5xl font-black tracking-tight">A fitness platform with product logic under the polish.</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-zinc-300">IronForge is built around the workflows serious users notice: clear labels, ownership checks, completion thresholds, mesocycle history, and role-specific dashboards.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {reasons.map((reason) => (
            <Card key={reason.title} className="p-5">
              <reason.icon className="h-7 w-7 text-lime-200" />
              <h2 className="mt-5 text-lg font-bold">{reason.title}</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400">{reason.copy}</p>
            </Card>
          ))}
        </div>
        <Link href="/register">
          <Button className="mt-10">Join Now</Button>
        </Link>
      </section>
    </main>
  );
}
