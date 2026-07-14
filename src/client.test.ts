import { describe, expect, it, vi } from "vitest";
import SalesEngine from "./client.js";
import { DeveloperPortal } from "./portal.js";

function jsonOk(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

describe("SalesEngine client", () => {
  it("chat.create posts /chat and forwards idempotency key", async () => {
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe("https://example.test/api/v1/chat");
      expect(init?.method).toBe("POST");
      const headers = init?.headers as Record<string, string>;
      expect(headers["Idempotency-Key"]).toBe("idem-1");
      const body = JSON.parse(String(init?.body));
      expect(body.message).toBe("hello");
      expect(body.customer_id).toBe("u1");
      expect(body.idempotencyKey).toBeUndefined();
      return jsonOk({
        reply: "hi",
        intent: "general_inquiry",
        stage: "discovery",
        lead_score: 40,
        signals: [],
        suggested_action: null,
        metadata: { answered: true, escalation_needed: false, tone: "sales_friendly", expert: "assistant", request_id: "r1", latency_ms: 10 },
      });
    }) as unknown as typeof fetch;

    const se = new SalesEngine("sk_test_x", {
      baseURL: "https://example.test/api/v1",
      fetchImpl,
    });
    const result = await se.chat.create({
      message: "hello",
      customer_id: "u1",
      context: {},
      idempotencyKey: "idem-1",
    });
    expect(result.reply).toBe("hi");
  });

  it("chat.qualify posts /qualify", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(url.endsWith("/qualify")).toBe(true);
      return jsonOk({
        intent: "purchase_intent",
        stage: "high_intent",
        lead_score: 90,
        signals: ["pricing"],
        suggested_action: null,
        metadata: { answered: true, escalation_needed: false, tone: "sales_friendly", expert: "assistant", request_id: "r2", latency_ms: 8 },
      });
    }) as unknown as typeof fetch;

    const se = new SalesEngine("sk_test_x", { baseURL: "https://example.test/api/v1", fetchImpl });
    const result = await se.chat.qualify({ message: "buy now", customer_id: "u2", context: {} });
    expect(result.lead_score).toBe(90);
  });

  it("chat.voice builds multipart form", async () => {
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url.endsWith("/chat/voice")).toBe(true);
      expect(init?.body).toBeInstanceOf(FormData);
      const form = init?.body as FormData;
      expect(form.get("customer_id")).toBe("u3");
      expect(form.get("context")).toBe("{}");
      expect(form.get("speech_format")).toBe("mp3");
      return jsonOk({
        reply: "ok",
        transcript: "hello",
        transcript_trusted: true,
        intent: "general_inquiry",
        stage: "discovery",
        lead_score: 20,
        signals: [],
        suggested_action: null,
        metadata: { answered: true, escalation_needed: false, tone: "sales_friendly", expert: "assistant", request_id: "r3", latency_ms: 40 },
      });
    }) as unknown as typeof fetch;

    const se = new SalesEngine("sk_test_x", { baseURL: "https://example.test/api/v1", fetchImpl });
    const result = await se.chat.voice({
      file: new Blob(["fake-audio"]),
      filename: "q.m4a",
      customer_id: "u3",
      context: {},
    });
    expect(result.transcript).toBe("hello");
  });

  it("whoami / listActionTypes / deleteCustomerMemory hit data-plane routes", async () => {
    const urls: string[] = [];
    const fetchImpl = vi.fn(async (url: string) => {
      urls.push(url);
      if (url.endsWith("/whoami")) return jsonOk({ organization_id: 9, key_mode: "test" });
      if (url.endsWith("/actions")) return jsonOk({ action_types: [], rule_fields: {} });
      if (url.includes("/customers/")) return jsonOk({ deleted: true });
      return jsonOk({});
    }) as unknown as typeof fetch;

    const se = SalesEngine.create({
      apiKey: "sk_test_x",
      baseURL: "https://example.test/api/v1",
      fetchImpl,
    });
    await se.whoami();
    await se.listActionTypes();
    await se.deleteCustomerMemory("cust_1");
    expect(urls).toEqual([
      "https://example.test/api/v1/whoami",
      "https://example.test/api/v1/actions",
      "https://example.test/api/v1/customers/cust_1/memory",
    ]);
  });

  it("followUps.schedule and templates.get use growth routes", async () => {
    const urls: string[] = [];
    const fetchImpl = vi.fn(async (url: string) => {
      urls.push(url);
      if (url.includes("/follow_up")) {
        return jsonOk({
          follow_up_id: 1,
          scheduled_at: "2026-01-01T00:00:00Z",
          draft_message: "ping",
          metadata: { answered: true, escalation_needed: false, tone: "sales_friendly", expert: "assistant", request_id: "r4", latency_ms: 5 },
        });
      }
      return jsonOk({ example_request: {} });
    }) as unknown as typeof fetch;

    const se = new SalesEngine("sk_test_x", { baseURL: "https://example.test/api/v1", fetchImpl });
    await se.followUps.schedule({ customer_id: "u1", schedule_in_hours: 24, context: {} });
    await se.templates.get("clinic");
    await se.templates.listPresets();
    expect(urls[0]).toContain("/follow_up");
    expect(urls[1]).toContain("/profile/templates?industry=clinic");
    expect(urls[2]).toContain("/profile/templates/presets");
  });
});

