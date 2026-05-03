"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CreditCard, Send } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

export default function PaymentPage() {
  const queryClient = useQueryClient();
  const requests = useQuery({ queryKey: ["subscription-requests"], queryFn: () => api<any>("/api/subscription/requests") });
  const [form, setForm] = React.useState({ cardName: "", cardNumber: "", expiry: "", cvc: "", billingEmail: "", planKey: "premium" });
  const submit = useMutation({
    mutationFn: () => api("/api/subscription/requests", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => {
      setForm({ cardName: "", cardNumber: "", expiry: "", cvc: "", billingEmail: "", planKey: "premium" });
      queryClient.invalidateQueries({ queryKey: ["subscription-requests"] });
    },
  });

  return (
    <AppShell>
      <Badge>Premium subscription</Badge>
      <h1 className="mt-3 text-4xl font-black">Payment</h1>
      <div className="mt-6 grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader><CardTitle>Subscribe to Premium Athlete</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md border border-lime-300/20 bg-lime-300/10 p-4">
              <p className="text-2xl font-black">$19/mo</p>
              <p className="mt-1 text-sm text-zinc-400">Coach assignment, assigned exercises, assigned diet work, analytics, and premium training access after admin approval.</p>
            </div>
            <Input placeholder="Name on card" value={form.cardName} onChange={(event) => setForm({ ...form, cardName: event.target.value })} />
            <Input placeholder="Card number" value={form.cardNumber} onChange={(event) => setForm({ ...form, cardNumber: event.target.value })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Input placeholder="MM/YY" value={form.expiry} onChange={(event) => setForm({ ...form, expiry: event.target.value })} />
              <Input placeholder="CVC" value={form.cvc} onChange={(event) => setForm({ ...form, cvc: event.target.value })} />
            </div>
            <Input placeholder="Billing email optional" type="email" value={form.billingEmail} onChange={(event) => setForm({ ...form, billingEmail: event.target.value })} />
            {submit.error ? <p className="text-sm text-red-200">{(submit.error as Error).message}</p> : null}
            {submit.isSuccess ? <p className="text-sm text-lime-200">Request submitted. Admin approval will upgrade your account.</p> : null}
            <Button disabled={submit.isPending} onClick={() => submit.mutate()}><CreditCard className="h-4 w-4" /> Submit payment request</Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Approval history</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <THead><TR><TH>Plan</TH><TH>Card</TH><TH>Date</TH><TH>Status</TH></TR></THead>
              <TBody>
                {(requests.data?.requests ?? []).map((requestRecord: any) => (
                  <TR key={requestRecord.requestId}>
                    <TD>{requestRecord.planKey}</TD>
                    <TD>{requestRecord.cardBrand} ending {requestRecord.cardLast4}</TD>
                    <TD>{new Date(requestRecord.requestedAt).toLocaleDateString()}</TD>
                    <TD><Badge>{requestRecord.status}</Badge></TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            <p className="mt-4 flex items-center gap-2 text-sm text-zinc-400"><Send className="h-4 w-4 text-lime-200" /> Approved requests become premium immediately and can then be assigned to a coach by an admin.</p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
