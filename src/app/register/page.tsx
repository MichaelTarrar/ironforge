"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Circle } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api } from "@/lib/client-api";
import { passwordRules, registerSchema } from "@/lib/validators";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type FormValues = z.input<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [passwordPreview, setPasswordPreview] = useState("");
  const [confirmPreview, setConfirmPreview] = useState("");
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: "", username: "", displayName: "", password: "", confirmPassword: "", requestedPlan: "free", billingDuration: "monthly", subscriptionMessage: "" },
  });
  const passwordRegister = register("password");
  const confirmPasswordRegister = register("confirmPassword");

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
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <Card className="w-full max-w-lg p-6">
        <div className="flex items-center justify-between"><Brand /><ThemeToggle /></div>
        <h1 className="mt-8 text-3xl font-bold tracking-tight">Create your account</h1>
        <p className="mt-2 text-sm text-soft">You will set up your athlete profile next.</p>
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4">
          <Field label="Email address" error={formState.errors.email?.message}><Input placeholder="you@example.com" type="email" autoComplete="email" {...register("email")} /></Field>
          <Field label="Username" error={formState.errors.username?.message}><Input placeholder="ironathlete" autoComplete="username" {...register("username")} /></Field>
          <Field label="Display name" error={formState.errors.displayName?.message}><Input placeholder="Alex Forge" autoComplete="name" {...register("displayName")} /></Field>
          <div className="rounded-md border border-line bg-muted p-3">
            <p className="mb-2 text-xs font-semibold text-primary">Choose a plan</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-foreground">Plan
                <select className="mt-2 h-10 w-full rounded-md border border-line bg-muted px-3 text-sm text-foreground" {...register("requestedPlan")}>
                  <option value="free">Free</option>
                  <option value="premium">Premium</option>
                  <option value="coach_pro">Coach Pro</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-foreground">Billing
                <select className="mt-2 h-10 w-full rounded-md border border-line bg-muted px-3 text-sm text-foreground" {...register("billingDuration")}>
                  <option value="monthly">Monthly</option>
                  <option value="3_months">3 months</option>
                  <option value="6_months">6 months</option>
                  <option value="yearly">Yearly</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-foreground sm:col-span-2">Note <span className="text-xs text-soft">Optional</span>
                <Input className="mt-2" placeholder="Anything we should know?" {...register("subscriptionMessage")} />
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
          <div className="rounded-md border border-line bg-muted p-3">
            <p className="mb-2 text-xs font-semibold text-soft">Password rules</p>
            <div className="grid gap-2 text-xs">
              {passwordRules.map((rule) => {
                const passed = rule.test(passwordPreview);
                const Icon = passed ? CheckCircle2 : Circle;
                return <span key={rule.key} className={passed ? "flex items-center gap-2 text-primary" : "flex items-center gap-2 text-soft"}><Icon className="h-4 w-4" />{rule.label}</span>;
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
          {serverError ? <p className="rounded-md border border-danger/25 bg-danger-soft p-3 text-sm text-danger">{serverError}</p> : null}
          <Button className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Creating..." : "Create account"}</Button>
        </form>
        <p className="mt-5 text-center text-sm text-soft">Have an account? <Link className="text-primary" href="/login">Login</Link></p>
      </Card>
    </main>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-medium text-foreground">
      {label}
      <span className="mt-2 block">{children}</span>
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : null}
    </label>
  );
}
