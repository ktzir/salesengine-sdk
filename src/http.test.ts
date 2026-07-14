import { describe, expect, it, vi } from "vitest";
import { SalesEngineError } from "./errors.js";
import { HttpClient } from "./http.js";

function jsonOk(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("HttpClient", () => {
  it("defaults baseURL and strips trailing slash", async () => {
    const fetchImpl = vi.fn(async (url: string) => {
      expect(url).toBe("https://salesengine.ktzir.com/api/v1/whoami");
      return jsonOk({ organization_id: 1 });
    }) as unknown as typeof fetch;

    const http = new HttpClient({
      apiKey: "sk_test_x",
      baseURL: "https://salesengine.ktzir.com/api/v1/",
      fetchImpl,
    });
    const out = await http.get<{ organization_id: number }>("/whoami");
    expect(out.organization_id).toBe(1);
  });

  it("sends Authorization and JSON body on POST", async () => {
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(init?.method).toBe("POST");
      expect((init?.headers as Record<string, string>).Authorization).toBe("Bearer sk_live_abc");
      expect(init?.body).toBe(JSON.stringify({ message: "hi", customer_id: "u1" }));
      return jsonOk({ reply: "hello" });
    }) as unknown as typeof fetch;

    const http = new HttpClient({ apiKey: "sk_live_abc", fetchImpl });
    const out = await http.post<{ reply: string }>("/chat", { message: "hi", customer_id: "u1" });
    expect(out.reply).toBe("hello");
  });

  it("forwards extra headers (idempotency)", async () => {
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      expect(headers["Idempotency-Key"]).toBe("key-1");
      return jsonOk({ ok: true });
    }) as unknown as typeof fetch;

    const http = new HttpClient({ apiKey: "sk_test_x", fetchImpl });
    await http.post("/chat", { message: "hi", customer_id: "u1" }, { "Idempotency-Key": "key-1" });
  });

  it("throws SalesEngineError on non-2xx", async () => {
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { message: "bad key", code: "unauthorized" } }), {
          status: 401,
          statusText: "Unauthorized",
          headers: { "Content-Type": "application/json" },
        }),
    ) as unknown as typeof fetch;

    const http = new HttpClient({ apiKey: "sk_bad", fetchImpl });
    await expect(http.get("/whoami")).rejects.toMatchObject({
      name: "SalesEngineError",
      status: 401,
      code: "unauthorized",
      message: "bad key",
    } satisfies Partial<SalesEngineError>);
  });

  it("maps AbortError to timeout SalesEngineError", async () => {
    const fetchImpl = vi.fn(async () => {
      const err = new Error("aborted");
      err.name = "AbortError";
      throw err;
    }) as unknown as typeof fetch;

    const http = new HttpClient({ apiKey: "sk_test_x", fetchImpl, timeoutMs: 5 });
    await expect(http.get("/whoami")).rejects.toMatchObject({
      status: 408,
      code: "timeout",
      message: "Request timed out",
    });
  });

  it("postBinary returns ArrayBuffer and headers", async () => {
    const bytes = new Uint8Array([1, 2, 3]).buffer;
    const fetchImpl = vi.fn(
      async () =>
        new Response(bytes, {
          status: 200,
          headers: { "X-Audio-Format": "mp3", "Content-Type": "audio/mpeg" },
        }),
    ) as unknown as typeof fetch;

    const http = new HttpClient({ apiKey: "sk_test_x", fetchImpl });
    const { data, headers } = await http.postBinary("/audio/speech", { text: "hi" });
    expect(headers.get("x-audio-format")).toBe("mp3");
    expect(data.byteLength).toBe(3);
  });

  it("postMultipart sends FormData without forcing JSON content-type", async () => {
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      expect(headers.Authorization).toBe("Bearer sk_test_x");
      expect(headers["Content-Type"]).toBeUndefined();
      expect(init?.body).toBeInstanceOf(FormData);
      return jsonOk({ text: "hello" });
    }) as unknown as typeof fetch;

    const http = new HttpClient({ apiKey: "sk_test_x", fetchImpl });
    const form = new FormData();
    form.append("file", new Blob(["audio"]), "a.m4a");
    const out = await http.postMultipart<{ text: string }>("/audio/transcribe", form);
    expect(out.text).toBe("hello");
  });

  it("delete and patch hit the right methods", async () => {
    const methods: string[] = [];
    const fetchImpl = vi.fn(async (_url: string, init?: RequestInit) => {
      methods.push(String(init?.method));
      return jsonOk({ ok: true });
    }) as unknown as typeof fetch;

    const http = new HttpClient({ apiKey: "sk_test_x", fetchImpl });
    await http.delete("/keys/1");
    await http.patch("/workspace", { name: "demo" });
    expect(methods).toEqual(["DELETE", "PATCH"]);
  });
});
