import Link from "next/link";
import { ClipboardCheck, FileText, LockKeyhole, Target, Users, Utensils } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const workflow = [
  { icon: Users, title: "Assigned clients only", copy: "Client lists come from coach-client relationships, not a loose dump of free users." },
  { icon: LockKeyhole, title: "Consent flags", copy: "Nutrition, workouts, and metrics are independently controlled by relationship access." },
  { icon: Utensils, title: "Diet plan thresholds", copy: "Clients complete assigned plan days only after logged calories and protein hit the required threshold." },
  { icon: ClipboardCheck, title: "Workout adherence", copy: "Coaches can inspect sessions, sets, cardio details, mesocycle status, and PR outcomes." },
  { icon: FileText, title: "Private notes", copy: "Coach notes stay coach-facing when marked private." },
  { icon: Target, title: "Contract windows", copy: "Relationships can carry plan duration and contract start/end dates for active client management." },
];

export default function CoachingPage() {
  return (
    <main className="forge-bg min-h-screen">
      <PublicNav />
      <section className="mx-auto max-w-7xl px-6 py-16">
        <Badge>Coach Plan</Badge>
        <h1 className="mt-5 max-w-3xl text-5xl font-black tracking-tight">Client management for coaches who need proof, not checkboxes.</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-zinc-300">Assign nutrition targets, review logged foods, track workout adherence, write private notes, and see client compliance without invading accounts that have not granted access.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {workflow.map((item) => (
            <Card key={item.title} className="p-5">
              <item.icon className="h-7 w-7 text-cyan-200" />
              <h2 className="mt-5 text-lg font-bold">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-zinc-400">{item.copy}</p>
            </Card>
          ))}
        </div>
        <Link href="/subscriptions">
          <Button className="mt-10">View coach plans</Button>
        </Link>
      </section>
    </main>
  );
}
