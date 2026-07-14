import { HttpClient } from "./http.js";
import { KeysResource } from "./resources/keys.js";
import { LeadsResource } from "./resources/growth.js";
import { LogsResource, UsageResource, WorkspaceResource } from "./resources/portal.js";
import { WebhooksResource } from "./resources/webhooks.js";

/** Control-plane client (JWT from POST /auth/login). */
export class DeveloperPortal {
  readonly keys: KeysResource;
  readonly logs: LogsResource;
  readonly usage: UsageResource;
  readonly workspace: WorkspaceResource;
  readonly webhooks: WebhooksResource;
  readonly leads: LeadsResource;

  constructor(portalToken: string, config: { baseURL?: string; timeoutMs?: number; fetchImpl?: typeof fetch } = {}) {
    const http = new HttpClient({ apiKey: portalToken, ...config });
    this.keys = new KeysResource(http);
    this.logs = new LogsResource(http);
    this.usage = new UsageResource(http);
    this.workspace = new WorkspaceResource(http);
    this.webhooks = new WebhooksResource(http);
    this.leads = new LeadsResource(http);
  }
}
