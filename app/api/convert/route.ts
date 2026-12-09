import { convertPage } from "@/features/convert/extract";
import { normalizeUrl } from "@/features/convert/url";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { url?: unknown } | null;
  const url = typeof body?.url === "string" ? normalizeUrl(body.url) : null;
  if (!url) return Response.json({ ok: false, reason: "invalid-url" }, { status: 400 });

  const result = await convertPage(url);
  return Response.json(result, { status: result.ok ? 200 : 422 });
}
