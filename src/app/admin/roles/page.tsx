"use client";

import * as React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Eye, Pencil, Plus, Save, ShieldAlert } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function AdminRolesPage() {
  const queryClient = useQueryClient();
  const [modal, setModal] = React.useState<"view" | "edit" | "new" | null>(null);
  const [selected, setSelected] = React.useState<any>(null);
  const [form, setForm] = React.useState({ roleName: "", description: "", isSystemRole: false, permissionKeys: [] as string[] });
  const data = useQuery({ queryKey: ["admin-roles"], queryFn: () => api<any>("/api/admin/roles") });
  const save = useMutation({
    mutationFn: async () => {
      if (modal === "new") return api("/api/admin/roles", { method: "POST", body: JSON.stringify(form) });
      await api(`/api/admin/roles/${selected.roleId}`, { method: "PATCH", body: JSON.stringify({ roleName: form.roleName, description: form.description, isSystemRole: form.isSystemRole }) });
      return api(`/api/admin/roles/${selected.roleId}/permissions`, { method: "PATCH", body: JSON.stringify({ permissionKeys: form.permissionKeys }) });
    },
    onSuccess: () => {
      setModal(null);
      queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
    },
  });
  return (
    <AppShell>
      <Link href="/admin" className="inline-flex items-center gap-2 text-sm font-semibold text-lime-200"><ArrowLeft className="h-4 w-4" /> Back to Admin</Link>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div><Badge>Admin Only</Badge><h1 className="mt-3 text-4xl font-black">Roles</h1><p className="mt-2 text-sm text-zinc-400">Manage platform roles and permission groups.</p></div>
        <Button onClick={() => { setForm({ roleName: "", description: "", isSystemRole: false, permissionKeys: [] }); setModal("new"); }}><Plus className="h-4 w-4" /> Add Role</Button>
      </div>
      <Card className="mt-6">
        <CardHeader><CardTitle>Role management</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <THead><TR><TH>Role</TH><TH>Description</TH><TH>System</TH><TH>Users</TH><TH>Permissions</TH><TH>Actions</TH></TR></THead>
            <TBody>{(data.data?.roles ?? []).map((role: any) => <TR key={role.roleId}><TD>{role.roleName}</TD><TD>{role.description}</TD><TD>{role.isSystemRole ? <Badge>system</Badge> : "custom"}</TD><TD>{role._count?.userRoles ?? 0}</TD><TD>{role.rolePermissions?.length ?? 0}</TD><TD><div className="flex flex-wrap gap-2"><Button size="sm" variant="secondary" onClick={() => { setSelected(role); setModal("view"); }}><Eye className="h-4 w-4" /> View</Button><Button size="sm" variant="secondary" onClick={() => { setSelected(role); setForm({ roleName: role.roleName, description: role.description ?? "", isSystemRole: role.isSystemRole, permissionKeys: role.rolePermissions.map((entry: any) => entry.permission.permissionKey) }); setModal("edit"); }}><Pencil className="h-4 w-4" /> Edit</Button><Button size="sm" variant="secondary" onClick={() => { setSelected(role); setForm({ roleName: role.roleName, description: role.description ?? "", isSystemRole: role.isSystemRole, permissionKeys: role.rolePermissions.map((entry: any) => entry.permission.permissionKey) }); setModal("edit"); }}>Manage Permissions</Button></div></TD></TR>)}</TBody>
          </Table>
        </CardContent>
      </Card>
      <Dialog open={Boolean(modal)} onOpenChange={(open) => !open && setModal(null)} title={modal === "new" ? "Add role" : modal === "edit" ? "Edit role" : "Role detail"}>
        {modal === "view" ? (
          <div className="space-y-3 text-sm text-zinc-300">
            <p className="text-lg font-semibold text-white">{selected?.roleName}</p>
            <p>{selected?.description}</p>
            <p>{selected?.isSystemRole ? "System role" : "Custom role"}</p>
            <div className="max-h-60 overflow-y-auto rounded-md border border-white/10 bg-black/20 p-3">{selected?.rolePermissions?.map((entry: any) => <p key={entry.permissionId}>{entry.permission.permissionKey}</p>)}</div>
          </div>
        ) : (
          <div className="space-y-4">
            {form.isSystemRole ? <p className="flex items-center gap-2 rounded-md border border-amber-300/30 bg-amber-300/10 p-3 text-sm text-amber-100"><ShieldAlert className="h-4 w-4" /> Editing a system role can affect seeded demo access.</p> : null}
            <Input placeholder="Role name" value={form.roleName} onChange={(event) => setForm({ ...form, roleName: event.target.value })} />
            <Input placeholder="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
            <label className="flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={form.isSystemRole} onChange={(event) => setForm({ ...form, isSystemRole: event.target.checked })} />System role</label>
            <PermissionPicker permissions={data.data?.permissions ?? []} value={form.permissionKeys} onChange={(permissionKeys) => setForm({ ...form, permissionKeys })} />
            {save.error ? <p className="text-sm text-red-200">{(save.error as Error).message}</p> : null}
            <Button disabled={!form.roleName || save.isPending} onClick={() => save.mutate()}><Save className="h-4 w-4" /> Save role</Button>
          </div>
        )}
      </Dialog>
    </AppShell>
  );
}

function PermissionPicker({ permissions, value, onChange }: { permissions: any[]; value: string[]; onChange: (value: string[]) => void }) {
  return <div className="max-h-52 overflow-y-auto rounded-md border border-white/10 bg-black/20 p-3">{permissions.map((permission) => <label key={permission.permissionId} className="mb-2 flex items-center gap-2 text-sm text-zinc-300"><input type="checkbox" checked={value.includes(permission.permissionKey)} onChange={() => onChange(value.includes(permission.permissionKey) ? value.filter((item) => item !== permission.permissionKey) : [...value, permission.permissionKey])} />{permission.permissionKey}</label>)}</div>;
}
