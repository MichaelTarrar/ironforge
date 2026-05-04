"use client";

import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, CheckCircle2, CreditCard, Landmark, LockKeyhole, Send, ShieldCheck, Wallet } from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { api } from "@/lib/client-api";

type PaymentMethod = "card" | "paypal" | "bank_transfer";
type PaymentForm = {
  cardName: string;
  cardNumber: string;
  expiry: string;
  cvc: string;
  billingEmail: string;
  planKey: string;
  paymentMethod: PaymentMethod;
};
type SubscriptionRequest = {
  requestId: string;
  planKey: string;
  status: string;
  cardBrand?: string | null;
  cardLast4: string;
  amountCents: number;
  requestedAt: string;
};

const blankForm: PaymentForm = {
  cardName: "",
  cardNumber: "",
  expiry: "",
  cvc: "",
  billingEmail: "",
  planKey: "premium",
  paymentMethod: "card",
};

const paymentMethods: Array<{ value: PaymentMethod; label: string; icon: React.ElementType }> = [
  { value: "card", label: "Card", icon: CreditCard },
  { value: "paypal", label: "PayPal", icon: Wallet },
  { value: "bank_transfer", label: "Bank", icon: Landmark },
];

function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

function detectCardBrand(value: string) {
  const digits = digitsOnly(value);
  if (digits.startsWith("4")) return "Visa";
  if (/^5[1-5]/.test(digits) || /^(222[1-9]|22[3-9]|2[3-6]|27[01]|2720)/.test(digits)) return "Mastercard";
  if (/^3[47]/.test(digits)) return "Amex";
  if (/^(6011|65|64[4-9])/.test(digits)) return "Discover";
  return "Card";
}

function formatCardNumber(value: string) {
  const digits = digitsOnly(value).slice(0, 19);
  if (/^3[47]/.test(digits)) {
    return [digits.slice(0, 4), digits.slice(4, 10), digits.slice(10, 15)].filter(Boolean).join(" ");
  }
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ").trim();
}

