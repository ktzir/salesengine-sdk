import type { HttpClient } from "../http.js";

export class KeysResource {
  constructor(private readonly http: HttpClient) {}

  list() {
    return this.http.get<unknown[]>("/keys");
  }

  create(body: { name: string; mode?: "live" }) {
    return this.http.post<{ secret: string }>("/keys", body);
  }

  revoke(keyId: number) {
    return this.http.delete<{ revoked: boolean }>(`/keys/${keyId}`);
  }
}
