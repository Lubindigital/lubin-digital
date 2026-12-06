import home from "@/content/home.json";

/**
 * Lubin Design content contract (2026-12-05, live on lubindigital.com from 2026-12-06).
 *
 * The home page's words live in src/content/home.json. Lubin Design edits that file and nothing else. Its Publish
 * builds the practice copy on Vercel and commits the same file to this repo's live branch, and Project Cloud
 * rebuilds lubindigital.com from it. The live page imports `publishedContent` and stays prerendered.
 *
 * Draft preview (practice copy only): a request carrying ?ld_preview=<token> renders the draft the token names
 * instead, fetched server-side from the Lubin Design Studio. The Studio origin is fixed here (never taken from the
 * request), the token is sealed by the Studio and expires, and any failure falls back to the published copy.
 */
export type SiteContent = typeof home;

const STUDIO = process.env.LUBIN_STUDIO_URL || "https://lubin-design.vercel.app";
const CONTENT_FILE = "src/content/home.json";
const TOKEN = /^[A-Za-z0-9._~-]{20,4000}$/;

export const publishedContent: SiteContent = home;

export type Loaded = { content: SiteContent; preview: "draft" | "expired" | null };

export async function loadContent(token: string | string[] | undefined): Promise<Loaded> {
  if (typeof token !== "string" || !TOKEN.test(token)) return { content: home, preview: null };
  try {
    const res = await fetch(`${STUDIO}/api/preview/content?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { content: home, preview: "expired" };
    const body = (await res.json()) as { files?: Record<string, unknown> };
    const draft = body.files?.[CONTENT_FILE];
    if (!draft || typeof draft !== "object") return { content: home, preview: "expired" };
    // A field the draft lacks keeps the published wording, so a section never renders empty.
    return { content: { ...home, ...(draft as Partial<SiteContent>) }, preview: "draft" };
  } catch {
    return { content: home, preview: "expired" };
  }
}
