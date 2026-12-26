import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Check, Plus } from "lucide-react";
import { DemoLogins } from "@/components/demo-logins";
import { Gauge } from "@/components/gauge";
import { BarLoader } from "@/components/home/bar-loader";
import { Lift } from "@/components/home/lift";
import { NextSet } from "@/components/home/next-set";
import { PublicFooter, PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

const lifts = ["Squat", "Bench press", "Deadlift", "Overhead press", "Barbell row", "Pull-up", "Front squat", "Hip thrust", "Romanian deadlift", "Dip"];

// The six-week program that ships with the app: weekly volume and reps left in reserve.
const weeks = [
  { volume: 95, reserve: 3 },
  { volume: 100, reserve: 2 },
  { volume: 105, reserve: 1 },
  { volume: 110, reserve: 1 },
  { volume: 115, reserve: 1 },
  { volume: 65, reserve: 4 },
];

const sets = [
  { set: 1, load: "100 kg", reps: 8, reserve: 3 },
  { set: 2, load: "100 kg", reps: 8, reserve: 2 },
  { set: 3, load: "102.5 kg", reps: 6, reserve: 1 },
];

const macros = [
  { label: "Calories", value: "2,704 of 3,000 kcal", percent: 90 },
  { label: "Protein", value: "188 of 205 g", percent: 92 },
  { label: "Carbs", value: "301 of 340 g", percent: 89 },
  { label: "Fat", value: "78 of 90 g", percent: 87 },
];

const questions = [
  { question: "What does the free plan include?", answer: "Meal logging, basic workout logging, your own foods and your athlete profile. There is no time limit." },
  { question: "How do I pay for a bigger plan?", answer: "You send a request and an admin approves it. The site does not take card details." },
  { question: "What can my coach see?", answer: "Only what has been shared with them. Access to nutrition, workouts and body measurements is set separately, and coaches need your consent on record." },
  { question: "How does it choose my next weight?", answer: "It compares the reps you had left with the target. More than one rep off, and the load moves 2.5% up or down. Otherwise it stays." },
];

export default function Home() {
  return (
    <>
      <PublicNav />
      <main className="overflow-x-clip">
        <section className="pb-14 pt-8 sm:pt-10">
          <div className="px-4 sm:px-6">
            <h1 className="headline-in text-center text-[21.5vw] leading-[0.92] sm:whitespace-nowrap sm:text-[11.4vw] sm:leading-none">Put more <span className="block sm:inline">on <span className="text-primary">the bar</span></span></h1>
          </div>
          <div className="mx-auto mt-6 flex max-w-7xl flex-wrap items-center justify-between gap-x-10 gap-y-6 px-4 sm:px-6">
            <p className="max-w-lg text-lg leading-7 text-soft">IronForge logs every set and every meal, works out your next weight, and shows your coach the work you did.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/register"><Button size="lg">Start free <ArrowRight className="h-5 w-5" /></Button></Link>
              <Link href="#demo"><Button size="lg" variant="secondary">Try a demo account</Button></Link>
            </div>
          </div>
          <div className="mt-6"><BarLoader /></div>
        </section>

        <div aria-hidden className="border-y border-line bg-surface py-3">
          <div className="marquee flex w-max">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex">
                {lifts.map((lift) => <span key={lift} className="flex items-center whitespace-nowrap font-display text-2xl uppercase tracking-wide sm:text-3xl"><span className="mx-6">{lift}</span><span className="h-2.5 w-2.5 rotate-45 bg-heat-orange" /></span>)}
              </div>
            ))}
          </div>
        </div>

        <Lift />

        <section id="training" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6 lg:py-32">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:items-center">
            <div className="reveal">
              <h2 className="text-5xl leading-none sm:text-7xl">Your last set picks the next one</h2>
              <p className="mt-6 max-w-lg text-lg leading-8 text-soft">Log how many reps you had left. IronForge compares that with your target and adjusts the load. Move the slider to see the rule at work.</p>
            </div>
            <div className="reveal"><NextSet /></div>
          </div>

          <div className="mt-20 grid gap-5 lg:grid-cols-12">
            <Panel className="lg:col-span-7" title="Six weeks, getting hotter" copy="Volume climbs for five weeks while you leave fewer reps in the tank. Week six backs off so you recover.">
              <div className="mt-8 grid grid-cols-6 items-end gap-2 sm:gap-3">
                {weeks.map((week, index) => (
                  <div key={index}>
                    <p className="stat-number mb-2 text-center text-lg sm:text-2xl">{week.volume}%</p>
                    <div className="flex h-48 items-end rounded-[4px] bg-muted">
                      <div className="w-full rounded-[4px]" style={{ height: `${((week.volume - 40) / 75) * 100}%`, background: 'var(--heat-orange)', opacity: week.volume < 70 ? 0.45 : 1 }} />
                    </div>
                    <p className="mt-3 text-center text-sm font-semibold">Week {index + 1}</p>
                    <p className="text-center text-xs leading-5 text-soft">{week.reserve} left</p>
                  </div>
                ))}
              </div>
            </Panel>
            <Panel className="lg:col-span-5" title="Log it between sets" copy="Load, reps and reps in reserve. Records update when you finish.">
              <table className="mt-8 w-full text-left">
                <caption className="mb-3 text-left font-semibold">Example: bench press</caption>
                <thead><tr className="border-b-2 border-primary/40 text-sm text-soft"><th className="py-2 font-medium">Set</th><th className="font-medium">Load</th><th className="font-medium">Reps</th><th className="font-medium">Left</th><th><span className="sr-only">Done</span></th></tr></thead>
                <tbody>
                  {sets.map((row) => (
                    <tr key={row.set} className="border-b border-line text-lg"><td className="py-3.5 text-soft">{row.set}</td><td className="font-bold">{row.load}</td><td>{row.reps}</td><td>{row.reserve}</td><td><span className="ml-auto grid h-7 w-7 place-items-center rounded-[4px] bg-primary-soft text-primary"><Check className="h-4 w-4" strokeWidth={3} /></span></td></tr>
                  ))}
                </tbody>
              </table>
            </Panel>
          </div>
        </section>

        <section id="nutrition" className="scroll-mt-16 bg-heat-yellow text-on-heat">
          <div className="mx-auto grid max-w-7xl gap-14 px-4 py-24 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-32">
            <div className="reveal order-2 lg:order-1">
              <div data-theme="dark" className="grid gap-8 rounded-lg bg-background p-6 text-foreground sm:grid-cols-[auto_1fr] sm:items-center sm:p-8">
                <Gauge percent={90} value="2,704" unit="kcal" />
                <div className="space-y-5">
                  {macros.map((macro) => (
                    <div key={macro.label}>
                      <div className="mb-2 flex justify-between gap-3 text-sm"><span className="font-semibold">{macro.label}</span><span className="text-soft">{macro.value}</span></div>
                      <Progress value={macro.percent} />
                    </div>
                  ))}
                </div>
              </div>
              <p className="mt-3 text-sm font-semibold">An example day.</p>
            </div>
            <div className="reveal order-1 lg:order-2">
              <h2 className="text-[22vw] leading-[0.9] lg:text-[10.5rem]">Food is fuel</h2>
              <p className="mt-6 max-w-lg text-lg font-medium leading-8">Search the food list or add your own, enter the grams, and the macros are worked out for you. If your coach sets a diet, a day counts once you reach its calories and protein.</p>
              <Link href="/register" className="mt-8 inline-flex items-center gap-2 border-b-2 border-on-heat text-lg font-bold transition hover:gap-3">Start logging meals <ArrowRight className="h-5 w-5" /></Link>
            </div>
          </div>
        </section>

        <section id="demo" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-24 sm:px-6 lg:py-32">
          <div className="grid gap-12 lg:grid-cols-[1fr_1.3fr]">
            <div className="reveal lg:sticky lg:top-28 lg:self-start">
              <h2 className="text-5xl leading-none sm:text-7xl">Walk in without signing up</h2>
              <p className="mt-6 max-w-md text-lg leading-8 text-soft">Pick a demo account and you are in. Each one shows a different side of the app.</p>
            </div>
            <div className="reveal"><DemoLogins /></div>
          </div>
        </section>

        <section className="border-t border-line">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_1.3fr]">
            <h2 className="text-5xl leading-none sm:text-7xl">Before you sign up</h2>
            <div className="divide-y divide-line border-y border-line">
              {questions.map((item) => (
                <details key={item.question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-xl font-bold transition hover:text-primary focus-visible:outline-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">{item.question}<Plus className="h-5 w-5 shrink-0 text-primary transition group-open:rotate-45" /></summary>
                  <p className="max-w-2xl pb-6 text-lg leading-8 text-soft">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-heat-orange text-on-heat">
          <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-10 px-4 py-20 sm:px-6 lg:py-28">
            <h2 className="text-[19vw] leading-[0.92] lg:text-[11rem]">The bar is<br />waiting</h2>
            <div>
              <p className="max-w-sm text-lg font-semibold leading-7">The free plan covers meals, basic workouts and your athlete profile.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/register" className="inline-flex h-13 items-center gap-2 rounded-[4px] bg-[#120a06] px-7 font-bold text-[#fbf3ea] transition hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#120a06]">Create your account <ArrowRight className="h-5 w-5" /></Link>
                <Link href="/subscriptions" className="inline-flex h-13 items-center rounded-[4px] border-2 border-[#120a06] px-7 font-bold transition hover:bg-[#120a06] hover:text-[#fbf3ea] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#120a06]">Compare plans</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </>
  );
}

function Panel({ title, copy, className, children }: { title: string; copy: string; className?: string; children: ReactNode }) {
  return (
    <div className={`reveal forge-panel rounded-lg p-6 sm:p-8 ${className ?? ""}`}>
      <h3 className="text-3xl leading-tight tracking-wide">{title}</h3>
      <p className="mt-2 max-w-lg leading-7 text-soft">{copy}</p>
      {children}
    </div>
  );
}
