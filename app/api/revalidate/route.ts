import { revalidatePath, revalidateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/content/client";

// Called by the content service (content.localemichigan.com) when blog posts
// change: POST { slugs: [...] } with "Authorization: Bearer <CONTENT_API_KEY>".
// Expires the cached posts at once, so the blog pages, the homepage, the
// sitemap and the RSS feed show the change on their next visit.

export const dynamic = "force-dynamic";

function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function POST(request: Request) {
  const key = process.env.CONTENT_API_KEY || "";
  const sent = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!key || !same(sent, key)) {
    return Response.json({ error: "Wrong or missing key." }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { slugs?: unknown };
  const slugs = (Array.isArray(body.slugs) ? body.slugs : []).filter(
    (s): s is string => typeof s === "string" && /^[a-z0-9-]+$/.test(s),
  );

  // Webhook-style callers need the data expired now, not on the next visit.
  revalidateTag(CONTENT_TAG, { expire: 0 });
  revalidatePath("/blog", "layout");
  revalidatePath("/");
  revalidatePath("/sitemap.xml");
  revalidatePath("/rss.xml");

  return Response.json({ ok: true, revalidated: slugs });
}
