"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Save, Trash2, UserCog } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

type Role = { roleId: number; roleName: string };
type Plan = {
  planId: number;
  planKey: string;
  name: string;
  monthlyPriceCents: number;
  tierRank: number;
  allowedRoleNames: string[];
};
type AdminUser = {
  userId: string;
  email: string;
  username: string;
  displayName: string;
  subscriptionStatus: string;
  subscriptionExpiresAt?: string | null;
  onboardingCompleted: boolean;
  isActive: boolean;
  userRoles: Array<{ role: Role }>;
  subscriptions: Array<{ plan: Plan; status: string }>;
};
type AdminResponse = { users: AdminUser[]; roles: Role[]; plans: Plan[] };

const blankForm = {
  userId: "",
  email: "",
  username: "",
  displayName: "",
  password: "",
  subscriptionPlanKey: "free",
  roleNames: ["free_user"],
  isActive: true,
  onboardingCompleted: true,
};

export default function AdminPage() {
  const queryClient = useQueryClient();
  const admin = useQuery({ queryKey: ["admin-users"], queryFn: () => api<AdminResponse>("/api/admin/users") });
  const [mode, setMode] = React.useState<"create" | "edit">("create");
  const [form, setForm] = React.useState(blankForm);
  const plans = admin.data?.plans ?? [];
  const selectedPlan = plans.find((plan) => plan.planKey === form.subscriptionPlanKey);
  const allowedRoles = selectedPlan?.allowedRoleNames ?? ["free_user"];

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin-users"] });
  const createUser = useMutation({
    mutationFn: () => api("/api/admin/users", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      setForm(blankForm);
      setMode("create");
      refresh();
    },
  });
  const updateUser = useMutation({
    mutationFn: () => {
      const { userId, ...payload } = form;
      return api(`/api/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ ...payload, password: payload.password || undefined }),
      });
    },
    onSuccess: refresh,
  });
  const deleteUser = useMutation({
    mutationFn: (userId: string) => api(`/api/admin/users/${userId}`, { method: "DELETE" }),
    onSuccess: () => {
      setForm(blankForm);
      setMode("create");
      refresh();
    },
  });

  function setPlan(planKey: string) {
    const plan = plans.find((item) => item.planKey === planKey);
    setForm((current) => ({
      ...current,
      subscriptionPlanKey: planKey,
      roleNames: plan?.allowedRoleNames.slice(-1) ?? ["free_user"],
    }));
  }

  function toggleRole(roleName: string) {
    setForm((current) => {
      const roleNames = current.roleNames.includes(roleName)
        ? current.roleNames.filter((item) => item !== roleName)
        : [...current.roleNames, roleName];
      return { ...current, roleNames: roleNames.length ? roleNames : [roleName] };
    });
  }

  function editUser(user: AdminUser) {
    const currentPlan = user.subscriptions[0]?.plan.planKey ?? user.subscriptionStatus ?? "free";
    setMode("edit");
    setForm({
      userId: user.userId,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      password: "",
      subscriptionPlanKey: currentPlan,
      roleNames: user.userRoles.map((entry) => entry.role.roleName),
      isActive: user.isActive,
      onboardingCompleted: user.onboardingCompleted,
    });
  }

  function submit() {
    if (mode === "create") createUser.mutate();
    else updateUser.mutate();
  }

  return (
    <AppShell>
      <Badge>RBAC + subscription administration</Badge>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black">Admin</h1>
          <p className="mt-2 text-sm text-zinc-400">
            Create users, assign subscription plans, enforce allowed roles, and deactivate or delete accounts.
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => {
            setMode("create");
            setForm(blankForm);
          }}
        >
          <Plus className="h-4 w-4" /> New user
        </Button>
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[0.95fr_1.35fr]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCog className="h-5 w-5 text-lime-200" />
              {mode === "create" ? "Create user" : "Edit user"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(createUser.error || updateUser.error || deleteUser.error) ? (
              <p className="rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">
                {((createUser.error || updateUser.error || deleteUser.error) as Error).message}
              </p>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <Input placeholder="Display name" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} />
              <Input placeholder="Username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
              <Input placeholder="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              <Input
                placeholder={mode === "create" ? "Password" : "New password optional"}
                type="password"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
              />
            </div>

            <label className="block text-sm font-medium text-zinc-300">
              Subscription plan
              <select
                className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm"
                value={form.subscriptionPlanKey}
                onChange={(event) => setPlan(event.target.value)}
              >
                {plans.map((plan) => (
                  <option key={plan.planKey} value={plan.planKey}>
                    {plan.name} · ${(plan.monthlyPriceCents / 100).toFixed(0)}/mo
                  </option>
                ))}
              </select>
            </label>

            <div>
              <p className="mb-2 text-sm font-medium text-zinc-300">Allowed roles for this plan</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {allowedRoles.map((roleName) => (
                  <label key={roleName} className="flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm">
                    <input type="checkbox" checked={form.roleNames.includes(roleName)} onChange={() => toggleRole(roleName)} />
                    {roleName}
                  </label>
                ))}
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                Backend enforces this too, so a plan cannot receive roles outside its allowed hierarchy.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
                Active
              </label>
              <label className="flex items-center gap-2 text-sm text-zinc-300">
                <input
                  type="checkbox"
                  checked={form.onboardingCompleted}
                  onChange={(event) => setForm({ ...form, onboardingCompleted: event.target.checked })}
                />
                Onboarded
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button onClick={submit} disabled={createUser.isPending || updateUser.isPending}>
                <Save className="h-4 w-4" />
                {mode === "create" ? "Create user" : "Save changes"}
              </Button>
              {mode === "edit" ? (
                <Button
                  variant="danger"
                  disabled={deleteUser.isPending}
                  onClick={() => {
                    if (confirm(`Delete ${form.email}? This removes their logs, sessions, subscriptions, and roles.`)) deleteUser.mutate(form.userId);
                  }}
                >
                  <Trash2 className="h-4 w-4" /> Delete user
                </Button>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Users and subscriptions</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            {admin.error ? <p className="text-sm text-red-200">{(admin.error as Error).message}</p> : null}
            <Table>
              <THead><TR><TH>User</TH><TH>Email</TH><TH>Plan</TH><TH>Roles</TH><TH>Status</TH><TH></TH></TR></THead>
              <TBody>
                {(admin.data?.users ?? []).map((user) => {
                  const plan = user.subscriptions[0]?.plan;
                  return (
                    <TR key={user.userId}>
                      <TD>{user.displayName}<span className="block text-xs text-zinc-500">@{user.username}</span></TD>
                      <TD>{user.email}</TD>
                      <TD>
                        <span className="font-semibold text-white">{plan?.name ?? user.subscriptionStatus}</span>
                        <span className="block text-xs text-zinc-500">{user.subscriptionExpiresAt ? `expires ${new Date(user.subscriptionExpiresAt).toLocaleDateString()}` : "no expiry"}</span>
                      </TD>
                      <TD>{user.userRoles.map((role) => role.role.roleName).join(", ")}</TD>
                      <TD>{user.isActive ? <Badge>active</Badge> : <Badge className="border-red-300/30 bg-red-500/10 text-red-200">disabled</Badge>}</TD>
                      <TD>
                        <Button variant="secondary" size="sm" onClick={() => editUser(user)}>
                          <Pencil className="h-4 w-4" /> Edit
                        </Button>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
