import { TestContext } from "../fixtures/TestContext";

describe("Payment provider interaction", () => {
  test("records exact amount, customer, method and idempotency key for a charge", async () => {
    const ctx = new TestContext();
    ctx.store.plans.get("pro")!.chargeImmediately = true;
    ctx.provider.nextOutcome = "success";
    const response = await ctx.api.post("/subscriptions").send({
      customer_id: "cust_001", plan: "pro", payment_method_id: "pm_card_test"
    }).expect(201);

    expect(ctx.provider.calls).toHaveLength(1);
    expect(ctx.provider.calls[0]).toMatchObject({
      customerId: "cust_001", paymentMethodId: "pm_card_test",
      amount: 4900, currency: "USD"
    });
    expect(ctx.provider.calls[0].idempotencyKey).toContain(response.body.id);
    expect(ctx.store.findSubscription(response.body.id)?.status).toBe("active");
  });

  test("declined charge is persisted as failed and subscription becomes past_due", async () => {
    const ctx = new TestContext();
    ctx.store.plans.get("pro")!.chargeImmediately = true;
    ctx.provider.nextOutcome = "decline";
    const response = await ctx.api.post("/subscriptions").send({
      customer_id: "cust_001", plan: "pro", payment_method_id: "pm_card_test"
    }).expect(201);
    expect(response.body.status).toBe("past_due");
    expect([...ctx.store.invoices.values()][0].status).toBe("failed");
    expect(ctx.provider.calls).toHaveLength(1);
  });

  test("timeout is not represented as a successful payment", async () => {
    const ctx = new TestContext();
    ctx.store.plans.get("pro")!.chargeImmediately = true;
    ctx.provider.nextOutcome = "timeout";
    const response = await ctx.api.post("/subscriptions").send({
      customer_id: "cust_001", plan: "pro", payment_method_id: "pm_card_test"
    }).expect(504);
    expect(response.body.error).toContain("timeout");
    expect([...ctx.store.invoices.values()][0].status).toBe("failed");
    expect([...ctx.store.subscriptions.values()][0].status).toBe("past_due");
  });
});
