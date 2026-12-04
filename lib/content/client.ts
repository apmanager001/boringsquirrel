// Reads blog posts from the content service (content.localemichigan.com).
// Set CONTENT_API_URL and CONTENT_API_KEY; without them posts are read from
// the MDX files in app/blog/<slug>/post.mdx (see lib/blog.ts).
//
// Live posts are cached for an hour under the "content" tag; the service calls
// /api/revalidate when a post changes, which expires that tag at once.
// Drafts (dev server) are never cached, so edits show on reload.

const SITE = "boringsquirrel";
export const CONTENT_TAG = "content";

export const contentConfigured = () =>
  Boolean(process.env.CONTENT_API_URL && process.env.CONTENT_API_KEY);

export type RemotePost = {
  slug: string;
  title: string;
  description: string;
  status: "draft" | "published";
  visibility: "draft" | "scheduled" | "published";
  published: string;
  updated: string;
  publishAt: string | null;
  image: string | null;
  imageAlt: string | null;
  author: { key: string; name: string } | null;
  tags: string[];
  category: string | null;
  sources: string[];
  readingTime: number;
  excerpt: string;
  markers: string[];
  body?: string;
};

function get(path: string, drafts: boolean) {
  const base = process.env.CONTENT_API_URL!.replace(/\/$/, "");
  return fetch(`${base}/api/v1/${SITE}${path}${drafts ? "?drafts=1" : ""}`, {
    headers: { Authorization: `Bearer ${process.env.CONTENT_API_KEY}` },
    ...(drafts
      ? { cache: "no-store" as const }
      : { next: { revalidate: 3600, tags: [CONTENT_TAG] } }),
  });
}

async function fail(res: Response): Promise<never> {
  const text = await res.text().catch(() => "");
  throw new Error(`Content service: ${res.status} ${text}`.slice(0, 300));
}

/**
 * Every post (drafts and scheduled posts too when `drafts`). Throws when the
 * service can't be reached, so a cached page is kept rather than emptied.
 */
export async function fetchPosts(drafts: boolean): Promise<RemotePost[]> {
  const res = await get("/posts", drafts);
  if (!res.ok) await fail(res);
  return ((await res.json()) as { posts: RemotePost[] }).posts;
}

/** One post with its Markdown text, or null if there is no such (visible) post. */
export async function fetchPost(
  slug: string,
  drafts: boolean,
): Promise<RemotePost | null> {
  const res = await get(`/posts/${encodeURIComponent(slug)}`, drafts);
  if (res.status === 404) return null;
  if (!res.ok) await fail(res);
  return ((await res.json()) as { post: RemotePost }).post;
}
