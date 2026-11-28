import crypto from "crypto";

export class WebhookSigner {
  constructor(private readonly secret: string) {}

  sign(rawBody: string): string {
    return crypto.createHmac("sha256", this.secret).update(rawBody).digest("hex");
  }

  verify(rawBody: string, signature: string): boolean {
    const expected = Buffer.from(this.sign(rawBody), "hex");
    let received: Buffer;
    try { received = Buffer.from(signature, "hex"); } catch { return false; }
    return expected.length === received.length && crypto.timingSafeEqual(expected, received);
  }
}
