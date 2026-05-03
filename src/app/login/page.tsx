"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { LockKeyhole } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const schema = z.object({ email: z.email(), password: z.string().min(1) });
type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { register, handleSubmit, setValue, formState } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "premium@ironforge.dev", password: "password123" },
  });

  async function submit(values: FormValues) {
    const data = await api<{ token: string }>("/api/auth/login", { method: "POST", body: JSON.stringify(values) });
    localStorage.setItem("ironforge_token", data.token);
    router.push("/dashboard");
  }

  return (
    <main className="forge-bg grid min-h-screen place-items-center px-4 py-10">
      <Card className="gradient-border w-full max-w-md p-6">
        <div className="mb-6">
          <span className="grid h-12 w-12 place-items-center rounded-md bg-lime-300 text-black"><LockKeyhole /></span>
          <h1 className="mt-5 text-3xl font-black">Enter the forge</h1>
          <p className="mt-2 text-sm text-zinc-400">JWT is returned and also set as an httpOnly development cookie. The UI stores it in localStorage for simple local testing.</p>
        </div>
        <form onSubmit={handleSubmit(submit)} className="space-y-4">
          <Input placeholder="Email" type="email" {...register("email")} />
          <Input placeholder="Password" type="password" {...register("password")} />
          <Button className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Signing in..." : "Login"}</Button>
        </form>
        <div className="mt-5 grid gap-2 text-sm">
          {["premium@ironforge.dev", "coach@ironforge.dev", "admin@ironforge.dev"].map((email) => (
            <button key={email} className="rounded-md border border-white/10 px-3 py-2 text-left text-zinc-300 hover:bg-white/8" onClick={() => { setValue("email", email); setValue("password", "password123"); }}>
              {email} / password123
            </button>
          ))}
        </div>
        <p className="mt-5 text-center text-sm text-zinc-400">New here? <Link className="text-lime-200" href="/register">Create an account</Link></p>
      </Card>
    </main>
  );
}
