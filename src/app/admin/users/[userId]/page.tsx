"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/client-api";

export default function AdminUserDetailPage() {
  const params = useParams<{ userId: string }>();
  const detail = useQuery({ queryKey: ["admin-user", params.userId], queryFn: () => api<any>(`/api/admin/users/${params.userId}`) });
  const user = detail.data?.user;
  return (
    <AppShell>
      <Link href="/admin/users" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Users</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><Badge>Admin user</Badge><h1 className="mt-3 text-4xl font-black">{user?.displayName ?? "User"}</h1><p className="mt-2 text-sm text-zinc-400">{user?.email}</p></div>
        {user ? <Link href={`/admin/users/${user.userId}/edit`}><Button variant="secondary"><Pencil className="h-4 w-4" /> Edit / Assign Role</Button></Link> : null}
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Account</CardTitle></CardHeader>
        <CardContent className="grid gap-3 text-sm text-zinc-300 md:grid-cols-3">
          <ReadOnly label="Username" value={user?.username ? `@${user.username}` : ""} />
          <ReadOnly label="Subscription" value={user?.subscriptions?.[0]?.plan?.name ?? user?.subscriptionStatus ?? ""} />
          <ReadOnly label="Roles" value={user?.userRoles?.map((entry: any) => entry.role.roleName).join(", ") ?? ""} />
          <ReadOnly label="Active" value={user?.isActive ? "yes" : "no"} />
          <ReadOnly label="Onboarded" value={user?.onboardingCompleted ? "yes" : "no"} />
          <ReadOnly label="Created" value={user?.createdAt ? new Date(user.createdAt).toLocaleString() : ""} />
        </CardContent>
      </Card>
    </AppShell>
  );
}

function ReadOnly({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs uppercase text-zinc-500">{label}</p><p className="mt-1 font-semibold text-white">{value || "Not set"}</p></div>;
}
