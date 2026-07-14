import { parseApiError, SalesEngineError } from "./errors.js";

export interface HttpClientConfig {
  apiKey: string;
  baseURL?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

export class HttpClient {
  private readonly apiKey: string;
  private readonly baseURL: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: HttpClientConfig) {
    this.apiKey = config.apiKey;
    this.baseURL = (config.baseURL ?? "https://salesengine.ktzir.com/api/v1").replace(/\/$/, "");
    this.timeoutMs = config.timeoutMs ?? 60_000;
    this.fetchImpl = config.fetchImpl ?? fetch;
  }

  async post<T>(path: string, body: unknown, extraHeaders?: Record<string, string>): Promise<T> {
    return this.request<T>("POST", path, body, extraHeaders);
  }

  async postMultipart<T>(path: string, form: FormData, extraHeaders?: Record<string, string>): Promise<T> {
    return this.requestMultipart<T>("POST", path, form, extraHeaders);
  }

  async postBinary(
    path: string,
    body: unknown,
    extraHeaders?: Record<string, string>,
  ): Promise<{ data: ArrayBuffer; headers: Headers }> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(`${this.baseURL}${path}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          ...(extraHeaders ?? {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) throw await parseApiError(res);
      return { data: await res.arrayBuffer(), headers: res.headers };
    } catch (err) {
      if (err instanceof SalesEngineError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new SalesEngineError("Request timed out", 408, "timeout");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  async get<T>(path: string): Promise<T> {
    return this.request<T>("GET", path);
  }

  async delete<T>(path: string): Promise<T> {
    return this.request<T>("DELETE", path);
  }

  async patch<T>(path: string, body: unknown): Promise<T> {
    return this.request<T>("PATCH", path, body);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    extraHeaders?: Record<string, string>,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(`${this.baseURL}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          ...(extraHeaders ?? {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
      if (!res.ok) throw await parseApiError(res);
      return (await res.json()) as T;
    } catch (err) {
      if (err instanceof SalesEngineError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new SalesEngineError("Request timed out", 408, "timeout");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }

  private async requestMultipart<T>(
    method: string,
    path: string,
    form: FormData,
    extraHeaders?: Record<string, string>,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(`${this.baseURL}${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          ...(extraHeaders ?? {}),
        },
        body: form,
        signal: controller.signal,
      });
      if (!res.ok) throw await parseApiError(res);
      return (await res.json()) as T;
    } catch (err) {
      if (err instanceof SalesEngineError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new SalesEngineError("Request timed out", 408, "timeout");
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}
