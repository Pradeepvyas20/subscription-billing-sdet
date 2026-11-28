import { TestContext } from "../fixtures/TestContext";

describe("Persistence invariants", () => {
  test("API-visible state and persisted subscription state agree", async () => {
    const ctx = new TestContext();
    const created = await ctx.api.post("/subscriptions").send({
      customer_id: "cust_001", plan: "pro", payment_method_id: "pm_visa"
    }).expect(201);
    const fetched = await ctx.api.get(`/subscriptions/${created.body.id}`).expect(200);
    expect(fetched.body.status).toBe(ctx.store.findSubscription(created.body.id)?.status);
    expect(fetched.body.plan).toBe("pro");
  });

  test("a subscription is not active without a successful invoice in the immediate-charge flow", async () => {
    const ctx = new TestContext();
    ctx.store.plans.get("pro")!.chargeImmediately = true;
    ctx.provider.nextOutcome = "decline";
    const created = await ctx.api.post("/subscriptions").send({
      customer_id: "cust_001", plan: "pro", payment_method_id: "pm_visa"
    }).expect(201);
    const invoices = ctx.store.invoicesFor(created.body.id);
    expect(created.body.status).toBe("past_due");
    expect(invoices.some(x => x.status === "succeeded")).toBe(false);
  });
});
