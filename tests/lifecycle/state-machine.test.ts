import { SubscriptionStateMachine } from "../../src/domain/SubscriptionStateMachine";

describe("Subscription state machine", () => {
  const machine = new SubscriptionStateMachine();

  test.each([
    ["trialing", "active"], ["trialing", "past_due"], ["trialing", "canceled"],
    ["active", "past_due"], ["active", "canceled"],
    ["past_due", "active"], ["past_due", "canceled"]
  ] as const)("allows %s -> %s", (from, to) => {
    expect(machine.transition(from, to)).toBe(to);
  });

  test.each([
    ["canceled", "active"], ["canceled", "past_due"], ["active", "trialing"],
    ["trialing", "trialing"]
  ] as const)("rejects %s -> %s", (from, to) => {
    expect(() => machine.transition(from, to)).toThrow("Invalid subscription transition");
  });
});
