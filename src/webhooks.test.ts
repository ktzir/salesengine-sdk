import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  WEBHOOK_SIGNATURE_HEADER,
  WebhookSignatureError,
  constructWebhookEvent,
  verifyWebhookSignature,
} from "./webhooks.js";

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("hex");
}

describe("webhooks", () => {
  const secret = "test_secret_123456789012";
  const body = '{"type":"chat.completed","data":{"ok":true}}';

  it("verifyWebhookSignature validates sha256= HMAC", () => {
    const sig = sign(body, secret);
    expect(verifyWebhookSignature(body, `sha256=${sig}`, secret)).toBe(true);
  });

  it("verifyWebhookSignature accepts raw hex without sha256= prefix", () => {
    const sig = sign(body, secret);
    expect(verifyWebhookSignature(body, sig, secret)).toBe(true);
  });

  it("verifyWebhookSignature accepts Buffer payloads", () => {
    const sig = sign(body, secret);
    expect(verifyWebhookSignature(Buffer.from(body, "utf8"), `sha256=${sig}`, secret)).toBe(true);
  });

  it("verifyWebhookSignature rejects wrong secret", () => {
    const sig = sign(body, secret);
    expect(verifyWebhookSignature(body, `sha256=${sig}`, "wrong_secret_xxxxxxxxxxxxxx")).toBe(false);
  });

  it("verifyWebhookSignature rejects empty or short signatures", () => {
    expect(verifyWebhookSignature(body, "", secret)).toBe(false);
    expect(verifyWebhookSignature(body, "sha256=ab", secret)).toBe(false);
  });

  it("constructWebhookEvent returns parsed JSON on valid signature", () => {
    const sig = sign(body, secret);
    const event = constructWebhookEvent<{ type: string; data: { ok: boolean } }>(
      body,
      `sha256=${sig}`,
      secret,
    );
    expect(event.type).toBe("chat.completed");
    expect(event.data.ok).toBe(true);
  });

  it("constructWebhookEvent throws WebhookSignatureError on bad signature", () => {
    expect(() => constructWebhookEvent(body, "sha256=deadbeef", secret)).toThrow(WebhookSignatureError);
  });

  it("exports WEBHOOK_SIGNATURE_HEADER", () => {
    expect(WEBHOOK_SIGNATURE_HEADER).toBe("X-SalesEngine-Signature");
  });
});
