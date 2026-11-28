# Subscription & Billing SDET Assignment

A runnable TypeScript automation project demonstrating API validation, lifecycle state-machine checks, persistence assertions, signed webhooks and a mock payment provider.

## Prerequisites
- Node.js 20+ (18+ should also work)
- npm

## Setup
```bash
npm install
```

## Run all tests
```bash
npm test
```

## Coverage
```bash
npm run test:coverage
```

## TypeScript build
```bash
npm run build
```

## Run the sample API
```bash
npm run dev
```
The API listens on `http://localhost:3000`.

## Example requests
Create:
```bash
curl -X POST http://localhost:3000/subscriptions \
  -H 'Content-Type: application/json' \
  -d '{"customer_id":"cust_001","plan":"pro","payment_method_id":"pm_test_visa_4242"}'
```

Retrieve:
```bash
curl http://localhost:3000/subscriptions/SUBSCRIPTION_ID
```

Cancel:
```bash
curl -X POST http://localhost:3000/subscriptions/SUBSCRIPTION_ID/cancel
```

## Project map
- `src/domain`: types, lifecycle state machine and builders
- `src/api`: Express routes
- `src/services`: billing orchestration and webhook signature logic
- `src/providers`: provider interface and fake provider
- `src/repositories`: in-memory repository
- `tests`: API, lifecycle, webhook, provider and persistence tests
- `docs/TEST_STRATEGY.md`: assumptions, coverage, patterns, contracts and limitations

## Important assignment note
The assignment permits a minimal service fixture when no existing service is supplied. This project uses that option. It is an executable demonstration of test architecture, not a production-ready billing implementation. Review the limitations in `docs/TEST_STRATEGY.md` and be prepared to explain them.

## Suggested Red / Blue / Green workflow
1. Pick one invariant and write its failing test.
2. Implement the minimum fixture/service behavior.
3. Refactor into the state machine, builders, provider interface and repository seam.
4. Re-run the full suite after each refactor.

## Before submitting
- Run `npm install`, `npm run build`, `npm test`, and `npm run test:coverage`.
- Inspect the test output; do not claim tests passed unless they passed locally.
- Add screenshots or a pasted terminal summary to your PR if requested.
- Replace any assumptions that differ from the evaluator's expected contract.
- Include the responsible AI disclosure below, edited to accurately describe your actual use.

## Responsible AI usage (edit before submission)
AI assistance was used to help outline the project structure, draft documentation and generate an initial implementation/test scaffold. I reviewed the domain assumptions, inspected the code, ran the test/build commands, and corrected issues found during validation. The final submission reflects my understanding of the lifecycle, idempotency, provider mocking and persistence tradeoffs. Update this statement to match the work you personally performed; do not claim validation you did not complete.
