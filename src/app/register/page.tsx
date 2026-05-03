"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { api } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const schema = z.object({
  email: z.email(),
  username: z.string().min(3),
  displayName: z.string().min(2),
  password: z.string().min(8),
});
type FormValues = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { register, handleSubmit, formState } = useForm<FormValues>({ resolver: zodResolver(schema) });
  async function submit(values: FormValues) {
    const data = await api<{ token: string }>("/api/auth/register", { method: "POST", body: JSON.stringify(values) });
    localStorage.setItem("ironforge_token", data.token);
    router.push("/dashboard");
  }
  return (
    <main className="forge-bg grid min-h-screen place-items-center px-4 py-10">
      <Card className="gradient-border w-full max-w-md p-6">
        <span className="grid h-12 w-12 place-items-center rounded-md bg-cyan-300 text-black"><UserPlus /></span>
        <h1 className="mt-5 text-3xl font-black">Create athlete profile</h1>
        <p className="mt-2 text-sm text-zinc-400">Registration creates your user, athlete profile, and default free_user role.</p>
        <form onSubmit={handleSubmit(submit)} className="mt-6 space-y-4">
          <Input placeholder="Email" type="email" {...register("email")} />
          <Input placeholder="Username" {...register("username")} />
          <Input placeholder="Display name" {...register("displayName")} />
          <Input placeholder="Password" type="password" {...register("password")} />
          <Button className="w-full" disabled={formState.isSubmitting}>{formState.isSubmitting ? "Creating..." : "Register"}</Button>
        </form>
        <p className="mt-5 text-center text-sm text-zinc-400">Have an account? <Link className="text-lime-200" href="/login">Login</Link></p>
      </Card>
    </main>
  );
}
