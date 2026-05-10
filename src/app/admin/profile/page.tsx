"use client";

import Link from "next/link";
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Circle, Save, ShieldCheck } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/client-api";
import { passwordRules } from "@/lib/validators";

export default function AdminProfilePage() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ["profile"], queryFn: () => api<any>("/api/profile") });
  const [accountForm, setAccountForm] = React.useState({ displayName: "", username: "", email: "" });
  const [passwordForm, setPasswordForm] = React.useState({ currentPassword: "", newPassword: "", confirmNewPassword: "" });
  const saveProfile = useMutation({
    mutationFn: () => api("/api/profile", { method: "PATCH", body: JSON.stringify(accountForm) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["profile"] }),
  });
  const changePassword = useMutation({
    mutationFn: () => api("/api/profile/change-password", { method: "POST", body: JSON.stringify(passwordForm) }),
    onSuccess: () => setPasswordForm({ currentPassword: "", newPassword: "", confirmNewPassword: "" }),
  });
  const user = profile.data?.profile;
  const subscription = user?.subscriptions?.[0];
  const values = {
    displayName: accountForm.displayName || user?.displayName || "",
    username: accountForm.username || user?.username || "",
    email: accountForm.email || user?.email || "",
  };

  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <Badge className="mt-5">Admin profile</Badge>
      <h1 className="mt-3 text-4xl font-black">Admin Profile</h1>
      <p className="mt-2 text-sm text-zinc-400">Manage account identity and security for the platform operations workspace.</p>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Account details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 text-sm text-zinc-300 sm:grid-cols-2">
              <Field label="Name"><Input value={values.displayName} onChange={(event) => setAccountForm((current) => ({ ...current, displayName: event.target.value }))} /></Field>
              <Field label="Email"><Input type="email" value={values.email} onChange={(event) => setAccountForm((current) => ({ ...current, email: event.target.value }))} /></Field>
              <Field label="Username"><Input value={values.username} onChange={(event) => setAccountForm((current) => ({ ...current, username: event.target.value }))} /></Field>
            </div>
            {saveProfile.error ? <p className="text-sm text-red-200">{(saveProfile.error as Error).message}</p> : null}
            {saveProfile.isSuccess ? <p className="text-sm text-lime-200">Account details updated.</p> : null}
            <Button disabled={!values.displayName || !values.username || !values.email || saveProfile.isPending} onClick={() => saveProfile.mutate()}><Save className="h-4 w-4" /> Save details</Button>
            <div className="grid gap-3 text-sm text-zinc-300 sm:grid-cols-2">
            <ReadOnly label="Current plan" value={subscription?.plan?.name ?? "Admin Internal"} />
            <ReadOnly label="Subscription status" value={subscription?.status ?? user?.subscriptionStatus ?? "admin"} />
            <ReadOnly label="Expiry date" value={subscription?.currentPeriodEnd ? new Date(subscription.currentPeriodEnd).toLocaleDateString() : "Permanent/Internal role"} />
            </div>
          </CardContent>
        </Card>
        <PasswordCard passwordForm={passwordForm} setPasswordForm={setPasswordForm} changePassword={changePassword} />
      </div>
    </AppShell>
  );
}

function PasswordCard({ passwordForm, setPasswordForm, changePassword }: { passwordForm: { currentPassword: string; newPassword: string; confirmNewPassword: string }; setPasswordForm: (value: { currentPassword: string; newPassword: string; confirmNewPassword: string }) => void; changePassword: any }) {
  return (
    <Card>
      <CardHeader><CardTitle><ShieldCheck className="mr-2 inline h-5 w-5 text-lime-200" />Change password</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <Field label="Current password"><Input type="password" value={passwordForm.currentPassword} onChange={(event) => setPasswordForm({ ...passwordForm, currentPassword: event.target.value })} /></Field>
        <Field label="New password"><Input type="password" value={passwordForm.newPassword} onChange={(event) => setPasswordForm({ ...passwordForm, newPassword: event.target.value })} /></Field>
        <Field label="Confirm new password"><Input type="password" value={passwordForm.confirmNewPassword} onChange={(event) => setPasswordForm({ ...passwordForm, confirmNewPassword: event.target.value })} /></Field>
        <div className="grid gap-2 text-xs">
          {passwordRules.map((rule) => {
            const passed = rule.test(passwordForm.newPassword);
            const Icon = passed ? CheckCircle2 : Circle;
            return <span key={rule.key} className={passed ? "flex items-center gap-2 text-lime-200" : "flex items-center gap-2 text-zinc-400"}><Icon className="h-4 w-4" />{rule.label}</span>;
          })}
        </div>
        {passwordForm.confirmNewPassword && passwordForm.newPassword !== passwordForm.confirmNewPassword ? <p className="text-sm text-amber-100">Passwords do not match</p> : null}
        {changePassword.error ? <p className="text-sm text-red-200">{(changePassword.error as Error).message}</p> : null}
        {changePassword.isSuccess ? <p className="text-sm text-lime-200">Password updated successfully.</p> : null}
        <Button disabled={!passwordForm.currentPassword || !passwordForm.newPassword || passwordForm.newPassword !== passwordForm.confirmNewPassword || changePassword.isPending} onClick={() => changePassword.mutate()}><Save className="h-4 w-4" /> Update password</Button>
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm font-medium text-zinc-200">{label} <span className="text-xs text-lime-200">Required</span><span className="mt-2 block">{children}</span></label>;
}

function ReadOnly({ label, value }: { label: string; value?: string | null }) {
  return <div><p className="text-xs uppercase text-zinc-500">{label}</p><p className="mt-1 font-semibold text-white">{value || "Not set"}</p></div>;
}
