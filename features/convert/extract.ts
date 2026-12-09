import { Defuddle } from "defuddle/node";
import { parseHTML } from "linkedom";

export type ConvertedPage = {
  title: string;
  author: string | null;
  host: string;
  markdown: string;
};

export type ConvertFailure = "unreachable" | "not-html" | "empty" | "timeout";

export type ConvertResult =
  | { ok: true; page: ConvertedPage }
  | { ok: false; reason: ConvertFailure };

export type ConvertOptions = { fetch?: typeof fetch; timeoutMs?: number };

const DEFAULT_TIMEOUT_MS = 15_000;
const HTML_TYPES = /^(text\/html|application\/xhtml\+xml)\b/i;

/** Fetch a page on the server and extract its article body as Markdown with defuddle. */
export async function convertPage(url: string, options: ConvertOptions = {}): Promise<ConvertResult> {
  const fetchPage = options.fetch ?? fetch;
  const signal = AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

  let html: string;
  try {
    const response = await fetchPage(url, {
      signal,
      redirect: "follow",
      headers: {
        accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
        "user-agent": "Mozilla/5.0 (compatible; FEED-ME/1.0; +https://feedme-rho.vercel.app)",
      },
    });
    if (!response.ok) return { ok: false, reason: "unreachable" };
    if (!HTML_TYPES.test(response.headers.get("content-type") ?? "")) return { ok: false, reason: "not-html" };
    html = await response.text();
  } catch {
    return { ok: false, reason: signal.aborted ? "timeout" : "unreachable" };
  }

  const host = new URL(url).hostname;
  const { document } = parseHTML(html);
  const result = await Defuddle(document, url, { markdown: true });
  const markdown = (result.content ?? "").trim();
  if (!markdown) return { ok: false, reason: "empty" };

  return {
    ok: true,
    page: {
      title: result.title?.trim() || host,
      author: result.author?.trim() || null,
      host,
      markdown,
    },
  };
}
