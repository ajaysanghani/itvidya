/** A small client for Notion's API: one request function with limits, retries and readable errors. */

export type Fetch = (input: string, init?: RequestInit) => Promise<Response>;

export const NOTION_VERSION = "2026-12-01";
const HOST = "https://api.notion.com";

export class NotionError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(`Notion answered ${status} (${code}): ${message}`);
    this.name = "NotionError";
  }
}

export interface RequestOptions {
  query?: Record<string, string | string[] | undefined>;
  body?: unknown;
  form?: FormData;
  /** Whether it is harmless to send the request twice. Notion may save a row even when it answers with an error. */
  repeatable?: boolean;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class NotionClient {
  private active = 0;
  private waiting: (() => void)[] = [];

  constructor(
    private readonly options: { token: string; fetch?: Fetch; concurrency?: number; attempts?: number; timeout?: number },
  ) {}

  async request<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, options: RequestOptions = {}): Promise<T> {
    const url = new URL(path, HOST);
    for (const [name, value] of Object.entries(options.query ?? {})) {
      for (const item of [value].flat()) if (item !== undefined) url.searchParams.append(name, item);
    }
    const repeatable = options.repeatable ?? method !== "POST";
    const attempts = this.options.attempts ?? 4;

    for (let attempt = 1; ; attempt++) {
      let failure: Error;
      let pause = 400 * 2 ** (attempt - 1);
      let again = repeatable;
      try {
        const response = await this.send(url.href, method, options);
        if (response.ok) return (await response.json()) as T;
        const detail = (await response.json().catch(() => ({}))) as { code?: string; message?: string };
        failure = new NotionError(response.status, detail.code ?? "unknown", detail.message ?? response.statusText);
        const busy = response.status === 429 || response.status === 529;
        // A busy answer means nothing was saved, so even a new row can be sent again.
        again = busy || (repeatable && (response.status >= 500 || response.status === 409));
        const after = Number(response.headers.get("retry-after"));
        if (busy && after > 0) pause = after * 1000;
      } catch (error) {
        failure = error instanceof Error ? error : new Error(String(error));
      }
      // A visitor is waiting, so a long pause is worse than an error message.
      if (!again || attempt >= attempts || pause > 15_000) throw failure;
      await wait(pause + Math.random() * 200);
    }
  }

  private async send(url: string, method: string, { body, form }: RequestOptions): Promise<Response> {
    await this.enter();
    try {
      return await (this.options.fetch ?? fetch)(url, {
        method,
        headers: {
          Authorization: `Bearer ${this.options.token}`,
          "Notion-Version": NOTION_VERSION,
          ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        },
        body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
        cache: "no-store",
        signal: AbortSignal.timeout(this.options.timeout ?? 20_000),
      });
    } finally {
      this.leave();
    }
  }

  /** Notion allows about three requests a second, so only a few run at once. */
  private enter(): Promise<void> | void {
    if (this.active < (this.options.concurrency ?? 4)) {
      this.active++;
      return;
    }
    return new Promise((resolve) => this.waiting.push(resolve));
  }

  private leave() {
    const next = this.waiting.shift();
    if (next) next();
    else this.active--;
  }
}
