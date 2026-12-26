import Link from "next/link";
import { ArrowRight, CalendarDays, ClipboardCheck, FileText, LockKeyhole, Users, Utensils } from "lucide-react";
import { PublicFooter, PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";

const tools = [
  { icon: Utensils, title: "Set the diet", copy: "Give a client calorie and protein targets. A day only counts when the logged food reaches the share you set.", wide: true },
  { icon: ClipboardCheck, title: "Write the workout", copy: "Assign sets, reps and loads, or a cardio goal. The app checks the session against it." },
  { icon: Users, title: "See your clients", copy: "Only the clients assigned to you, with diet and training progress for each." },
  { icon: LockKeyhole, title: "Client consent", copy: "Meals, workouts and body metrics are shared separately, so you see what each client allows.", wide: true },
  { icon: FileText, title: "Keep notes", copy: "Mark a note private and the client will not see it.", wide: true },
  { icon: CalendarDays, title: "Plan dates", copy: "Every client has a start and an end date." },
];

export const metadata = { title: "Coaching" };

export default function CoachingPage() {
  return (
    <>
      <PublicNav />
      <main className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <h1 className="text-6xl leading-none sm:text-8xl">Coach the work you can <span className="text-primary">see</span></h1>
          <div>
            <p className="max-w-md text-lg leading-8 text-soft">Assign meals and workouts, read what clients log, and keep your notes in one place.</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/#demo"><Button size="lg">Open the coach demo <ArrowRight className="h-5 w-5" /></Button></Link>
              <Link href="/subscriptions"><Button size="lg" variant="secondary">See plans</Button></Link>
            </div>
          </div>
        </div>
        <div className="mt-16 grid gap-5 md:grid-cols-3">
          {tools.map((tool) => (
            <div key={tool.title} className={`reveal forge-panel overflow-hidden rounded-lg p-7 ${tool.wide ? "md:col-span-2" : ""}`}>
              <tool.icon aria-hidden className="absolute -bottom-8 -right-6 h-44 w-44 text-heat-orange opacity-10" strokeWidth={1.25} />
              <tool.icon className="h-8 w-8 text-primary" />
              <h2 className="mt-8 text-3xl tracking-wide">{tool.title}</h2>
              <p className="mt-3 max-w-md leading-7 text-soft">{tool.copy}</p>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </>
  );
}
