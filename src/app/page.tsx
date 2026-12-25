import Link from "next/link";
import { ArrowRight, BarChart3, Dumbbell, Soup, Users } from "lucide-react";
import { PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const features = [
  { icon: Soup, title: "Log your meals", copy: "Search foods or add your own. Calories and macros add up as you go." },
  { icon: Dumbbell, title: "Track your training", copy: "Follow a program or log a one-off session, with sets, reps and effort." },
  { icon: BarChart3, title: "See your progress", copy: "Watch bodyweight, volume and personal records, and get the next step suggested." },
  { icon: Users, title: "Work with a coach", copy: "Share only what you choose. Your coach can assign meals and workouts." },
];

const today = [
  { label: "Calories", value: "2,704 of 3,000 kcal", progress: 90 },
  { label: "Protein", value: "188 of 205 g", progress: 92 },
  { label: "Workout", value: "3 of 5 exercises", progress: 60 },
];

export default function Home() {
  return (
    <main className="min-h-screen">
      <PublicNav />

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div>
          <h1 className="max-w-xl text-4xl font-bold leading-tight tracking-tight sm:text-6xl sm:leading-[1.05]">
            Your meals and training in one place.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-8 text-soft">
            Log what you eat and lift, see what is changing, and bring in a coach when you want one.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/register">
              <Button size="lg">Create free account <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <Link href="/subscriptions">
              <Button size="lg" variant="secondary">See plans</Button>
            </Link>
          </div>
        </div>

        <Card className="p-6">
          <h2 className="text-lg font-semibold">An example day</h2>
          <div className="mt-5 space-y-5">
            {today.map((item) => (
              <div key={item.label}>
                <div className="flex justify-between gap-4 text-sm">
                  <span className="font-medium">{item.label}</span>
                  <span className="text-soft">{item.value}</span>
                </div>
                <Progress value={item.progress} className="mt-2" />
              </div>
            ))}
          </div>
          <p className="mt-6 border-t border-line pt-4 text-sm leading-6 text-soft">
            Next bench session: add 2.5% to the bar. Your last sets had reps to spare.
          </p>
        </Card>
      </section>

      <section className="border-t border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-x-12 gap-y-10 px-6 py-16 sm:grid-cols-2">
          {features.map((feature) => (
            <div key={feature.title} className="flex gap-4">
              <feature.icon className="mt-0.5 h-6 w-6 shrink-0 text-primary" />
              <div>
                <h2 className="text-lg font-semibold">{feature.title}</h2>
                <p className="mt-1 leading-7 text-soft">{feature.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
