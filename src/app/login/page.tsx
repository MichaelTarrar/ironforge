"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api } from "@/lib/client-api";
import { roleHomePath, type AccessSession } from "@/lib/access-control";
import { loginSchema } from "@/lib/validators";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type FormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(loginSchema),
  });

  async function submit(values: FormValues) {
    setServerError("");
    try {
      const data = await api<{ token: string; user: AccessSession; roles: string[] }>("/api/auth/login", { method: "POST", body: JSON.stringify(values) });
      localStorage.setItem("ironforge_token", data.token);
      const user = { ...data.user, roles: data.roles };
      const destination = roleHomePath(user);
      router.push(!user.onboardingCompleted && destination === "/dashboard" ? "/onboarding/athletic-profile" : destination);
    } catch (error) {
      setServerError((error as Error).message || "Invalid email or password");
    }
  }

  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <Card className="w-full max-w-md p-8">
        <div className="flex items-center justify-between"><Brand /><ThemeToggle /></div>
        <h1 className="mt-8 text-3xl font-bold tracking-tight">Log in</h1>
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4">
          <Field label="Email address" error={formState.errors.email?.message}>
            <Input placeholder="you@example.com" type="email" autoComplete="email" {...register("email")} />
          </Field>
          <Field label="Password" error={formState.errors.password?.message}>
            <Input placeholder="Enter your password" type="password" autoComplete="current-password" {...register("password")} />
          </Field>
          {serverError ? <p className="rounded-md border border-danger/25 bg-danger-soft p-3 text-sm text-danger">{serverError}</p> : null}
          <Button className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Signing in..." : "Log in"}</Button>
        </form>
        <p className="mt-5 text-center text-sm text-soft">New here? <Link className="text-primary" href="/register">Create an account</Link></p>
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
