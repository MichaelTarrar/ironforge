import { Database, Dumbbell, ShieldCheck } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <main className="forge-bg min-h-screen">
      <PublicNav />
      <section className="mx-auto max-w-7xl px-6 py-16">
        <Badge>About IronForge</Badge>
        <h1 className="mt-5 max-w-3xl text-5xl font-black tracking-tight">A full-stack training platform, not a detached marketing shell.</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-zinc-300">IronForge runs as a single Next.js application with API route handlers, Prisma, PostgreSQL, JWT auth, role permissions, seeded demo data, and real product workflows for athletes, coaches, and admins.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            [Dumbbell, "Athlete first", "The core app centers on profile onboarding, body metrics, nutrition, training, and analytics."],
            [ShieldCheck, "Role specific", "Coach and admin dashboards are intentionally separated from normal athlete dashboards."],
            [Database, "Data backed", "Foods, workouts, mesocycles, plans, notes, and completions are stored through Prisma models."],
          ].map(([Icon, title, copy]) => (
            <Card key={String(title)} className="p-5">
              <Icon className="h-7 w-7 text-lime-200" />
              <h2 className="mt-5 text-lg font-bold">{String(title)}</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400">{String(copy)}</p>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
