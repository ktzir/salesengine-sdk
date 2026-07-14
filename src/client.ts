import { HttpClient, type HttpClientConfig } from "./http.js";
import { AudioResource } from "./resources/audio.js";
import { ChatResource } from "./resources/chat.js";
import { FollowUpsResource, TemplatesResource } from "./resources/growth.js";
import type { WhoAmIResponse } from "./types.js";
import type { components } from "./generated/types.js";

export interface SalesEngineConfig extends Omit<HttpClientConfig, "apiKey"> {}

export class SalesEngine {
  readonly chat: ChatResource;
  readonly audio: AudioResource;
  readonly templates: TemplatesResource;
  readonly followUps: FollowUpsResource;
  private readonly http: HttpClient;

  constructor(apiKey: string, config: SalesEngineConfig = {}) {
    this.http = new HttpClient({ apiKey, ...config });
    this.chat = new ChatResource(this.http);
    this.audio = new AudioResource(this.http);
    this.templates = new TemplatesResource(this.http);
    this.followUps = new FollowUpsResource(this.http);
  }

  whoami() {
    return this.http.get<WhoAmIResponse>("/whoami");
  }

  listActionTypes() {
    return this.http.get<components["schemas"]["ActionsCatalogResponse"]>("/actions");
  }

  deleteCustomerMemory(customerId: string) {
    return this.http.delete<{ deleted: boolean }>(`/customers/${encodeURIComponent(customerId)}/memory`);
  }

  static create(config: HttpClientConfig) {
    return new SalesEngine(config.apiKey, config);
  }
}

export default SalesEngine;