describe("AudioResource", () => {
  it("transcribe posts multipart to /audio/transcribe", async () => {
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url.endsWith("/audio/transcribe")).toBe(true);
      const form = init?.body as FormData;
      expect(form.get("customer_id")).toBe("u9");
      return jsonOk({
        text: "spoken",
        metadata: { do_not_use_for_chat: false },
      });
    }) as unknown as typeof fetch;

    const se = new SalesEngine("sk_test_x", { baseURL: "https://example.test/api/v1", fetchImpl });
    const out = await se.audio.transcribe({
      file: new Blob(["audio"]),
      customer_id: "u9",
    });
    expect(out.text).toBe("spoken");
  });

  it("speech returns audio buffer and mime", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(new Uint8Array([9, 9]).buffer, {
          status: 200,
          headers: { "X-Audio-Format": "wav" },
        }),
    ) as unknown as typeof fetch;

    const se = new SalesEngine("sk_test_x", { baseURL: "https://example.test/api/v1", fetchImpl });
    const out = await se.audio.speech({ text: "Hello", format: "wav" });
    expect(out.format).toBe("wav");
    expect(out.mime).toBe("audio/wav");
    expect(out.audio.byteLength).toBe(2);
  });
});

describe("DeveloperPortal", () => {
  it("exposes control-plane resources with JWT auth", async () => {
    const calls: Array<{ url: string; method?: string }> = [];
    const fetchImpl = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url, method: init?.method });
      const headers = init?.headers as Record<string, string>;
      expect(headers.Authorization).toBe("Bearer portal.jwt.token");
      if (url.endsWith("/keys") && init?.method === "POST") return jsonOk({ secret: "sk_live_new" });
      if (url.endsWith("/keys")) return jsonOk([{ id: 1 }]);
      if (url.includes("/logs")) return jsonOk({ items: [], total: 0 });
      if (url.endsWith("/usage")) return jsonOk({ requests: 10 });
      if (url.endsWith("/workspace") && init?.method === "PATCH") return jsonOk({ name: "updated" });
      if (url.endsWith("/workspace")) return jsonOk({ name: "demo" });
      if (url.endsWith("/webhooks") && init?.method === "POST") return jsonOk({ secret: "whsec" });
      if (url.endsWith("/webhooks")) return jsonOk([]);
      if (url.includes("/leads")) return jsonOk({ items: [], limit: 50 });
      return jsonOk({ ok: true });
    }) as unknown as typeof fetch;

    const portal = new DeveloperPortal("portal.jwt.token", {
      baseURL: "https://example.test/api/v1",
      fetchImpl,
    });

    await portal.keys.list();
    const created = await portal.keys.create({ name: "prod", mode: "live" });
    expect(created.secret).toBe("sk_live_new");
    await portal.keys.revoke(1);
    await portal.logs.list({ limit: 10, customer_id: "c1" });
    await portal.logs.get(5);
    await portal.usage.summary();
    await portal.usage.daily(3);
    await portal.workspace.get();
    await portal.workspace.update({ name: "updated" });
    await portal.webhooks.list();
    await portal.webhooks.create({ url: "https://hooks.example/se", events: ["chat.completed"] });
    await portal.webhooks.test(2);
    await portal.webhooks.listDeliveries(20);
    await portal.webhooks.retryDelivery(9);
    await portal.webhooks.revoke(2);
    await portal.leads.list(25);

    expect(calls.some((c) => c.url.endsWith("/keys") && c.method === "GET")).toBe(true);
    expect(calls.some((c) => c.url.includes("/logs?limit=10"))).toBe(true);
    expect(calls.some((c) => c.url.includes("/usage/daily?days=3"))).toBe(true);
    expect(calls.some((c) => c.url.includes("/leads?limit=25"))).toBe(true);
  });
});
