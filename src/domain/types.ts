export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled";
export type PlanCode = "basic" | "pro";
export type PaymentOutcome = "success" | "decline" | "timeout";

export interface Customer {
  id: string;
  email: string;
}

export interface Plan {
  code: PlanCode;
  priceCents: number;
  trialDays: number;
  chargeImmediately: boolean;
}

export interface Subscription {
  id: string;
  customerId: string;
  plan: PlanCode;
  paymentMethodId: string;
  status: SubscriptionStatus;
  createdAt: string;
  canceledAt?: string;
}

export interface Invoice {
  id: string;
  subscriptionId: string;
  amount: number;
  currency: string;
  status: "succeeded" | "failed" | "refunded";
  providerReference: string;
  createdAt: string;
}

export interface WebhookEvent {
  eventId: string;
  subscriptionId: string;
  invoiceId: string;
  type: "payment.succeeded" | "payment.failed" | "payment.refunded";
  receivedAt: string;
  outcome: "processed" | "duplicate" | "ignored";
}

export interface AuditEntry {
  id: string;
  subscriptionId: string;
  from: SubscriptionStatus;
  to: SubscriptionStatus;
  reason: string;
  createdAt: string;
}
