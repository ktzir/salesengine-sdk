import { describe, expect, it } from "vitest";
import { SalesEngineError, parseApiError } from "./errors.js";

function jsonResponse(status: number, body: unknown, statusText = "Error"): Response {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { "Content-Type": "application/json" },
  });
}

describe("errors", () => {
  it("SalesEngineError holds status code and message", () => {
    const err = new SalesEngineError("nope", 401, "unauthorized", "req_1");
    expect(err.name).toBe("SalesEngineError");
    expect(err.message).toBe("nope");
    expect(err.status).toBe(401);
    expect(err.code).toBe("unauthorized");
    expect(err.requestId).toBe("req_1");
  });

  it("parseApiError reads nested error object", async () => {
    const err = await parseApiError(
      jsonResponse(402, {
        error: { message: "Subscribe first", code: "subscription_required", request_id: "r2" },
      }),
    );
    expect(err).toBeInstanceOf(SalesEngineError);
    expect(err.status).toBe(402);
    expect(err.message).toBe("Subscribe first");
    expect(err.code).toBe("subscription_required");
    expect(err.requestId).toBe("r2");
  });

  it("parseApiError prefers string detail", async () => {
    const err = await parseApiError(jsonResponse(400, { detail: "Bad context" }));
    expect(err.message).toBe("Bad context");
    expect(err.code).toBe("http_400");
  });

  it("parseApiError prefers detail.message object", async () => {
    const err = await parseApiError(
      jsonResponse(429, { detail: { message: "Rate limit exceeded", code: "rate_limit_exceeded" } }),
    );
    expect(err.message).toBe("Rate limit exceeded");
  });

  it("parseApiError falls back when body is not JSON", async () => {
    const res = new Response("not-json", { status: 500, statusText: "Internal Server Error" });
    const err = await parseApiError(res);
    expect(err.status).toBe(500);
    expect(err.message).toBe("Internal Server Error");
  });
});
