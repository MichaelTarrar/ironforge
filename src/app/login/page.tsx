"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, LockKeyhole } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api } from "@/lib/client-api";
import { roleHomePath, type AccessSession } from "@/lib/access-control";
import { loginSchema } from "@/lib/validators";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type FormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState("");
  const [backHref, setBackHref] = useState("/");
  const availableRoles = ["free_user", "premium_user", "coach", "content_creator", "moderator", "admin"];
  const { register, handleSubmit, formState } = useForm<FormValues>({
    resolver: zodResolver(loginSchema),
  });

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
    <main className="forge-bg grid min-h-screen place-items-center px-4 py-10">
      <Card className="gradient-border w-full max-w-md p-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="text-sm font-semibold text-lime-200">Back to Platform</Link>
          <Link href="/register" className="text-sm font-semibold text-zinc-300 hover:text-white">Create Account</Link>
        </div>
        <div className="mb-6 mt-4">
          <Link href={backHref} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-zinc-300 hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <span className="grid h-12 w-12 place-items-center rounded-md bg-lime-300 text-black"><LockKeyhole /></span>
          <h1 className="mt-5 text-3xl font-black">IronForge Login</h1>
          <p className="mt-2 text-sm text-zinc-400">Use your email address and password to enter IronForge.</p>
          <div className="mt-4 rounded-md border border-white/10 bg-white/5 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-300">Available Roles</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {availableRoles.map((role) => (
                <span key={role} className="rounded-full border border-lime-300/40 bg-lime-300/10 px-2 py-1 text-xs text-lime-100">
                  {role}
                </span>
              ))}
            </div>
          </div>
        </div>
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <Field label="Email address" error={formState.errors.email?.message}>
            <Input placeholder="you@example.com" type="email" autoComplete="email" {...register("email")} />
          </Field>
          <Field label="Password" error={formState.errors.password?.message}>
            <Input placeholder="Enter your password" type="password" autoComplete="current-password" {...register("password")} />
          </Field>
          <p className="text-xs leading-5 text-zinc-500">Passwords are case-sensitive. Use the password created during registration or by your administrator.</p>
          {serverError ? <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{serverError}</p> : null}
          <Button className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Signing in..." : "Login"}</Button>
        </form>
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
