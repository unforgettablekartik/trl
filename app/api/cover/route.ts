import { NextRequest } from 'next/server';

/**
 * Cover image lookup for the category pages: /api/cover?title=…&author=…
 *
 * Redirects to an Open Library cover image, or answers 404 when none is found
 * (the page then shows its own placeholder). It deliberately does not use
 * Google Books, so browsing the ~100-book category pages never spends the
 * Google Books daily quota that the main search depends on.
 *
 * Both outcomes are cached by the CDN, so each cover is looked up rarely.
 */

const DAY = 60 * 60 * 24;
const OPEN_LIBRARY_HEADERS = { 'User-Agent': "TheReadersLawn/1.0 (+https://www.readerslawn.com)" };

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const title = (searchParams.get('title') || '').trim();
  const author = (searchParams.get('author') || '').split('&')[0].trim();
  if (!title) return new Response('Missing title', { status: 400 });

  try {
    const url = new URL('https://openlibrary.org/search.json');
    url.searchParams.set('title', title);
    if (author) url.searchParams.set('author', author);
    url.searchParams.set('limit', '5');
    url.searchParams.set('fields', 'cover_i');
    const res = await fetch(url.toString(), { headers: OPEN_LIBRARY_HEADERS, next: { revalidate: DAY * 30 } });
    if (res.ok) {
      const data = await res.json();
      const coverId = (data?.docs || []).find((d: any) => d?.cover_i)?.cover_i;
      if (coverId) {
        return new Response(null, {
          status: 302,
          headers: {
            Location: `https://covers.openlibrary.org/b/id/${coverId}-M.jpg`,
            'Cache-Control': `public, s-maxage=${DAY * 30}, stale-while-revalidate=${DAY * 30}`,
          },
        });
      }
      return new Response('No cover found', {
        status: 404,
        headers: { 'Cache-Control': `public, s-maxage=${DAY}` },
      });
    }
    console.error(`[api/cover] Open Library ${res.status} for "${title}"`);
  } catch (e: any) {
    console.error(`[api/cover] lookup failed for "${title}": ${e?.message || e}`);
  }
  // Upstream failure: don't let the CDN cache it.
  return new Response('Cover lookup failed', { status: 404, headers: { 'Cache-Control': 'no-store' } });
}
