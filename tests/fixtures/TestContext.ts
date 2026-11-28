import request from "supertest";
import { createApp } from "../../src/api/app";
import { InMemoryStore } from "../../src/repositories/InMemoryStore";
import { FakePaymentProvider } from "../../src/providers/FakePaymentProvider";

export class TestContext {
  readonly store = new InMemoryStore();
  readonly provider = new FakePaymentProvider();
  readonly secret = "test_webhook_secret";
  readonly server = createApp(this.store, this.provider, this.secret);
  readonly api = request(this.server.app);

  constructor() { this.store.seedDefaults(); }

  sign(payload: unknown) {
    const raw = JSON.stringify(payload);
    return { raw, signature: this.server.signer.sign(raw) };
  }
}
