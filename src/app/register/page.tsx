"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Circle } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api } from "@/lib/client-api";
import { passwordRules, registerSchema } from "@/lib/validators";
import { PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type FormValues = z.input<typeof registerSchema>;

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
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
      await api("/api/auth/register", { method: "POST", body: JSON.stringify(values) });
      queryClient.clear();
      router.push("/onboarding/athletic-profile");
    } catch (error) {
      setServerError((error as Error).message || "Registration failed");
    }
  }

  return (
    <>
    <PublicNav />
    <main className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:py-16">
      <div className="lg:sticky lg:top-28 lg:self-start">
        <h1 className="text-6xl leading-none sm:text-8xl">Claim your <span className="text-primary">rack</span></h1>
        <p className="mt-6 max-w-md text-lg leading-8 text-soft">Make an account, then set up your athlete profile. The free plan covers meals and basic workouts.</p>
      </div>
      <Card className="p-6 sm:p-8">
        <form onSubmit={handleSubmit(submit)} className="space-y-5">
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
          <p className="text-sm leading-6 text-soft">By signing up you agree to the <Link href="/terms" className="font-semibold text-primary">terms</Link> and <Link href="/privacy" className="font-semibold text-primary">privacy page</Link>.</p>
          <Button size="lg" className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Creating..." : "Create account"}</Button>
        </form>
        <p className="mt-5 text-center text-soft">Have an account? <Link className="text-primary" href="/login">Log in</Link></p>
      </Card>
    </main>
    </>
  );
}
