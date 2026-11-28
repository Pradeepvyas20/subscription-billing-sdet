import { randomUUID } from "crypto";
import { AuditEntry, Invoice, PlanCode, Subscription, WebhookEvent } from "../domain/types";
import { SubscriptionStateMachine } from "../domain/SubscriptionStateMachine";
import { InMemoryStore } from "../repositories/InMemoryStore";
import { PaymentProvider } from "../providers/PaymentProvider";

export class BillingService {
  constructor(
    private readonly store: InMemoryStore,
    private readonly provider: PaymentProvider,
    private readonly stateMachine = new SubscriptionStateMachine()
  ) {}

  async createSubscription(input: { customer_id: string; plan: string; payment_method_id: string }) {
    const plan = this.store.plans.get(input.plan);
    if (!plan) throw Object.assign(new Error("Unknown plan"), { status: 400 });
    if (!this.store.customers.has(input.customer_id)) throw Object.assign(new Error("Unknown customer"), { status: 404 });
    if (!input.payment_method_id?.trim()) throw Object.assign(new Error("Payment method is required"), { status: 400 });

    const id = `sub_${randomUUID()}`;
    const subscription: Subscription = {
      id, customerId: input.customer_id, plan: input.plan as PlanCode,
      paymentMethodId: input.payment_method_id,
      status: plan.chargeImmediately ? "past_due" : "trialing",
      createdAt: new Date().toISOString()
    };
    this.store.subscriptions.set(id, subscription);

    if (plan.chargeImmediately) {
      await this.attemptCharge(subscription.id);
    }
    return this.store.findSubscription(id)!;
  }

  getSubscription(id: string) {
    const item = this.store.findSubscription(id);
    if (!item) throw Object.assign(new Error("Subscription not found"), { status: 404 });
    return item;
  }

  cancel(id: string) {
    const sub = this.getSubscription(id);
    if (sub.status === "canceled") throw Object.assign(new Error("Subscription already canceled"), { status: 409 });
    const from = sub.status;
    sub.status = this.stateMachine.transition(from, "canceled");
    sub.canceledAt = new Date().toISOString();
    this.addAudit(sub.id, from, "canceled", "customer_api_cancel");
    return sub;
  }

  async attemptCharge(id: string) {
    const sub = this.getSubscription(id);
    const plan = this.store.plans.get(sub.plan)!;
    const result = await this.provider.charge({
      customerId: sub.customerId, paymentMethodId: sub.paymentMethodId,
      amount: plan.priceCents, currency: "USD", idempotencyKey: `billing_${id}_${this.store.invoicesFor(id).length + 1}`
    });
    const invoiceId = `inv_${randomUUID()}`;
    const status = result.outcome === "success" ? "succeeded" : "failed";
    const invoice: Invoice = {
      id: invoiceId, subscriptionId: id, amount: plan.priceCents, currency: "USD",
      status, providerReference: result.reference, createdAt: new Date().toISOString()
    };
    this.store.invoices.set(invoiceId, invoice);
    const target = result.outcome === "success" ? "active" : "past_due";
    if (sub.status !== "canceled" && sub.status !== target) {
      const from = sub.status;
      if (this.stateMachine.canTransition(from, target)) {
        sub.status = this.stateMachine.transition(from, target);
        this.addAudit(id, from, target, `provider_${result.outcome}`);
      }
    }
    if (result.outcome === "timeout") {
      throw Object.assign(new Error("Payment provider timeout"), { status: 504 });
    }
    return invoice;
  }

  processWebhook(payload: any) {
    const { event_id, type, subscription_id, invoice_id, amount, currency } = payload;
    if (this.store.webhookEvents.has(event_id)) {
      const prior = this.store.webhookEvents.get(event_id)!;
      prior.outcome = "duplicate";
      return { duplicate: true };
    }
    const sub = this.getSubscription(subscription_id);
    const existingInvoice = this.store.invoices.get(invoice_id);
    const event: WebhookEvent = {
      eventId: event_id, subscriptionId: subscription_id, invoiceId: invoice_id,
      type, receivedAt: new Date().toISOString(), outcome: "ignored"
    };
    this.store.webhookEvents.set(event_id, event);

    // Per-invoice terminal outcome prevents late failure from regressing success.
    if (sub.status === "canceled") return { duplicate: false, ignored: true };
    if (existingInvoice?.status === "succeeded" && type === "payment.failed") return { duplicate: false, ignored: true };

    const status = type === "payment.succeeded" ? "succeeded"
      : type === "payment.refunded" ? "refunded" : "failed";
    const invoice: Invoice = {
      id: invoice_id, subscriptionId: subscription_id, amount, currency, status,
      providerReference: `webhook_${event_id}`, createdAt: new Date().toISOString()
    };
    this.store.invoices.set(invoice_id, invoice);

    const target = type === "payment.succeeded" ? "active"
      : type === "payment.failed" ? "past_due" : sub.status;
    if (target !== sub.status && this.stateMachine.canTransition(sub.status, target)) {
      const from = sub.status;
      sub.status = this.stateMachine.transition(from, target);
      this.addAudit(sub.id, from, target, type);
    }
    event.outcome = "processed";
    return { duplicate: false, ignored: false };
  }

  private addAudit(subscriptionId: string, from: any, to: any, reason: string) {
    const entry: AuditEntry = { id: randomUUID(), subscriptionId, from, to, reason, createdAt: new Date().toISOString() };
    this.store.audit.push(entry);
  }
}
