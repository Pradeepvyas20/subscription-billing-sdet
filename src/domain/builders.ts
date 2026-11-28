import { PlanCode } from "./types";

export class SubscriptionRequestBuilder {
  private data = {
    customer_id: "cust_001",
    plan: "pro" as PlanCode,
    payment_method_id: "pm_test_visa_4242"
  };

  withCustomer(id: string) { this.data.customer_id = id; return this; }
  withPlan(plan: PlanCode) { this.data.plan = plan; return this; }
  withPaymentMethod(id: string) { this.data.payment_method_id = id; return this; }
  build() { return { ...this.data }; }
}

export class WebhookBuilder {
  private data = {
    event_id: `evt_${Date.now()}_${Math.random().toString(16).slice(2)}`,
    type: "payment.succeeded" as "payment.succeeded" | "payment.failed" | "payment.refunded",
    subscription_id: "sub_001",
    invoice_id: "inv_001",
    amount: 4900,
    currency: "USD"
  };

  withEventId(id: string) { this.data.event_id = id; return this; }
  withType(type: typeof this.data.type) { this.data.type = type; return this; }
  forSubscription(subscriptionId: string, invoiceId = "inv_001") {
    this.data.subscription_id = subscriptionId;
    this.data.invoice_id = invoiceId;
    return this;
  }
  withAmount(amount: number) { this.data.amount = amount; return this; }
  build() { return { ...this.data }; }
}
