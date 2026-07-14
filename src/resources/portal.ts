import type { HttpClient } from "../http.js";

export class LogsResource {
  constructor(private readonly http: HttpClient) {}

  list(params?: { limit?: number; offset?: number; status_code?: number; customer_id?: string; request_id?: string }) {
    const q = new URLSearchParams();
    if (params?.limit) q.set("limit", String(params.limit));
    if (params?.offset) q.set("offset", String(params.offset));
    if (params?.status_code) q.set("status_code", String(params.status_code));
    if (params?.customer_id) q.set("customer_id", params.customer_id);
    if (params?.request_id) q.set("request_id", params.request_id);
    const qs = q.toString();
    return this.http.get<{ items: unknown[]; total: number }>(`/logs${qs ? `?${qs}` : ""}`);
  }

  get(logId: number) {
    return this.http.get<Record<string, unknown>>(`/logs/${logId}`);
  }
}

export class UsageResource {
  constructor(private readonly http: HttpClient) {}

  summary() {
    return this.http.get<Record<string, unknown>>("/usage");
  }

  daily(days = 7) {
    return this.http.get<{ items: unknown[] }>(`/usage/daily?days=${days}`);
  }
}

export class WorkspaceResource {
  constructor(private readonly http: HttpClient) {}

  get() {
    return this.http.get<Record<string, unknown>>("/workspace");
  }

  update(body: Record<string, unknown>) {
    return this.http.patch<Record<string, unknown>>("/workspace", body);
  }
}
