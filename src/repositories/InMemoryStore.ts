import { AuditEntry, Customer, Invoice, Plan, Subscription, WebhookEvent } from "../domain/types";

/** Repository seam: production persistence can replace this in-memory implementation. */
export class InMemoryStore {
  customers = new Map<string, Customer>();
  plans = new Map<string, Plan>();
  subscriptions = new Map<string, Subscription>();
  invoices = new Map<string, Invoice>();
  webhookEvents = new Map<string, WebhookEvent>();
  audit: AuditEntry[] = [];

  seedDefaults() {
    this.customers.set("cust_001", { id: "cust_001", email: "qa@example.test" });
    this.plans.set("basic", { code: "basic", priceCents: 1900, trialDays: 7, chargeImmediately: false });
    this.plans.set("pro", { code: "pro", priceCents: 4900, trialDays: 14, chargeImmediately: false });
  }

  reset() {
    this.customers.clear(); this.plans.clear(); this.subscriptions.clear();
    this.invoices.clear(); this.webhookEvents.clear(); this.audit = [];
    this.seedDefaults();
  }

  findSubscription(id: string) { return this.subscriptions.get(id); }
  invoicesFor(subscriptionId: string) {
    return [...this.invoices.values()].filter(x => x.subscriptionId === subscriptionId);
  }
  eventsFor(subscriptionId: string) {
    return [...this.webhookEvents.values()].filter(x => x.subscriptionId === subscriptionId);
  }
  auditFor(subscriptionId: string) {
    return this.audit.filter(x => x.subscriptionId === subscriptionId);
  }
}
