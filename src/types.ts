import type { components } from "./generated/types.js";

export type ChatResponse = components["schemas"]["ChatResponse"];
export type ChatVoiceResponse = components["schemas"]["ChatVoiceResponse"];
export type TranscribeResponse = components["schemas"]["TranscribeResponse"];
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

export type ChatVoiceCreateParams = {
  file: Blob | File | ArrayBuffer;
  filename?: string;
  customer_id: string;
  message?: string;
  profile?: components["schemas"]["IndustryProfile"] | null;
  context?: DeveloperContext;
  language?: string;
  prompt_hint?: string;
  voice?: string;
  speech_format?: string;
  idempotencyKey?: string;
};

export type TranscribeParams = {
  file: Blob | File | ArrayBuffer;
  filename?: string;
  language?: string;
  prompt_hint?: string;
  customer_id?: string;
};

export type SpeechCreateParams = {
  text: string;
  voice?: string;
  format?: string;
  speed?: number;
};

export type SpeechCreateResult = {
  audio: ArrayBuffer;
  format: string;
  mime: string;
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
