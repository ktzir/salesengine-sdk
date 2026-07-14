import { createHmac, timingSafeEqual } from "node:crypto";

export const WEBHOOK_SIGNATURE_HEADER = "X-SalesEngine-Signature";

export class WebhookSignatureError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WebhookSignatureError";
  }
}

/** Verify SalesEngine webhook HMAC-SHA256 signature (hex digest). */
export function verifyWebhookSignature(
  payload: string | Buffer,
  signatureHeader: string,
  secret: string,
): boolean {
  const body = typeof payload === "string" ? Buffer.from(payload, "utf8") : payload;
  const expected = createHmac("sha256", secret).update(body).digest("hex");
  let provided = (signatureHeader || "").trim();
  if (provided.startsWith("sha256=")) provided = provided.slice(7);
  if (!provided || provided.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(provided, "utf8"), Buffer.from(expected, "utf8"));
  } catch {
    return false;
  }
}

/** Parse and verify webhook JSON; throws WebhookSignatureError on bad signature. */
export function constructWebhookEvent<T = Record<string, unknown>>(
  payload: string | Buffer,
  signatureHeader: string,
  secret: string,
): T {
  if (!verifyWebhookSignature(payload, signatureHeader, secret)) {
    throw new WebhookSignatureError("Invalid webhook signature");
  }
  const raw = typeof payload === "string" ? payload : payload.toString("utf8");
  return JSON.parse(raw) as T;
}
