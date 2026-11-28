import { SubscriptionStatus } from "./types";

/**
 * State-machine representation: all status changes pass through this transition table.
 * Terminal cancellation cannot be reversed by any API or webhook event.
 */
export class SubscriptionStateMachine {
  private readonly transitions: Record<SubscriptionStatus, SubscriptionStatus[]> = {
    trialing: ["active", "past_due", "canceled"],
    active: ["past_due", "canceled"],
    past_due: ["active", "canceled"],
    canceled: []
  };

  canTransition(from: SubscriptionStatus, to: SubscriptionStatus): boolean {
    return this.transitions[from].includes(to);
  }

  transition(from: SubscriptionStatus, to: SubscriptionStatus): SubscriptionStatus {
    if (!this.canTransition(from, to)) {
      throw new Error(`Invalid subscription transition: ${from} -> ${to}`);
    }
    return to;
  }
}
