import express from "express";
import { InMemoryStore } from "../repositories/InMemoryStore";
import { PaymentProvider } from "../providers/PaymentProvider";
import { BillingService } from "../services/BillingService";
import { WebhookSigner } from "../services/WebhookSigner";

export function createApp(store: InMemoryStore, provider: PaymentProvider, secret = "test_webhook_secret") {
  const app = express();
  const signer = new WebhookSigner(secret);
  const service = new BillingService(store, provider);

  app.use(express.json({
    verify: (req: any, _res, buffer) => { req.rawBody = buffer.toString(); }
  }));

  app.post("/subscriptions", async (req, res) => {
    try { res.status(201).json(await service.createSubscription(req.body)); }
    catch (e: any) { res.status(e.status || 400).json({ error: e.message }); }
  });

  app.get("/subscriptions/:id", (req, res) => {
    try {
      const sub = service.getSubscription(req.params.id);
      res.json({ ...sub, invoices: store.invoicesFor(sub.id), events: store.eventsFor(sub.id) });
    } catch (e: any) { res.status(e.status || 404).json({ error: e.message }); }
  });

  app.post("/subscriptions/:id/cancel", (req, res) => {
    try { res.json(service.cancel(req.params.id)); }
    catch (e: any) { res.status(e.status || 400).json({ error: e.message }); }
  });

  app.post("/webhooks/payment-provider", (req: any, res) => {
    const signature = req.header("X-Provider-Signature") || "";
    if (!signer.verify(req.rawBody || "", signature)) return res.status(401).json({ error: "Invalid signature" });
    try {
      const p = req.body;
      if (!p.event_id || !p.type || !p.subscription_id || !p.invoice_id ||
          !["payment.succeeded", "payment.failed", "payment.refunded"].includes(p.type)) {
        return res.status(400).json({ error: "Malformed webhook payload" });
      }
      res.status(200).json(service.processWebhook(p));
    } catch (e: any) { res.status(e.status || 400).json({ error: e.message }); }
  });

  return { app, service, signer };
}
