import type { HttpClient } from "../http.js";
import type { components } from "../generated/types.js";

export type ChatResponse = components["schemas"]["ChatResponse"];
export type QualifyResponse = components["schemas"]["QualifyResponse"];
export type FollowUpResponse = components["schemas"]["FollowUpResponse"];
export type WhoAmIResponse = components["schemas"]["WhoAmIResponse"];
export type DeveloperContext = components["schemas"]["DeveloperContext"];

export type ChatCreateParams = {
  message: string;
  customer_id: string;
  profile?: components["schemas"]["IndustryProfile"] | null;
  context?: DeveloperContext;
  idempotencyKey?: string;
};

export type FollowUpCreateParams = {
  customer_id: string;
  message?: string | null;
  profile?: components["schemas"]["IndustryProfile"] | null;
  context?: DeveloperContext;
  schedule_in_hours?: number;
};

export type LeadItem = {
  customer_id: string;
  intent: string | null;
  stage: string | null;
  created_at: string;
};

export class TemplatesResource {
  constructor(private readonly http: HttpClient) {}

  get(industry = "general") {
    return this.http.get<Record<string, unknown>>(`/profile/templates?industry=${encodeURIComponent(industry)}`);
  }

  listPresets() {
    return this.http.get<{ items: Array<{ id: string; label: string; description: string }> }>(
      "/profile/templates/presets",
    );
  }
}

export class FollowUpsResource {
  constructor(private readonly http: HttpClient) {}

  schedule(params: FollowUpCreateParams) {
    return this.http.post<FollowUpResponse>("/follow_up", params);
  }
}

export class LeadsResource {
  constructor(private readonly http: HttpClient) {}

  list(limit = 50) {
    return this.http.get<{ items: LeadItem[]; limit: number }>(`/leads?limit=${limit}`);
  }
}
