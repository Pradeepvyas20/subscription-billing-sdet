import { TestContext } from "../fixtures/TestContext";
import { SubscriptionRequestBuilder } from "../builders/SubscriptionRequestBuilder";

describe("Subscription API contract", () => {
  let ctx: TestContext;
  beforeEach(() => { ctx = new TestContext(); });

  test("creates trialing subscription and persists it", async () => {
    const body = new SubscriptionRequestBuilder().build();
    const response = await ctx.api.post("/subscriptions").send(body).expect(201);
    expect(response.body.status).toBe("trialing");
    expect(ctx.store.findSubscription(response.body.id)?.plan).toBe("pro");
    expect(ctx.provider.calls).toHaveLength(0);
  });

  test("rejects unknown plan without persistence or provider call", async () => {
    const response = await ctx.api.post("/subscriptions").send({ customer_id: "cust_001", plan: "gold", payment_method_id: "pm_1" }).expect(400);
    expect(response.body.error).toBe("Unknown plan");
    expect(ctx.store.subscriptions.size).toBe(0);
    expect(ctx.provider.calls).toHaveLength(0);
  });

  test("rejects unknown customer", async () => {
    await ctx.api.post("/subscriptions").send({ customer_id: "missing", plan: "pro", payment_method_id: "pm_1" }).expect(404);
    expect(ctx.store.subscriptions.size).toBe(0);
  });

  test("gets subscription and cancels it", async () => {
    const created = await ctx.api.post("/subscriptions").send(new SubscriptionRequestBuilder().build()).expect(201);
    await ctx.api.get(`/subscriptions/${created.body.id}`).expect(200);
    const canceled = await ctx.api.post(`/subscriptions/${created.body.id}/cancel`).expect(200);
    expect(canceled.body.status).toBe("canceled");
    expect(ctx.store.auditFor(created.body.id)).toHaveLength(1);
    await ctx.api.post(`/subscriptions/${created.body.id}/cancel`).expect(409);
  });
});
