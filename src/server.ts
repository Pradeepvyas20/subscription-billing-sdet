import { createApp } from "./api/app";
import { InMemoryStore } from "./repositories/InMemoryStore";
import { FakePaymentProvider } from "./providers/FakePaymentProvider";

const store = new InMemoryStore();
store.seedDefaults();
const provider = new FakePaymentProvider();
const { app } = createApp(store, provider);
const port = Number(process.env.PORT || 3000);
app.listen(port, () => console.log(`Subscription API listening on ${port}`));
