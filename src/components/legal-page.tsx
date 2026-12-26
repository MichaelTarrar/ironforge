import type { ReactNode } from "react";
import { PublicFooter, PublicNav } from "@/components/public-nav";

export function LegalPage({ title, intro, sections }: { title: string; intro: string; sections: Array<{ heading: string; body: ReactNode }> }) {
  return (
    <>
      <PublicNav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6 sm:py-20">
        <h1 className="text-5xl leading-none sm:text-7xl">{title}</h1>
        <p className="mt-4 text-sm text-soft">Last updated December 26, 2026</p>
        <p className="mt-8 text-xl leading-8">{intro}</p>
        {sections.map((section) => (
          <section key={section.heading} className="mt-10 border-t border-line pt-8">
            <h2 className="text-2xl tracking-wide">{section.heading}</h2>
            <div className="mt-3 space-y-3 text-lg leading-8 text-soft">{section.body}</div>
          </section>
        ))}
      </main>
      <PublicFooter />
    </>
  );
}

export function ProjectLink() {
  return <a href="https://github.com/MichaelTarrar/ironforge/issues" className="font-semibold text-primary underline underline-offset-4 hover:text-primary-hover">project page on GitHub</a>;
}
