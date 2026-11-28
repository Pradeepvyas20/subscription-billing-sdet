# Test Strategy — Subscription & Billing Service

## 1. Objective
Validate the API contract, subscription lifecycle, persisted billing records, webhook security/idempotency, and external payment-provider interactions. The emphasis is correctness of a stateful workflow rather than CRUD breadth.

## 2. Assumptions
- The assignment does not supply a production service, so this repository includes a minimal Express fixture to make the automation executable.
- `basic` costs USD 19.00 and has a 7-day trial; `pro` costs USD 49.00 and has a 14-day trial.
- Both plans start in `trialing` by default. `chargeImmediately` can be enabled in a test to exercise immediate billing.
- Customer `cust_001` is seeded for tests.
- A payment decline or timeout is represented as a failed invoice and `past_due`.
- Cancellation is terminal and cannot be reversed.
- Webhook event IDs are unique provider identifiers. Re-delivery of an event ID is idempotent.
- For a single invoice, a persisted successful payment takes precedence over a later failure event.

## 3. Scope
### In scope
- POST/GET/cancel subscription API behavior.
- Request validation for plan, customer and payment method.
- State transition table and invalid transition rejection.
- Signed webhook validation, duplicate event delivery and out-of-order success/failure.
- Payment provider success, decline and timeout through a fake adapter.
- Subscription, invoice, webhook-event and audit persistence.
- End-to-end API-to-service-to-store/provider behavior.

### Out of scope
- Real provider network integration, real database durability, taxes, proration, refunds accounting, multi-currency, notification delivery, load testing and production authentication.
- Trial-expiry scheduler and recurring billing scheduler are not implemented; transitions are driven by explicit API/provider/webhook triggers.

## 4. Test levels
| Level | Tests | Purpose |
|---|---|---|
| Unit | State-machine tests | Prove legal and illegal transitions |
| API/contract | `tests/api` | Validate status codes and response shape |
| Integration | `tests/provider`, `tests/webhooks` | Verify service and dependency seams |
| Persistence | `tests/database` | Compare API state to repository state |
| E2E | API tests through Express/Supertest | Exercise request-to-side-effect workflow |

## 5. Real vs test double
- Real in this fixture: Express routing/middleware, service rules, state machine, HMAC signature verification, in-memory repository behavior.
- Test double: `FakePaymentProvider`, which records exact charge arguments and can return success/decline/timeout.
- Simulated: provider webhook delivery, with test-generated HMAC signatures.
- Persistence is an in-memory repository, not a durable database. Replace the repository adapter with SQLite/PostgreSQL for production integration confidence.

## 6. OOP and patterns
- State machine / State-table: `SubscriptionStateMachine` centralizes legal transitions and blocks terminal-state reactivation.
- Builder: `SubscriptionRequestBuilder` and `WebhookBuilder` make scenario intent readable and reduce repetitive payload setup.
- Strategy/Adapter + Dependency Injection: `PaymentProvider` interface separates billing logic from provider implementation; `FakePaymentProvider` is injected in tests.
- Repository: `InMemoryStore` centralizes persistence access and can be replaced without rewriting scenario intent.
- Fixture: `TestContext` creates an isolated store, provider, app and signed webhook helper per test.

## 7. API contract
- `POST /subscriptions` — 201 on creation; 400 unknown plan/missing payment method; 404 unknown customer.
- `GET /subscriptions/:id` — 200 with subscription, invoices and webhook events; 404 unknown subscription.
- `POST /subscriptions/:id/cancel` — 200 when canceled; 409 if already canceled.
- `POST /webhooks/payment-provider` — 200 valid event; 401 invalid HMAC; 400 malformed payload.

## 8. Persistence entities and invariants
- `subscriptions`: current status, plan, customer, payment method and timestamps.
- `invoices`: amount, currency, outcome and provider reference.
- `webhookEvents`: event ID, subscription/invoice IDs, type and processing outcome.
- `audit`: from/to status, reason and timestamp.
- Invariants tested: canceled is terminal; duplicate event IDs do not add invoices; success is not regressed by late failure for same invoice; API state equals persisted subscription; declined charge does not create a successful invoice.

## 9. Webhook strategy
The test serializes the exact payload to JSON, signs the raw body using HMAC-SHA256 and posts it with `X-Provider-Signature`. A malformed signature must fail before persistence. The event ID map is the idempotency key. The invoice ID is used to protect successful invoice outcomes against late failure delivery.

## 10. Test data isolation
Every test creates a fresh `TestContext`, which seeds only the known customer and plans. Maps are in-memory and scoped to the test instance; no stale rows leak between tests.

## 11. Reliability risks and limitations
- The in-memory store does not prove SQL constraints, transaction isolation or crash recovery.
- Current webhook processing is sequential; concurrent duplicate delivery requires an atomic database uniqueness constraint/transaction and a concurrency test.
- Refund handling records a refunded invoice but does not implement a full refund lifecycle or ledger.
- Provider timeout behavior is simplified as a known timeout result. A production system must distinguish unknown payment outcome from a confirmed decline and reconcile by provider reference.
- A production implementation should verify raw-body signatures before JSON parsing, persist idempotency key atomically, and use an outbox for notifications.
- Trial end/retry scheduling and plan-change/proration behavior are not implemented in this focused fixture.

## 12. Red / Blue / Green approach
- Red: write a failing test for a business invariant first (duplicate webhook, terminal cancellation, late failure).
- Blue: implement the smallest state-machine/service/repository behavior to pass.
- Green: extract builders, fixture and repository seam; retain behavior with the suite green.
