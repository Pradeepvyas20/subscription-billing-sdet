import { TestContext } from "../fixtures/TestContext";
import { WebhookBuilder } from "../../src/domain/builders";

describe("Webhook security, idempotency and ordering", () => {
  let ctx: TestContext;
  let subscriptionId: string;
  beforeEach(async () => {
    ctx = new TestContext();
    const r = await ctx.api.post("/subscriptions").send({ customer_id: "cust_001", plan: "pro", payment_method_id: "pm_visa" });
    subscriptionId = r.body.id;
  });

   function send(payload: any, valid = true) {
    const signed = ctx.sign(payload);
    return ctx.api.post("/webhooks/payment-provider")
      .set("X-Provider-Signature", valid ? signed.signature : "bad-signature")
      .set("Content-Type", "application/json")
      .send(signed.raw);
  }

  test("rejects invalid signature", async () => {
    const payload = new WebhookBuilder().forSubscription(subscriptionId, "inv_a").build();
    await send(payload, false).expect(401);
    expect(ctx.store.webhookEvents.size).toBe(0);
  });

  test("same event delivered twice is processed once", async () => {
    const payload = new WebhookBuilder().withEventId("evt_once").forSubscription(subscriptionId, "inv_once").build();
    await send(payload).expect(200);
    const duplicate = await send(payload).expect(200);
    expect(duplicate.body.duplicate).toBe(true);
    expect(ctx.store.invoices.size).toBe(1);
    expect(ctx.store.webhookEvents.size).toBe(1);
    expect(ctx.store.findSubscription(subscriptionId)?.status).toBe("active");
  });

  test("late failure for already-successful invoice does not regress active", async () => {
    const success = new WebhookBuilder().withEventId("evt_success").withType("payment.succeeded").forSubscription(subscriptionId, "inv_order").build();
    const failure = new WebhookBuilder().withEventId("evt_failure").withType("payment.failed").forSubscription(subscriptionId, "inv_order").build();
    await send(success).expect(200);
    await send(failure).expect(200);
    expect(ctx.store.findSubscription(subscriptionId)?.status).toBe("active");
    expect(ctx.store.invoices.get("inv_order")?.status).toBe("succeeded");
  });

  test("canceled subscription cannot be reactivated by webhook", async () => {
    await ctx.api.post(`/subscriptions/${subscriptionId}/cancel`).expect(200);
    const payload = new WebhookBuilder().withEventId("evt_after_cancel").forSubscription(subscriptionId, "inv_cancel").build();
    await send(payload).expect(200);
    expect(ctx.store.findSubscription(subscriptionId)?.status).toBe("canceled");
  });
});
