import type { HttpClient } from "../http.js";
import type {
  SpeechCreateParams,
  SpeechCreateResult,
  TranscribeParams,
  TranscribeResponse,
} from "../types.js";

function toUploadBlob(file: Blob | File | ArrayBuffer): Blob | File {
  if (typeof File !== "undefined" && file instanceof File) return file;
  if (typeof Blob !== "undefined" && file instanceof Blob) return file;
  return new Blob([file]);
}

export class AudioResource {
  constructor(private readonly http: HttpClient) {}

  transcribe(params: TranscribeParams) {
    const form = new FormData();
    const blob = toUploadBlob(params.file);
    const filename =
      params.filename ??
      (typeof File !== "undefined" && params.file instanceof File ? params.file.name : "audio.m4a");
    form.append("file", blob, filename);
    if (params.language) form.append("language", params.language);
    if (params.prompt_hint) form.append("prompt_hint", params.prompt_hint);
    if (params.customer_id) form.append("customer_id", params.customer_id);
    return this.http.postMultipart<TranscribeResponse>("/audio/transcribe", form);
  }

  async speech(params: SpeechCreateParams): Promise<SpeechCreateResult> {
    const { data, headers } = await this.http.postBinary("/audio/speech", {
      text: params.text,
      voice: params.voice ?? null,
      format: params.format ?? "mp3",
      speed: params.speed ?? 1,
    });
    const format =
      headers.get("x-audio-format") ?? params.format ?? "mp3";
    const mime =
      format === "wav"
        ? "audio/wav"
        : format === "opus"
          ? "audio/opus"
          : format === "aac"
            ? "audio/aac"
            : format === "flac"
              ? "audio/flac"
              : "audio/mpeg";
    return { audio: data, format, mime };
  }
}
