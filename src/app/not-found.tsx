import Link from "next/link";
import { PublicFooter, PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <>
      <PublicNav />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-20 sm:px-6">
        <h1 className="text-[24vw] leading-[0.9] lg:text-[15rem]">Missed <span className="text-primary">lift</span></h1>
        <p className="mt-6 max-w-lg text-lg leading-8 text-soft">This page does not exist. The link may be old or mistyped.</p>
        <Link href="/" className="mt-8 inline-block"><Button size="lg">Go to the home page</Button></Link>
      </main>
      <PublicFooter />
    </>
  );
}
