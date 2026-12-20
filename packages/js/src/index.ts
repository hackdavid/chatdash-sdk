/**
 * chatdash — official Node / TypeScript SDK.
 *
 * A thin client over the chatdash `/v1` API. One API key (sent as `x-api-key`)
 * authenticates every call; the rendering engine runs on chatdash's servers, so
 * this package never holds credentials, never renders locally, and never drifts
 * from the engine. See https://chatdash.dev/docs.
 */

export const VERSION = "0.1.0";
const DEFAULT_BASE_URL = "https://chatdash.dev";

export interface ChatdashOptions {
  /** Your chatdash API key (`cd_live_…` / `cd_test_…`). Defaults to `process.env.CHATDASH_API_KEY`. */
  apiKey?: string;
  /** API base URL. Defaults to `https://chatdash.dev` (or `process.env.CHATDASH_BASE_URL`). */
  baseUrl?: string;
  /** Custom fetch implementation (e.g. a proxy, or older Node). Defaults to global `fetch`. */
  fetch?: typeof fetch;
  /** Per-request timeout in milliseconds. Default 30000. */
  timeoutMs?: number;
}

export interface SendDefaults {
  currency?: string;
  locale?: string;
  timezone?: string;
}

export interface SendParams {
  /** The message to render — widgets / blocks. See `capabilities()` or chatdash.dev/docs. */
  message: unknown;
  /** Recipient id for the channel (e.g. a phone number for WhatsApp). */
  to: string;
  /** Channel surface. Default `"whatsapp"`. */
  channel?: string;
  /** Provider / vendor. Default `"meta"`. */
  provider?: string;
  defaults?: SendDefaults;
  hints?: Record<string, unknown>;
  traceId?: string;
  /** `"full"` (default) returns method + url + headers + body per request; `"body"` returns just the payloads. */
  include?: "full" | "body";
}

export interface RenderedRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: unknown;
  placeholders?: Record<string, string>;
  sourceBlock: string;
  fallback?: unknown;
}

export interface RenderedBody {
  body: unknown;
  fallback?: unknown;
  sourceBlock: string;
}

export interface SendResult {
  channel: string;
  provider: string;
  /** Present when `include` is `"full"` (the default). */
  requests?: RenderedRequest[];
  /** Present when `include` is `"body"`. */
  bodies?: RenderedBody[];
  preview: string;
  warnings: unknown[];
  traceId: string;
}

export interface PreviewResult {
  preview: string;
  warnings: unknown[];
  traceId: string;
}

export type ParsedEvent = Record<string, unknown>;
export type Capabilities = Record<string, unknown>;
export interface Health {
  status: string;
  channels: string[];
}

/** Thrown for any non-2xx response or transport failure. */
export class ChatdashError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly details?: unknown;
  readonly issues?: unknown;
  readonly body?: unknown;
  constructor(
    message: string,
    opts: { status: number; code?: string; details?: unknown; issues?: unknown; body?: unknown },
  ) {
    super(message);
    this.name = "ChatdashError";
    this.status = opts.status;
    this.code = opts.code;
    this.details = opts.details;
    this.issues = opts.issues;
    this.body = opts.body;
  }
}

export class Chatdash {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;

  /** Pass an options object, or just the API key string. */
  constructor(options: ChatdashOptions | string = {}) {
    const opts: ChatdashOptions = typeof options === "string" ? { apiKey: options } : options;
    const env = typeof process !== "undefined" && process.env ? process.env : ({} as Record<string, string | undefined>);
    this.apiKey = opts.apiKey ?? env.CHATDASH_API_KEY ?? "";
    this.baseUrl = (opts.baseUrl ?? env.CHATDASH_BASE_URL ?? DEFAULT_BASE_URL).replace(/\/+$/, "");
    const f = opts.fetch ?? (typeof fetch !== "undefined" ? fetch : undefined);
    if (!f) throw new Error("No fetch available — pass { fetch } or use Node 18+.");
    this.fetchImpl = f;
    this.timeoutMs = opts.timeoutMs ?? 30_000;
    if (!this.apiKey) {
      throw new Error("A chatdash API key is required — pass { apiKey } or set CHATDASH_API_KEY.");
    }
  }

  /** Render a message to a channel/provider's ready-to-send payload(s). */
  send(params: SendParams): Promise<SendResult> {
    const { message, to, channel = "whatsapp", provider = "meta", defaults, hints, traceId, include } = params;
    return this.request<SendResult>("POST", "/v1/send", { message, to, channel, provider, defaults, hints, traceId, include });
  }

  /** Render for preview only — the text preview + warnings, no image hosting. */
  preview(params: Omit<SendParams, "include">): Promise<PreviewResult> {
    const { message, to, channel = "whatsapp", provider = "meta", defaults, hints, traceId } = params;
    return this.request<PreviewResult>("POST", "/v1/preview", { message, to, channel, provider, defaults, hints, traceId });
  }

  /** Normalize an inbound provider webhook into one event. */
  parse(webhook: unknown, opts: { provider?: string } = {}): Promise<ParsedEvent> {
    const provider = opts.provider ?? "meta";
    return this.request<ParsedEvent>("POST", `/v1/parse?provider=${encodeURIComponent(provider)}`, webhook);
  }

  /** The widget vocabulary and per-channel limits (optionally for one channel). */
  capabilities(channel?: string): Promise<Capabilities> {
    return this.request<Capabilities>("GET", channel ? `/v1/capabilities/${encodeURIComponent(channel)}` : "/v1/capabilities");
  }

  /** Liveness + the list of channels the server supports. */
  health(): Promise<Health> {
    return this.request<Health>("GET", "/v1/health");
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    let res: Response;
    try {
      res = await this.fetchImpl(this.baseUrl + path, {
        method,
        headers: {
          "x-api-key": this.apiKey,
          "x-chatdash-client": `sdk-ts/${VERSION}`,
          accept: "application/json",
          ...(body !== undefined ? { "content-type": "application/json" } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (err) {
      clearTimeout(timer);
      if ((err as Error).name === "AbortError") {
        throw new ChatdashError(`Request timed out after ${this.timeoutMs}ms`, { status: 0, code: "timeout" });
      }
      throw new ChatdashError((err as Error).message || "Network error", { status: 0, code: "network" });
    }
    clearTimeout(timer);

    const text = await res.text();
    let data: any = undefined;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!res.ok) {
      const msg = (data && typeof data === "object" && (data.message || data.error)) || `HTTP ${res.status}`;
      throw new ChatdashError(String(msg), {
        status: res.status,
        code: data?.error,
        details: data?.details,
        issues: data?.issues,
        body: data,
      });
    }
    return data as T;
  }
}

export default Chatdash;
