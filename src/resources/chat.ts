import type { HttpClient } from "../http.js";
import type {
  ChatCreateParams,
  ChatResponse,
  ChatVoiceCreateParams,
  ChatVoiceResponse,
  QualifyResponse,
} from "../types.js";

function toUploadBlob(file: Blob | File | ArrayBuffer): Blob | File {
  if (typeof File !== "undefined" && file instanceof File) return file;
  if (typeof Blob !== "undefined" && file instanceof Blob) return file;
  return new Blob([file]);
}

export class ChatResource {
  constructor(private readonly http: HttpClient) {}

  create(params: ChatCreateParams) {
    const { idempotencyKey, ...body } = params;
    const headers = idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined;
    return this.http.post<ChatResponse>("/chat", body, headers);
  }

  qualify(params: ChatCreateParams) {
    return this.http.post<QualifyResponse>("/qualify", params);
  }

  voice(params: ChatVoiceCreateParams) {
    const form = new FormData();
    const blob = toUploadBlob(params.file);
    const filename =
      params.filename ??
      (typeof File !== "undefined" && params.file instanceof File ? params.file.name : "audio.m4a");
    form.append("file", blob, filename);
    form.append("customer_id", params.customer_id);
    if (params.message) form.append("message", params.message);
    form.append("context", JSON.stringify(params.context ?? {}));
    if (params.profile) form.append("profile", JSON.stringify(params.profile));
    if (params.language) form.append("language", params.language);
    if (params.prompt_hint) form.append("prompt_hint", params.prompt_hint);
    if (params.voice) form.append("voice", params.voice);
    form.append("speech_format", params.speech_format ?? "mp3");
    const headers = params.idempotencyKey ? { "Idempotency-Key": params.idempotencyKey } : undefined;
    return this.http.postMultipart<ChatVoiceResponse>("/chat/voice", form, headers);
  }
}
