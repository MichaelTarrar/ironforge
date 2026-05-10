"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Circle, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api } from "@/lib/client-api";
import { roleHomePath, type AccessSession } from "@/lib/access-control";
import { passwordRules, registerSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type FormValues = z.input<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [passwordPreview, setPasswordPreview] = useState("");
  const [confirmPreview, setConfirmPreview] = useState("");
  const [backHref, setBackHref] = useState("/");
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", username: "", displayName: "", password: "", confirmPassword: "", requestedPlan: "free", billingDuration: "monthly", subscriptionMessage: "" },
  });
  const passwordRegister = register("password");
  const confirmPasswordRegister = register("confirmPassword");

  useEffect(() => {
    let active = true;
    api<{ user: AccessSession }>("/api/auth/me")
      .then((data) => {
        if (active) setBackHref(roleHomePath(data.user));
      })
      .catch(() => {
        if (active) setBackHref("/");
      });
    return () => {
      active = false;
    };
  }, []);

  async function submit(values: FormValues) {
    setServerError("");
    try {
      const data = await api<{ token: string }>("/api/auth/register", { method: "POST", body: JSON.stringify(values) });
      localStorage.setItem("ironforge_token", data.token);
      router.push("/onboarding/athletic-profile");
    } catch (error) {
      setServerError((error as Error).message || "Registration failed");
    }
  }

  return (
    <main className="forge-bg grid min-h-screen place-items-center px-4 py-10">
      <Card className="gradient-border w-full max-w-lg p-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="text-sm font-semibold text-lime-200">Back to Platform</Link>
          <Link href="/login" className="text-sm font-semibold text-zinc-300 hover:text-white">Login</Link>
        </div>
        <Link href={backHref} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-zinc-300 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back
        </Link>
        <span className="mt-4 grid h-12 w-12 place-items-center rounded-md bg-cyan-300 text-black"><UserPlus /></span>
        <h1 className="mt-5 text-3xl font-black">Create IronForge account</h1>
        <p className="mt-2 text-sm text-zinc-400">Registration creates your account. Your athletic profile is required before the dashboard unlocks.</p>
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4">
          <Field label="Email address" error={formState.errors.email?.message}><Input placeholder="you@example.com" type="email" autoComplete="email" {...register("email")} /></Field>
          <Field label="Username" error={formState.errors.username?.message}><Input placeholder="ironathlete" autoComplete="username" {...register("username")} /></Field>
          <Field label="Display name" error={formState.errors.displayName?.message}><Input placeholder="Alex Forge" autoComplete="name" {...register("displayName")} /></Field>
          <div className="rounded-md border border-cyan-300/20 bg-cyan-300/10 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-cyan-100">Subscription request (during signup)</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-zinc-200">Plan request
                <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/30 px-3 text-sm text-white" {...register("requestedPlan")}>
                  <option value="free">Free</option>
                  <option value="premium">Premium</option>
                  <option value="coach_pro">Coach Pro</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-zinc-200">Billing duration
                <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/30 px-3 text-sm text-white" {...register("billingDuration")}>
                  <option value="monthly">Monthly</option>
                  <option value="3_months">3 months</option>
                  <option value="6_months">6 months</option>
                  <option value="yearly">Yearly</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-zinc-200 sm:col-span-2">Request note <span className="text-xs text-zinc-500">Optional</span>
                <Input className="mt-2" placeholder="Anything admin should know about this upgrade request" {...register("subscriptionMessage")} />
              </label>
            </div>
          </div>
          <Field label="Password" error={formState.errors.password?.message}>
            <Input
              placeholder="Use a strong password"
              type="password"
              autoComplete="new-password"
              {...passwordRegister}
              onChange={(event) => {
                passwordRegister.onChange(event);
                setPasswordPreview(event.target.value);
              }}
            />
          </Field>
          <div className="rounded-md border border-white/10 bg-black/25 p-3">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-zinc-400">Password rules</p>
            <div className="grid gap-2 text-xs">
              {passwordRules.map((rule) => {
                const passed = rule.test(passwordPreview);
                const Icon = passed ? CheckCircle2 : Circle;
                return <span key={rule.key} className={passed ? "flex items-center gap-2 text-lime-200" : "flex items-center gap-2 text-zinc-400"}><Icon className="h-4 w-4" />{rule.label}</span>;
              })}
            </div>
          </div>
          <Field label="Confirm password" error={formState.errors.confirmPassword?.message || (confirmPreview && confirmPreview !== passwordPreview ? "Passwords do not match" : undefined)}>
            <Input
              placeholder="Re-enter your password"
              type="password"
              autoComplete="new-password"
              {...confirmPasswordRegister}
              onChange={(event) => {
                confirmPasswordRegister.onChange(event);
                setConfirmPreview(event.target.value);
              }}
            />
          </Field>
          {serverError ? <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{serverError}</p> : null}
          <Button className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Creating..." : "Join Now"}</Button>
        </form>
        <p className="mt-5 text-center text-sm text-zinc-400">Have an account? <Link className="text-lime-200" href="/login">Login</Link></p>
      </Card>
    </main>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium text-zinc-200">
      {label} <span className="text-xs text-lime-200">Required</span>
      <span className="mt-2 block">{children}</span>
      {error ? <span className="mt-1 block text-xs text-red-200">{error}</span> : null}
    </label>
  );
}
