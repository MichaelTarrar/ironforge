import { Barbell, type Plate } from "@/components/home/bar-loader";

const steps = [
  { title: "Log the set", copy: "Load, reps, and how many you had left." },
  { title: "Get the next weight", copy: "Up, down or the same, with the reason." },
  { title: "Beat the record", copy: "Your estimated max updates when you finish." },
];

const stack: Plate[] = [25, 25, 20, 15, 10, 5];

/** The scroll moment on the home page. All the motion lives in globals.css. */
export function Lift() {
  return (
    <section data-theme="dark" className="lift">
      <div className="lift-stage overflow-clip bg-background py-20 text-foreground">
        <ol className="lift-steps mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 md:grid-cols-3">
          {steps.map((step) => (
            <li key={step.title}>
              <h2 className="text-5xl leading-[0.95]">{step.title}</h2>
              <p className="mt-4 max-w-md px-4 text-xl font-medium">{step.copy}</p>
            </li>
          ))}
        </ol>
        <div className="lift-bar mt-12">
          <Barbell stack={stack} total={220} className="hidden h-auto w-full sm:block" viewBox="0 0 1200 340" />
          <Barbell stack={stack} total={220} className="h-auto w-full sm:hidden" viewBox="690 0 510 340" />
        </div>
      </div>
    </section>
  );
}
