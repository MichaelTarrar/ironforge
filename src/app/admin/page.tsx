"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, ClipboardCheck, Database, Pencil, Plus, Save, Search, ShieldCheck, Trash2, UserCog, Users } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { StatCard } from "@/components/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

type Role = { roleId: number; roleName: string };
type Plan = { planId: number; planKey: string; name: string; monthlyPriceCents: number; tierRank: number; allowedRoleNames: string[] };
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
type AdminResponse = {
  users: AdminUser[];
  roles: Role[];
  plans: Plan[];
  stats: { totalUsers: number; activeUsers: number; premiumUsers: number; coaches: number; admins: number };
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};
type Approval = {
  requestId: string;
  planKey: string;
  status: string;
  cardBrand?: string | null;
  cardLast4: string;
  amountCents: number;
  requestedAt: string;
  reviewNote?: string | null;
  user: Pick<AdminUser, "userId" | "displayName" | "username" | "email" | "subscriptionStatus" | "isActive">;
};
type Relationship = {
  relationshipId: string;
  status: string;
  accessNutrition: boolean;
  accessWorkouts: boolean;
  accessMetrics: boolean;
  coach: Pick<AdminUser, "userId" | "displayName" | "username" | "email">;
  client: Pick<AdminUser, "userId" | "displayName" | "username" | "email" | "subscriptionStatus">;
};
type SimpleUser = Pick<AdminUser, "userId" | "displayName" | "username" | "email" | "subscriptionStatus">;
type Food = { foodId: string; name: string; brand?: string | null; calories: number; proteinG: number; carbohydratesG: number; fatG: number; servingSizeG: number; isVerified: boolean };
type Exercise = { exerciseId: string; name: string; primaryMuscle: string; equipment: string; movementPattern: string; forceType: string; isPremium: boolean };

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

