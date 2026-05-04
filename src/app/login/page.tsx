"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api } from "@/lib/client-api";
import { loginSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type FormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, setValue, formState } = useForm<FormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "premium@ironforge.dev", password: "Password123!" },
  });

  async function submit(values: FormValues) {
    setServerError("");
    try {
      const data = await api<{ token: string; user: { onboardingCompleted: boolean } }>("/api/auth/login", { method: "POST", body: JSON.stringify(values) });
      localStorage.setItem("ironforge_token", data.token);
      const next = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("next");
      router.push(data.user.onboardingCompleted ? next || "/dashboard" : "/onboarding/athletic-profile");
    } catch (error) {
      setServerError((error as Error).message || "Invalid email or password");
    }
  }

  return (
    <main className="forge-bg grid min-h-screen place-items-center px-4 py-10">
      <Card className="gradient-border w-full max-w-md p-6">
        <Link href="/" className="text-sm font-semibold text-lime-200">Home</Link>
        <div className="mb-6 mt-4">
          <span className="grid h-12 w-12 place-items-center rounded-md bg-lime-300 text-black"><LockKeyhole /></span>
          <h1 className="mt-5 text-3xl font-black">Login</h1>
          <p className="mt-2 text-sm text-zinc-400">Use your email address and password to enter IronForge.</p>
        </div>
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <Field label="Email address" error={formState.errors.email?.message}>
            <Input placeholder="you@example.com" type="email" autoComplete="email" {...register("email")} />
          </Field>
          <Field label="Password" error={formState.errors.password?.message}>
            <Input placeholder="Enter your password" type="password" autoComplete="current-password" {...register("password")} />
          </Field>
          {serverError ? <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{serverError}</p> : null}
          <Button className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Signing in..." : "Login"}</Button>
        </form>
        <div className="mt-5 grid gap-2 text-sm">
          {["premium@ironforge.dev", "coach@ironforge.dev", "admin@ironforge.dev"].map((email) => (
            <button key={email} className="rounded-md border border-white/10 px-3 py-2 text-left text-zinc-300 hover:bg-white/8" onClick={() => { setValue("email", email); setValue("password", "Password123!"); }}>
              {email} / Password123!
            </button>
          ))}
        </div>
        <p className="mt-5 text-center text-sm text-zinc-400">New here? <Link className="text-lime-200" href="/register">Create an account</Link></p>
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
