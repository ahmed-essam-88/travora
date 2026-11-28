/** Destination photo from the free Wikipedia REST API (Wikimedia Commons images). Returns null offline; the UI then shows a gradient. */
export async function wikiPhoto(wikiUrl: string): Promise<{ src: string; page: string } | null> {
  try {
    const title = wikiUrl.split("/wiki/")[1];
    if (!title) return null;
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(4000), headers: { "user-agent": "Travora/1.0 (open source travel app)" } });
    if (!r.ok) return null;
    const j: any = await r.json();
    const src = j.originalimage?.source && j.thumbnail ? j.thumbnail.source.replace(/\/\d+px-/, "/1000px-") : j.thumbnail?.source;
    return src ? { src, page: j.content_urls?.desktop?.page || wikiUrl } : null;
  } catch { return null; }
}