const blankAssignment = { coachUserId: "", clientUserId: "", accessNutrition: true, accessWorkouts: true, accessMetrics: true };
const blankFood = { name: "", brand: "", servingSizeG: 100, calories: 0, proteinG: 0, carbohydratesG: 0, fatG: 0 };
const blankExercise = { name: "", primaryMuscle: "", equipment: "", movementPattern: "", forceType: "push", aliases: [], secondaryMuscles: [], isBilateral: true, isPremium: false };

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState<"users" | "roles" | "foods" | "exercises" | "coaches">("users");
  const [query, setQuery] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("");
  const [activeFilter, setActiveFilter] = React.useState("");
  const [onboardingFilter, setOnboardingFilter] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [userModal, setUserModal] = React.useState(false);
  const [mode, setMode] = React.useState<"create" | "edit">("create");
  const [form, setForm] = React.useState(blankForm);
  const [assignmentModal, setAssignmentModal] = React.useState(false);
  const [assignment, setAssignment] = React.useState(blankAssignment);
  const [contentModal, setContentModal] = React.useState<"food" | "exercise" | null>(null);
  const [contentEditId, setContentEditId] = React.useState<string | null>(null);
  const [foodForm, setFoodForm] = React.useState(blankFood);
  const [exerciseForm, setExerciseForm] = React.useState(blankExercise);
  const [contentQuery, setContentQuery] = React.useState("");

  const admin = useQuery({
    queryKey: ["admin-users", query, roleFilter, statusFilter, activeFilter, onboardingFilter, page],
    queryFn: () => api<AdminResponse>(`/api/admin/users?query=${encodeURIComponent(query)}&role=${encodeURIComponent(roleFilter)}&subscriptionStatus=${encodeURIComponent(statusFilter)}&active=${encodeURIComponent(activeFilter)}&onboarding=${encodeURIComponent(onboardingFilter)}&page=${page}&pageSize=8`),
  });
  const coachAssignments = useQuery({
    queryKey: ["admin-coach-assignments"],
    queryFn: () => api<{ coaches: SimpleUser[]; clients: SimpleUser[]; relationships: Relationship[] }>("/api/admin/coach-assignments"),
  });
  const content = useQuery({
    queryKey: ["admin-content", contentQuery],
    queryFn: () => api<{ foods: Food[]; exercises: Exercise[] }>(`/api/admin/content?query=${encodeURIComponent(contentQuery)}`),
  });
  const rolesData = useQuery({
    queryKey: ["admin-roles"],
    queryFn: () => api<any>("/api/admin/roles"),
  });
  const overview = useQuery({ queryKey: ["admin-overview"], queryFn: () => api<any>("/api/admin/overview") });

  const plans = admin.data?.plans ?? [];
  const selectedPlan = plans.find((plan) => plan.planKey === form.subscriptionPlanKey);
  const allowedRoles = selectedPlan?.allowedRoleNames ?? ["free_user"];

  const refreshUsers = () => queryClient.invalidateQueries({ queryKey: ["admin-users"] });
  const createUser = useMutation({
    mutationFn: () => api("/api/admin/users", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      setUserModal(false);
      setForm(blankForm);
      refreshUsers();
    },
  });
  const updateUser = useMutation({
    mutationFn: () => {
      const { userId, ...payload } = form;
      return api(`/api/admin/users/${userId}`, { method: "PATCH", body: JSON.stringify({ ...payload, password: payload.password || undefined }) });
    },
    onSuccess: () => {
      setUserModal(false);
      refreshUsers();
    },
  });
  const deleteUser = useMutation({
    mutationFn: (userId: string) => api(`/api/admin/users/${userId}`, { method: "DELETE" }),
    onSuccess: () => {
      setUserModal(false);
      setForm(blankForm);
      refreshUsers();
    },
  });
  const assignCoach = useMutation({
    mutationFn: () => api("/api/admin/coach-assignments", { method: "POST", body: JSON.stringify(assignment) }),
    onSuccess: () => {
      setAssignmentModal(false);
      queryClient.invalidateQueries({ queryKey: ["admin-coach-assignments"] });
    },
  });
  const saveContent = useMutation({
    mutationFn: (resource: "food" | "exercise") =>
      api("/api/admin/content", {
        method: contentEditId ? "PATCH" : "POST",
        body: JSON.stringify(resource === "food" ? { resource, id: contentEditId, food: foodForm } : { resource, id: contentEditId, exercise: exerciseForm }),
      }),
    onSuccess: () => {
      setContentModal(null);
      setContentEditId(null);
      setFoodForm(blankFood);
      setExerciseForm(blankExercise);
      queryClient.invalidateQueries({ queryKey: ["admin-content"] });
    },
  });
  const deleteContent = useMutation({
    mutationFn: ({ resource, id }: { resource: "food" | "exercise"; id: string }) => api(`/api/admin/content?resource=${resource}&id=${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-content"] }),
  });
  const error = createUser.error || updateUser.error || deleteUser.error || assignCoach.error || saveContent.error || deleteContent.error;

  function setPlan(planKey: string) {
    const plan = plans.find((item) => item.planKey === planKey);
    setForm((current) => ({ ...current, subscriptionPlanKey: planKey, roleNames: plan?.allowedRoleNames.slice(-1) ?? ["free_user"] }));
  }

  function toggleRole(roleName: string) {
    setForm((current) => {
      const roleNames = current.roleNames.includes(roleName) ? current.roleNames.filter((item) => item !== roleName) : [...current.roleNames, roleName];
      return { ...current, roleNames: roleNames.length ? roleNames : [roleName] };
    });
  }

  function openCreateContent(resource: "food" | "exercise") {
    setContentEditId(null);
    setFoodForm(blankFood);
    setExerciseForm(blankExercise);
    setContentModal(resource);
  }

  function openEditFood(food: Food) {
    setContentEditId(food.foodId);
    setFoodForm({
      name: food.name,
      brand: food.brand ?? "",
      servingSizeG: food.servingSizeG,
      calories: food.calories,
      proteinG: food.proteinG,
      carbohydratesG: food.carbohydratesG,
      fatG: food.fatG,
    });
    setContentModal("food");
  }

  function openEditExercise(exercise: Exercise) {
    setContentEditId(exercise.exerciseId);
    setExerciseForm({
      ...blankExercise,
      name: exercise.name,
      primaryMuscle: exercise.primaryMuscle,
      equipment: exercise.equipment,
      movementPattern: exercise.movementPattern,
      forceType: exercise.forceType,
      isPremium: exercise.isPremium,
    });
    setContentModal("exercise");
  }

  function openCreateUser() {
    setMode("create");
    setForm(blankForm);
    setUserModal(true);
  }

  function openEditUser(user: AdminUser) {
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
    setUserModal(true);
  }

  return (
    <AppShell>
      <Badge>RBAC + subscription administration</Badge>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black">Admin</h1>
          <p className="mt-2 text-sm text-zinc-400">Manage users, roles, coach assignments, platform content, subscriptions, analytics, and system health.</p>
        </div>
        <Button variant="secondary" onClick={openCreateUser}>
          <Plus className="h-4 w-4" /> New user
        </Button>
      </div>

      {error ? <p className="mt-4 rounded-md border border-red-400/30 bg-red-500/10 p-3 text-sm text-red-200">{(error as Error).message}</p> : null}

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard label="Users" value={String(overview.data?.counts.users ?? admin.data?.stats.totalUsers ?? 0)} detail="All accounts" icon={Users} />
        <StatCard label="Active" value={String(overview.data?.counts.activeUsers ?? admin.data?.stats.activeUsers ?? 0)} detail="Enabled accounts" icon={ShieldCheck} />
        <StatCard label="Free" value={String(overview.data?.counts.freeUsers ?? 0)} detail="Free athletes" icon={Users} />
        <StatCard label="Premium" value={String(overview.data?.counts.premiumUsers ?? admin.data?.stats.premiumUsers ?? 0)} detail="Paid athletes" icon={Check} />
        <StatCard label="Coaches" value={String(overview.data?.counts.coaches ?? admin.data?.stats.coaches ?? 0)} detail="Coach role" icon={UserCog} />
        <StatCard label="Admins" value={String(overview.data?.counts.admins ?? admin.data?.stats.admins ?? 0)} detail="Platform operators" icon={ShieldCheck} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-6">
        <StatCard label="Food items" value={String(overview.data?.counts.foodItems ?? 0)} detail="Food database" icon={Database} />
        <StatCard label="Exercises" value={String(overview.data?.counts.exercises ?? 0)} detail="Exercise library" icon={ClipboardCheck} />
        <StatCard label="Workout sessions" value={String(overview.data?.counts.workoutSessions ?? 0)} detail="Logged sessions" icon={Check} />
        <StatCard label="Nutrition logs" value={String(overview.data?.counts.nutritionLogs ?? 0)} detail="Logged meals" icon={ClipboardCheck} />
        <StatCard label="Active subs" value={String(overview.data?.counts.activeSubscriptions ?? 0)} detail="Active plan records" icon={ShieldCheck} />
        <StatCard label="Approvals" value={String(overview.data?.counts.pendingApprovals ?? 0)} detail="Content review" icon={ClipboardCheck} />
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {[
          ["users", "Users"],
          ["roles", "Roles"],
          ["foods", "Foods"],
          ["exercises", "Exercises"],
          ["coaches", "Coach assignments"],
        ].map(([value, label]) => (
          <Button key={value} variant={tab === value ? "default" : "secondary"} onClick={() => setTab(value as typeof tab)}>
            {label}
          </Button>
        ))}
      </div>

      {tab === "users" ? (
        <Card className="mt-4">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>Users and subscriptions</CardTitle>
              <div className="flex gap-2">
                <Input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search users" />
                <Button size="icon" aria-label="Search users"><Search className="h-4 w-4" /></Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <div className="mb-4 grid gap-2 md:grid-cols-4">
              <FilterSelect label="Role" value={roleFilter} onChange={(value) => { setRoleFilter(value); setPage(1); }} options={["", ...(admin.data?.roles ?? []).map((role) => role.roleName)]} labels={["All roles", ...(admin.data?.roles ?? []).map((role) => role.roleName)]} />
              <FilterSelect label="Subscription" value={statusFilter} onChange={(value) => { setStatusFilter(value); setPage(1); }} options={["", "free", "premium", "coach", "admin"]} labels={["All statuses", "Free", "Premium", "Coach", "Admin"]} />
              <FilterSelect label="Account" value={activeFilter} onChange={(value) => { setActiveFilter(value); setPage(1); }} options={["", "active", "inactive"]} labels={["Active and inactive", "Active", "Inactive"]} />
              <FilterSelect label="Onboarding" value={onboardingFilter} onChange={(value) => { setOnboardingFilter(value); setPage(1); }} options={["", "completed", "incomplete"]} labels={["All onboarding", "Completed", "Incomplete"]} />
            </div>
            <Table>
              <THead><TR><TH>User</TH><TH>Email</TH><TH>Plan</TH><TH>Roles</TH><TH>Status</TH><TH>Options</TH></TR></THead>
              <TBody>
                {(admin.data?.users ?? []).map((user) => {
                  const plan = user.subscriptions[0]?.plan;
                  return (
                    <TR key={user.userId}>
                      <TD>{user.displayName}<span className="block text-xs text-zinc-500">@{user.username}</span></TD>
                      <TD>{user.email}</TD>
                      <TD><span className="font-semibold text-white">{plan?.name ?? user.subscriptionStatus}</span><span className="block text-xs text-zinc-500">{user.subscriptionExpiresAt ? `expires ${new Date(user.subscriptionExpiresAt).toLocaleDateString()}` : "no expiry"}</span></TD>
                      <TD>{user.userRoles.map((role) => role.role.roleName).join(", ")}</TD>
                      <TD>{user.isActive ? <Badge>active</Badge> : <Badge className="border-red-300/30 bg-red-500/10 text-red-200">disabled</Badge>}</TD>
                      <TD><div className="flex flex-wrap gap-2"><Link href={`/admin/users/${user.userId}`}><Button variant="secondary" size="sm">View</Button></Link><Button variant="secondary" size="sm" onClick={() => openEditUser(user)}><Pencil className="h-4 w-4" /> Edit / Assign Role</Button></div></TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            <div className="mt-4 flex items-center justify-between text-sm text-zinc-400">
              <span>Page {admin.data?.pagination.page ?? 1} of {admin.data?.pagination.totalPages ?? 1} - {admin.data?.pagination.total ?? 0} users</span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button>
                <Button variant="secondary" size="sm" disabled={page >= (admin.data?.pagination.totalPages ?? 1)} onClick={() => setPage((value) => value + 1)}>Next</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {tab === "coaches" ? (
        <Card className="mt-4">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>Coach assignments</CardTitle>
              <Button variant="secondary" onClick={() => { setAssignment(blankAssignment); setAssignmentModal(true); }}><Plus className="h-4 w-4" /> Assign coach</Button>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <THead><TR><TH>Coach</TH><TH>Premium user</TH><TH>Status</TH><TH>Nutrition</TH><TH>Workouts</TH><TH>Metrics</TH></TR></THead>
              <TBody>
                {(coachAssignments.data?.relationships ?? []).map((relationship) => (
                  <TR key={relationship.relationshipId}>
                    <TD>{relationship.coach.displayName}</TD><TD>{relationship.client.displayName}<span className="block text-xs text-zinc-500">{relationship.client.email}</span></TD>
                    <TD><Badge>{relationship.status}</Badge></TD><TD>{relationship.accessNutrition ? "yes" : "no"}</TD><TD>{relationship.accessWorkouts ? "yes" : "no"}</TD><TD>{relationship.accessMetrics ? "yes" : "no"}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {tab === "roles" ? (
        <Card className="mt-4">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>Role CRUD</CardTitle>
              <div className="flex gap-2">
                <Link href="/admin/roles"><Button variant="secondary">Open Full Role Manager</Button></Link>
              </div>
            </div>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <THead><TR><TH>Role</TH><TH>Description</TH><TH>System</TH><TH>Permissions</TH><TH>Actions</TH></TR></THead>
              <TBody>
                {(rolesData.data?.roles ?? []).map((role: any) => (
                  <TR key={role.roleId}>
                    <TD>{role.roleName}</TD>
                    <TD>{role.description ?? ""}</TD>
                    <TD>{role.isSystemRole ? "system" : "custom"}</TD>
                    <TD>{role.rolePermissions?.length ?? 0}</TD>
                    <TD><div className="flex flex-wrap gap-2"><Link href="/admin/roles"><Button size="sm" variant="secondary">View</Button></Link><Link href="/admin/roles"><Button size="sm" variant="secondary">Edit</Button></Link><Link href="/admin/roles"><Button size="sm">Add</Button></Link></div></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {tab === "foods" ? (
        <Card className="mt-4">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>Food CRUD</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Input value={contentQuery} onChange={(event) => setContentQuery(event.target.value)} placeholder="Search foods" />
                <Button variant="secondary" onClick={() => openCreateContent("food")}><Plus className="h-4 w-4" /> Add Food</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ContentTable title="Foods" rows={content.data?.foods ?? []} detail={(food: Food) => `${food.calories} kcal, P ${food.proteinG} C ${food.carbohydratesG} F ${food.fatG}`} onEdit={openEditFood} onDelete={(food: Food) => deleteContent.mutate({ resource: "food", id: food.foodId })} />
          </CardContent>
        </Card>
      ) : null}

      {tab === "exercises" ? (
        <Card className="mt-4">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>Exercise CRUD</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Input value={contentQuery} onChange={(event) => setContentQuery(event.target.value)} placeholder="Search exercises" />
                <Button variant="secondary" onClick={() => openCreateContent("exercise")}><Database className="h-4 w-4" /> Add Exercise</Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <ContentTable title="Exercises" rows={content.data?.exercises ?? []} detail={(exercise: Exercise) => `${exercise.primaryMuscle}, ${exercise.equipment}, ${exercise.movementPattern}`} onEdit={openEditExercise} onDelete={(exercise: Exercise) => deleteContent.mutate({ resource: "exercise", id: exercise.exerciseId })} />
          </CardContent>
        </Card>
      ) : null}

      <Dialog open={userModal} onOpenChange={setUserModal} title={mode === "create" ? "Create user" : "Edit user"}>
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input placeholder="Display name" value={form.displayName} onChange={(event) => setForm({ ...form, displayName: event.target.value })} />
            <Input placeholder="Username" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} />
            <Input placeholder="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            <Input placeholder={mode === "create" ? "Password" : "New password optional"} type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          </div>
          <label className="block text-sm font-medium text-zinc-300">Subscription plan
            <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={form.subscriptionPlanKey} onChange={(event) => setPlan(event.target.value)}>
              {plans.map((plan) => <option key={plan.planKey} value={plan.planKey}>{plan.name} - ${(plan.monthlyPriceCents / 100).toFixed(0)}/mo</option>)}
            </select>
          </label>
          <div>
            <p className="mb-2 text-sm font-medium text-zinc-300">Allowed roles for this plan</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {allowedRoles.map((roleName) => (
                <label key={roleName} className="flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 text-sm"><input type="checkbox" checked={form.roleNames.includes(roleName)} onChange={() => toggleRole(roleName)} />{roleName}</label>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />Active</label>
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.onboardingCompleted} onChange={(event) => setForm({ ...form, onboardingCompleted: event.target.checked })} />Onboarded</label>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => mode === "create" ? createUser.mutate() : updateUser.mutate()} disabled={createUser.isPending || updateUser.isPending}><Save className="h-4 w-4" /> {mode === "create" ? "Create user" : "Save changes"}</Button>
            {mode === "edit" ? <Button variant="danger" disabled={deleteUser.isPending} onClick={() => confirm(`Delete ${form.email}?`) && deleteUser.mutate(form.userId)}><Trash2 className="h-4 w-4" /> Delete</Button> : null}
          </div>
        </div>
      </Dialog>

      <Dialog open={assignmentModal} onOpenChange={setAssignmentModal} title="Assign coach">
        <div className="space-y-4">
          <label className="block text-sm font-medium text-zinc-300">Coach
            <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={assignment.coachUserId} onChange={(event) => setAssignment({ ...assignment, coachUserId: event.target.value })}>
              <option value="">Select coach</option>
              {(coachAssignments.data?.coaches ?? []).map((coach) => <option key={coach.userId} value={coach.userId}>{coach.displayName} - {coach.email}</option>)}
            </select>
          </label>
          <label className="block text-sm font-medium text-zinc-300">Premium user
            <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={assignment.clientUserId} onChange={(event) => setAssignment({ ...assignment, clientUserId: event.target.value })}>
              <option value="">Select premium user</option>
              {(coachAssignments.data?.clients ?? []).map((client) => <option key={client.userId} value={client.userId}>{client.displayName} - {client.email}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap gap-3">
            {(["accessNutrition", "accessWorkouts", "accessMetrics"] as const).map((key) => <label key={key} className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={assignment[key]} onChange={(event) => setAssignment({ ...assignment, [key]: event.target.checked })} />{key.replace("access", "")}</label>)}
          </div>
          <Button onClick={() => assignCoach.mutate()} disabled={!assignment.coachUserId || !assignment.clientUserId || assignCoach.isPending}><Save className="h-4 w-4" /> Save assignment</Button>
        </div>
      </Dialog>

      <Dialog open={Boolean(contentModal)} onOpenChange={(open) => { if (!open) { setContentModal(null); setContentEditId(null); } }} title={`${contentEditId ? "Edit" : "Create"} ${contentModal === "food" ? "food" : "exercise"}`}>
        {contentModal === "food" ? (
          <div className="space-y-3">
            <Input placeholder="Food name" value={foodForm.name} onChange={(event) => setFoodForm({ ...foodForm, name: event.target.value })} />
            <Input placeholder="Brand" value={foodForm.brand} onChange={(event) => setFoodForm({ ...foodForm, brand: event.target.value })} />
            <div className="grid gap-2 sm:grid-cols-2">{(["servingSizeG", "calories", "proteinG", "carbohydratesG", "fatG"] as const).map((key) => <Input key={key} type="number" placeholder={key} value={foodForm[key]} onChange={(event) => setFoodForm({ ...foodForm, [key]: Number(event.target.value) })} />)}</div>
            <Button onClick={() => saveContent.mutate("food")}><Save className="h-4 w-4" /> {contentEditId ? "Save food" : "Create food"}</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {(["name", "primaryMuscle", "equipment", "movementPattern", "forceType"] as const).map((key) => <Input key={key} placeholder={key} value={exerciseForm[key]} onChange={(event) => setExerciseForm({ ...exerciseForm, [key]: event.target.value })} />)}
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={exerciseForm.isPremium} onChange={(event) => setExerciseForm({ ...exerciseForm, isPremium: event.target.checked })} />Premium exercise</label>
            <Button onClick={() => saveContent.mutate("exercise")}><Save className="h-4 w-4" /> {contentEditId ? "Save exercise" : "Create exercise"}</Button>
          </div>
        )}
      </Dialog>
    </AppShell>
  );
}

function ContentTable<T extends { name: string }>({
  title,
  rows,
  detail,
  onEdit,
  onDelete,
}: {
  title: string;
  rows: T[];
  detail: (row: T) => string;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <h3 className="mb-3 text-sm font-semibold uppercase text-zinc-400">{title}</h3>
      <Table>
        <THead><TR><TH>Name</TH><TH>Detail</TH><TH></TH></TR></THead>
        <TBody>
          {rows.map((row) => (
            <TR key={JSON.stringify(row).slice(0, 60)}>
              <TD>{row.name}</TD>
              <TD>{detail(row)}</TD>
              <TD className="space-x-2">
                <Button variant="secondary" size="sm" onClick={() => onEdit(row)}><Pencil className="h-4 w-4" /> Edit</Button>
                <Button variant="danger" size="sm" onClick={() => onDelete(row)}><Trash2 className="h-4 w-4" /> Delete</Button>
              </TD>
            </TR>
          ))}
        </TBody>
      </Table>
    </div>
  );
}

function FilterSelect({ label, value, options, labels, onChange }: { label: string; value: string; options: string[]; labels: string[]; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm font-medium text-zinc-300">
      {label}
      <select className="mt-2 h-10 w-full rounded-md border border-white/10 bg-black/40 px-3 text-sm" value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option, index) => <option key={`${label}-${option || "all"}`} value={option}>{labels[index] ?? option}</option>)}
      </select>
    </label>
  );
}
