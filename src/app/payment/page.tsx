"use client";

import Link from "next/link";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PaymentPage() {
  return (
    <AppShell>
      <Link href="/subscriptions" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200">
        <ArrowLeft className="h-4 w-4" /> Back to Subscriptions
      </Link>
      <Badge className="mt-5">Subscription access</Badge>
      <h1 className="mt-3 text-4xl font-black">Payment requests are not available</h1>
      <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">
        IronForge no longer accepts self-submitted plan requests from this page. Create an account, log in, or have an administrator assign the correct plan.
      </p>
      <Card className="mt-6 max-w-2xl">
        <CardHeader>
          <CardTitle>Stable access paths</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="flex items-start gap-2 text-sm leading-6 text-zinc-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 text-lime-200" />
            Subscription changes are handled through authenticated account management and admin plan assignment.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/subscriptions"><Button variant="secondary">View Plans</Button></Link>
            <Link href="/register"><Button>Create Account</Button></Link>
            <Link href="/login"><Button variant="secondary">Log In</Button></Link>
          </div>
        </CardContent>
      </Card>
    </AppShell>
  );
}
