"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { DemoLogins } from "@/components/demo-logins";
import { PublicNav } from "@/components/public-nav";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { demoPassword } from "@/lib/demo-accounts";
import { useSignIn } from "@/lib/session";
import { loginSchema } from "@/lib/validators";

type FormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const signIn = useSignIn();
  const [serverError, setServerError] = useState("");
  const { register, handleSubmit, setValue, formState } = useForm<FormValues>({ resolver: zodResolver(loginSchema) });

  async function submit(values: FormValues) {
    setServerError("");
    await signIn(values).catch((error: Error) => setServerError(error.message));
  }

  return (
    <>
      <PublicNav />
      <main className="mx-auto grid w-full max-w-7xl gap-12 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:items-start lg:gap-20 lg:py-16">
        <section>
          <h1 className="text-6xl leading-none sm:text-8xl">Back <span className="text-primary">under it</span></h1>
          <form onSubmit={handleSubmit(submit)} className="forge-panel mt-8 space-y-5 rounded-lg p-6 sm:p-8">
            <Field label="Email address" error={formState.errors.email?.message}>
              <Input placeholder="you@example.com" type="email" autoComplete="email" {...register("email")} />
            </Field>
            <Field label="Password" error={formState.errors.password?.message}>
              <Input placeholder="Enter your password" type="password" autoComplete="current-password" {...register("password")} />
            </Field>
            {serverError ? <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-sm text-danger">{serverError}</p> : null}
            <Button size="lg" className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Logging in..." : "Log in"}</Button>
            <p className="text-center text-soft">New here? <Link className="font-semibold text-primary" href="/register">Create an account</Link></p>
          </form>
        </section>
        <section>
          <h2 className="text-3xl tracking-wide">Demo accounts</h2>
          <p className="mb-5 mt-2 text-soft">Click one to log straight in. They all use the password <code className="rounded bg-muted px-1.5 py-0.5 font-semibold text-foreground">{demoPassword}</code></p>
          <DemoLogins onPick={(email, password) => { setValue("email", email); setValue("password", password); }} />
        </section>
      </main>
    </>
  );
}
