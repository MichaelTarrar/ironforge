import Link from "next/link";
import { ClipboardCheck, FileText, LockKeyhole, Target, Users, Utensils } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const workflow = [
  { icon: Users, title: "Assigned clients only", copy: "You see the clients assigned to you, and no one else." },
  { icon: LockKeyhole, title: "Client consent", copy: "Clients choose whether to share nutrition, workouts and body metrics." },
  { icon: Utensils, title: "Diet plan thresholds", copy: "Clients complete assigned plan days only after logged calories and protein hit the required threshold." },
  { icon: ClipboardCheck, title: "Workout adherence", copy: "Coaches can inspect sessions, sets, cardio details, mesocycle status, and PR outcomes." },
  { icon: FileText, title: "Private notes", copy: "Mark a note private and the client will not see it." },
  { icon: Target, title: "Plan dates", copy: "Set a start and end date for each client." },
];

export default function CoachingPage() {
  return (
    <main className="bg-background min-h-screen">
      <PublicNav />
      <section className="mx-auto max-w-6xl px-6 py-16">
        <h1 className="max-w-3xl text-4xl font-bold tracking-tight">Coach your clients from one place.</h1>
        <p className="mt-5 max-w-3xl text-lg leading-8 text-soft">Assign meals and workouts, review what clients log, and keep private notes. You only see what each client agrees to share.</p>
        <div className="mt-10 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {workflow.map((item) => (
            <Card key={item.title} className="p-5">
              <item.icon className="h-7 w-7 text-primary" />
              <h2 className="mt-5 text-lg font-bold">{item.title}</h2>
              <p className="mt-3 text-sm leading-6 text-soft">{item.copy}</p>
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
