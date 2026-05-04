"use client";

import * as React from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ArrowLeft, Save } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client-api";

export default function AdminUserEditPage() {
  const params = useParams<{ userId: string }>();
  const router = useRouter();
  const detail = useQuery({ queryKey: ["admin-user", params.userId], queryFn: () => api<any>(`/api/admin/users/${params.userId}`) });
  const admin = useQuery({ queryKey: ["admin-users-meta"], queryFn: () => api<any>("/api/admin/users?pageSize=1") });
  const [form, setForm] = React.useState<any>(null);
  React.useEffect(() => {
    const user = detail.data?.user;
    if (user && !form) setForm({ email: user.email, username: user.username, displayName: user.displayName, password: "", subscriptionPlanKey: user.subscriptions?.[0]?.plan?.planKey ?? "free", roleNames: user.userRoles.map((entry: any) => entry.role.roleName), isActive: user.isActive, onboardingCompleted: user.onboardingCompleted });
  }, [detail.data?.user, form]);
  const save = useMutation({
    mutationFn: () => api(`/api/admin/users/${params.userId}`, { method: "PATCH", body: JSON.stringify({ ...form, password: form.password || undefined }) }),
    onSuccess: () => router.push(`/admin/users/${params.userId}`),
  });
  if (!form) return <AppShell><p className="text-zinc-400">Loading user...</p></AppShell>;
  const roles = admin.data?.roles ?? [];
  const plans = admin.data?.plans ?? [];
  return (
    <AppShell>
      <Link href={`/admin/users/${params.userId}`} className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to User</Link>
      <Badge className="mt-5">Edit user</Badge>
      <h1 className="mt-3 text-4xl font-black">Edit / Assign Role</h1>
      <Card className="mt-6">
        <CardHeader><CardTitle>User fields</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <Input placeholder="Display name" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} />
          <Input placeholder="Username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
          <Input placeholder="Email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <Input placeholder="New password optional" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          <label className="block text-sm font-medium text-zinc-300">Subscription plan<select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={form.subscriptionPlanKey} onChange={(event) => setForm({ ...form, subscriptionPlanKey: event.target.value })}>{plans.map((plan: any) => <option key={plan.planKey} value={plan.planKey}>{plan.name}</option>)}</select></label>
          <div className="space-y-2"><p className="text-sm font-medium text-zinc-300">Roles</p>{roles.map((role: any) => <label key={role.roleId} className="mr-3 inline-flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.roleNames.includes(role.roleName)} onChange={() => setForm((current: any) => ({ ...current, roleNames: current.roleNames.includes(role.roleName) ? current.roleNames.filter((item: string) => item !== role.roleName) : [...current.roleNames, role.roleName] }))} />{role.roleName}</label>)}</div>
          <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />Active</label>
          <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.onboardingCompleted} onChange={(event) => setForm({ ...form, onboardingCompleted: event.target.checked })} />Onboarded</label>
          {save.error ? <p className="text-sm text-red-200 md:col-span-2">{(save.error as Error).message}</p> : null}
          <Button className="md:col-span-2" disabled={save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Save user</Button>
        </CardContent>
      </Card>
    </AppShell>
  );
}
