export class SalesEngineError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
    public readonly requestId?: string,
  ) {
    super(message);
    this.name = "SalesEngineError";
  }
}

export async function parseApiError(res: Response): Promise<SalesEngineError> {
  let body: Record<string, unknown> = {};
  try {
    body = (await res.json()) as Record<string, unknown>;
  } catch {
    /* ignore */
  }
  const err = (body.error as Record<string, unknown> | undefined) ?? {};
  const detail = body.detail;
  let message = String(err.message ?? res.statusText);
  if (typeof detail === "string") message = detail;
  if (detail && typeof detail === "object" && "message" in detail) {
    message = String((detail as { message?: string }).message ?? message);
  }
  return new SalesEngineError(
    message,
    res.status,
    String(err.code ?? `http_${res.status}`),
    err.request_id ? String(err.request_id) : undefined,
  );
}
