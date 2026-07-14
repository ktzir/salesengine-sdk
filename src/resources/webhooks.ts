import type { HttpClient } from "../http.js";

export class WebhooksResource {
  constructor(private readonly http: HttpClient) {}

  list() {
    return this.http.get<unknown[]>("/webhooks");
  }

  create(body: { url: string; events: string[] }) {
    return this.http.post<{ secret?: string }>("/webhooks", body);
  }

  revoke(webhookId: number) {
    return this.http.delete<{ revoked: boolean }>(`/webhooks/${webhookId}`);
  }

  test(webhookId: number) {
    return this.http.post<{ success: boolean }>(`/webhooks/${webhookId}/test`, {});
  }

  listDeliveries(limit = 50) {
    return this.http.get<unknown[]>(`/webhooks/deliveries?limit=${limit}`);
  }

  retryDelivery(deliveryId: number) {
    return this.http.post<{ success: boolean }>(`/webhooks/deliveries/${deliveryId}/retry`, {});
  }
}
