import { NextResponse } from "next/server";

const WINDOW_MS = 10 * 60 * 1_000;
const MAX_REQUESTS_PER_WINDOW = 20;
const MAX_BODY_BYTES = 100_000;

type RateRecord = {
  count: number;
  resetAt: number;
};

const requests = new Map<string, RateRecord>();

export function guardAIRequest(
  request: Request,
  capability: string,
  now = Date.now(),
): NextResponse | null {
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "AI request body is too large." },
      { status: 413 },
    );
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json(
      { error: "Cross-origin AI requests are not allowed." },
      { status: 403 },
    );
  }
  const client =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "local";
  const key = `${capability}:${client}`;
  const existing = requests.get(key);
  const record =
    !existing || existing.resetAt <= now
      ? { count: 0, resetAt: now + WINDOW_MS }
      : existing;
  record.count += 1;
  requests.set(key, record);
  if (record.count > MAX_REQUESTS_PER_WINDOW) {
    return NextResponse.json(
      {
        error: "Too many AI planning requests. Try again after the window resets.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(Math.ceil((record.resetAt - now) / 1_000)),
        },
      },
    );
  }
  return null;
}

export function resetAIRequestGuardForTests(): void {
  requests.clear();
}
