import { ChargeRequest, ChargeResult, PaymentProvider } from "./PaymentProvider";

/** Configurable test double. No network calls are made. */
export class FakePaymentProvider implements PaymentProvider {
  readonly calls: ChargeRequest[] = [];
  nextOutcome: ChargeResult["outcome"] = "success";

  async charge(request: ChargeRequest): Promise<ChargeResult> {
    this.calls.push({ ...request });
    const outcome = this.nextOutcome;
    if (outcome === "timeout") return { outcome, reference: "provider-timeout" };
    return { outcome, reference: `fake_${this.calls.length}` };
  }

  reset() {
    this.calls.length = 0;
    this.nextOutcome = "success";
  }
}
