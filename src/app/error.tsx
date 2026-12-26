"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-20 sm:px-6">
      <h1 className="text-6xl leading-none sm:text-9xl">Something slipped</h1>
      <p className="mt-6 max-w-lg text-lg leading-8 text-soft">This page hit an error. Anything you already saved is safe.</p>
      <Button size="lg" className="mt-8" onClick={() => unstable_retry()}>Try again</Button>
    </main>
  );
}