function formatExpiry(value: string) {
  const digits = digitsOnly(value).slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function hasFutureExpiry(value: string) {
  const match = value.trim().match(/^(\d{1,2})\/?(\d{2}|\d{4})$/);
  if (!match) return false;
  const month = Number(match[1]);
  const year = Number(match[2].length === 2 ? `20${match[2]}` : match[2]);
  if (month < 1 || month > 12) return false;
  const expiresAt = new Date(year, month, 0, 23, 59, 59, 999);
  return expiresAt >= new Date();
}

function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function validationMessage(form: PaymentForm) {
  if (form.cardName.trim().length < 2) return "Enter the account holder name.";
  if (form.paymentMethod !== "card" && !isEmail(form.billingEmail)) return "Enter a valid billing email.";
  if (form.paymentMethod !== "card") return "";
  const cardNumber = digitsOnly(form.cardNumber);
  if (!/^\d{12,19}$/.test(cardNumber)) return "Enter a valid card number.";
  if (!hasFutureExpiry(form.expiry)) return "Enter a valid future expiry date.";
  if (!/^\d{3,4}$/.test(digitsOnly(form.cvc))) return "Enter a valid CVC.";
  return "";
}

function describePayment(requestRecord: SubscriptionRequest) {
  if (requestRecord.cardLast4 === "manual") return `${requestRecord.cardBrand ?? "Manual"} authorization`;
  return `${requestRecord.cardBrand ?? "Card"} ending ${requestRecord.cardLast4}`;
}

function cardPreview(value: string) {
  const last4 = digitsOnly(value).slice(-4);
  return last4 ? `**** **** **** ${last4.padStart(4, "*")}` : "**** **** **** ****";
}

function statusClass(status: string) {
  if (status === "approved") return "border-lime-300/30 bg-lime-300/10 text-lime-200";
  if (status === "denied") return "border-red-300/30 bg-red-500/10 text-red-200";
  return "border-amber-300/30 bg-amber-300/10 text-amber-100";
}

export default function PaymentPage() {
  const queryClient = useQueryClient();
  const requests = useQuery({
    queryKey: ["subscription-requests"],
    queryFn: () => api<{ requests: SubscriptionRequest[] }>("/api/subscription/requests"),
    refetchInterval: (query) => (query.state.data?.requests.some((requestRecord) => requestRecord.status === "pending") ? 5000 : false),
    refetchIntervalInBackground: true,
  });
  const [form, setForm] = React.useState<PaymentForm>(blankForm);
  const [attemptedSubmit, setAttemptedSubmit] = React.useState(false);
  const detectedBrand = detectCardBrand(form.cardNumber);
  const formError = validationMessage(form);
  const submit = useMutation({
    mutationFn: () =>
      api("/api/subscription/requests", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          cardName: form.cardName.trim(),
          cardNumber: digitsOnly(form.cardNumber),
          cvc: digitsOnly(form.cvc),
          expiry: form.expiry.trim(),
          billingEmail: form.billingEmail.trim() || undefined,
          cardBrand: form.paymentMethod === "card" ? detectedBrand : undefined,
        }),
      }),
    onSuccess: () => {
      setForm((current) => ({ ...blankForm, cardName: current.cardName, billingEmail: current.billingEmail }));
      setAttemptedSubmit(false);
      queryClient.invalidateQueries({ queryKey: ["subscription-requests"] });
    },
  });

  function updateForm(update: Partial<PaymentForm>) {
    setForm((current) => ({ ...current, ...update }));
    if (submit.isSuccess) submit.reset();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttemptedSubmit(true);
    if (formError) return;
    submit.mutate();
  }

  const approvedRequestId = requests.data?.requests.find((requestRecord) => requestRecord.status === "approved")?.requestId;
  React.useEffect(() => {
    if (!approvedRequestId) return;
    api<{ token?: string }>("/api/auth/me")
      .then((data) => {
        if (data.token) localStorage.setItem("ironforge_token", data.token);
        queryClient.invalidateQueries({ queryKey: ["me"] });
      })
      .catch(() => null);
  }, [approvedRequestId, queryClient]);

  return (
    <AppShell>
      <Badge>Premium subscription</Badge>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-black">Payment</h1>
          <p className="mt-2 text-sm text-zinc-400">Premium Athlete, $19 per month, admin-approved activation.</p>
        </div>
        <Badge className="border-cyan-300/25 bg-cyan-300/10 text-cyan-100">
          <ShieldCheck className="mr-1 h-3.5 w-3.5" /> Secure review
        </Badge>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
        <Card>
          <CardHeader>
            <CardTitle>Confirm payment</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-2 sm:grid-cols-3">
                {paymentMethods.map(({ value, label, icon: Icon }) => (
                  <button
                    key={value}
                    type="button"
                    className={`flex h-12 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold transition ${
                      form.paymentMethod === value ? "border-lime-300/50 bg-lime-300/15 text-lime-100" : "border-white/10 bg-white/5 text-zinc-300 hover:bg-white/10"
                    }`}
                    onClick={() => updateForm({ paymentMethod: value })}
                  >
                    <Icon className="h-4 w-4" /> {label}
                  </button>
                ))}
              </div>

              <div className="rounded-md border border-white/10 bg-black/30 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs uppercase text-zinc-500">Amount</p>
                    <p className="text-2xl font-black text-white">$19.00</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase text-zinc-500">Method</p>
                    <p className="font-semibold text-lime-100">{form.paymentMethod === "card" ? detectedBrand : form.paymentMethod === "paypal" ? "PayPal" : "Bank transfer"}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-3 py-2 font-mono text-sm text-zinc-300">
                  <CreditCard className="h-4 w-4 text-lime-200" />
                  {form.paymentMethod === "card" ? cardPreview(form.cardNumber) : form.billingEmail || "billing@email.com"}
                </div>
              </div>

              <label className="grid gap-2 text-sm font-medium text-zinc-300">
                <span>{form.paymentMethod === "card" ? "Name on card" : "Account holder"}</span>
                <Input autoComplete="cc-name" value={form.cardName} onChange={(event) => updateForm({ cardName: event.target.value })} />
              </label>

              {form.paymentMethod === "card" ? (
                <>
                  <label className="grid gap-2 text-sm font-medium text-zinc-300">
                    <span>Card number</span>
                    <Input
                      autoComplete="cc-number"
                      inputMode="numeric"
                      value={form.cardNumber}
                      onChange={(event) => updateForm({ cardNumber: formatCardNumber(event.target.value) })}
                    />
                  </label>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-2 text-sm font-medium text-zinc-300">
                      <span>Expiry</span>
                      <Input autoComplete="cc-exp" inputMode="numeric" placeholder="MM/YY" value={form.expiry} onChange={(event) => updateForm({ expiry: formatExpiry(event.target.value) })} />
                    </label>
                    <label className="grid gap-2 text-sm font-medium text-zinc-300">
                      <span>CVC</span>
                      <Input autoComplete="cc-csc" inputMode="numeric" type="password" maxLength={4} value={form.cvc} onChange={(event) => updateForm({ cvc: digitsOnly(event.target.value).slice(0, 4) })} />
                    </label>
                  </div>
                </>
              ) : null}

              <label className="grid gap-2 text-sm font-medium text-zinc-300">
                <span>{form.paymentMethod === "card" ? "Billing email optional" : "Billing email"}</span>
                <Input autoComplete="email" type="email" value={form.billingEmail} onChange={(event) => updateForm({ billingEmail: event.target.value })} />
              </label>

              <div className="flex items-start gap-2 rounded-md border border-white/10 bg-white/5 p-3 text-sm text-zinc-300">
                <LockKeyhole className="mt-0.5 h-4 w-4 text-lime-200" />
                <span>Card number, expiry, and CVC are validated for the request and are not stored.</span>
              </div>

              {attemptedSubmit && formError ? <p className="flex items-center gap-2 text-sm text-amber-100"><AlertCircle className="h-4 w-4" /> {formError}</p> : null}
              {submit.error ? <p className="flex items-center gap-2 text-sm text-red-200"><AlertCircle className="h-4 w-4" /> {(submit.error as Error).message}</p> : null}
              {submit.isSuccess ? <p className="flex items-center gap-2 text-sm text-lime-200"><CheckCircle2 className="h-4 w-4" /> Payment request submitted for approval.</p> : null}

              <Button className="w-full" disabled={submit.isPending} type="submit">
                <CreditCard className="h-4 w-4" /> {submit.isPending ? "Submitting..." : "Confirm payment"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Approval history</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <THead>
                <TR><TH>Plan</TH><TH>Payment</TH><TH>Date</TH><TH>Status</TH></TR>
              </THead>
              <TBody>
                {requests.isLoading ? (
                  <TR><TD colSpan={4}>Loading requests...</TD></TR>
                ) : (requests.data?.requests ?? []).length ? (
                  (requests.data?.requests ?? []).map((requestRecord) => (
                    <TR key={requestRecord.requestId}>
                      <TD>{requestRecord.planKey}</TD>
                      <TD>{describePayment(requestRecord)}</TD>
                      <TD>{new Date(requestRecord.requestedAt).toLocaleDateString()}</TD>
                      <TD><Badge className={statusClass(requestRecord.status)}>{requestRecord.status}</Badge></TD>
                    </TR>
                  ))
                ) : (
                  <TR><TD colSpan={4}>No payment requests yet.</TD></TR>
                )}
              </TBody>
            </Table>
            <p className="mt-4 flex items-center gap-2 text-sm text-zinc-400">
              <Send className="h-4 w-4 text-lime-200" /> Approval activates premium access immediately.
            </p>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
