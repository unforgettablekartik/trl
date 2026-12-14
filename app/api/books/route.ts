import { NextRequest } from 'next/server';

/**
 * Book search proxy.
 *
 * 1. Google Books (uses GOOGLE_BOOKS_API_KEY when set, so requests count
 *    against our own project's quota instead of Google's shared anonymous
 *    pool, which is frequently exhausted).
 * 2. If Google fails for any reason (quota exceeded, missing key, outage),
 *    falls back to the Open Library search API, which needs no key.
 *
 * Results are returned in Google's `{ items: [{ id, volumeInfo }] }` shape
 * whichever source answered, so clients don't need to care.
 *
 * Successful responses are cached for a day by the CDN (s-maxage) and by
 * Next's data cache, so repeat searches don't spend API quota.
 */

const MAX_RESULTS_CAP = 40;
const DAY = 60 * 60 * 24;
const OPEN_LIBRARY_HEADERS = { 'User-Agent': "TheReadersLawn/1.0 (+https://www.readerslawn.com)" };

type Volume = {
  id: string;
  volumeInfo: {
    title?: string;
    authors?: string[];
    publishedDate?: string;
    description?: string;
    categories?: string[];
    imageLinks?: { thumbnail?: string; smallThumbnail?: string };
  };
};

function json(body: unknown, cache: 'public' | 'none') {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': cache === 'public'
        ? `public, s-maxage=${DAY}, stale-while-revalidate=${DAY * 7}`
        : 'no-store',
    },
  });
}

async function searchGoogle(q: string, maxResults: number, langRestrict: string | null): Promise<Volume[]> {
  const url = new URL('https://www.googleapis.com/books/v1/volumes');
  url.searchParams.set('q', q);
  url.searchParams.set('maxResults', String(maxResults));
  url.searchParams.set('printType', 'books');
  url.searchParams.set('orderBy', 'relevance');
  if (langRestrict) url.searchParams.set('langRestrict', langRestrict);
  if (process.env.GOOGLE_BOOKS_API_KEY) url.searchParams.set('key', process.env.GOOGLE_BOOKS_API_KEY);

  // Only successful (200) responses are stored in Next's data cache, so a
  // quota error is never cached.
  const res = await fetch(url.toString(), { next: { revalidate: DAY } });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || data.error) {
    throw new Error(`Google Books ${res.status}: ${data?.error?.message || 'invalid response'}`);
  }
  return Array.isArray(data.items) ? data.items : [];
}

async function searchOpenLibrary(q: string, maxResults: number, langRestrict: string | null): Promise<Volume[]> {
  const url = new URL('https://openlibrary.org/search.json');
  url.searchParams.set('q', q);
  url.searchParams.set('limit', String(maxResults));
  url.searchParams.set('fields', 'key,title,author_name,first_publish_year,cover_i,subject,first_sentence');
  // Open Library can't filter by language; `lang` makes it prefer editions
  // (titles) in that language when the app asks for English results.
  if (langRestrict === 'en') url.searchParams.set('lang', 'en');

  const res = await fetch(url.toString(), { headers: OPEN_LIBRARY_HEADERS, next: { revalidate: DAY } });
  if (!res.ok) throw new Error(`Open Library ${res.status}`);
  const data = await res.json();
  const docs: any[] = Array.isArray(data?.docs) ? data.docs : [];
  return docs
    .filter(d => d?.title)
    .map(d => {
      const cover = d.cover_i ? `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg` : undefined;
      const firstSentence = Array.isArray(d.first_sentence) ? d.first_sentence[0] : d.first_sentence;
      return {
        id: `ol:${String(d.key || '').replace('/works/', '')}`,
        volumeInfo: {
          title: d.title,
          authors: Array.isArray(d.author_name) ? d.author_name.slice(0, 3) : [],
          publishedDate: d.first_publish_year ? String(d.first_publish_year) : undefined,
          description: typeof firstSentence === 'string' ? firstSentence : undefined,
          categories: Array.isArray(d.subject) ? d.subject.slice(0, 3) : undefined,
          imageLinks: cover ? { thumbnail: cover, smallThumbnail: cover } : undefined,
        },
      };
    });
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  // Normalise so "Atomic Habits", " atomic  habits" etc. share one cache entry.
  const q = (searchParams.get('q') || '').trim().replace(/\s+/g, ' ').toLowerCase();
  const requested = parseInt(searchParams.get('maxResults') || '20', 10);
  const maxResults = Math.min(Math.max(Number.isFinite(requested) ? requested : 20, 1), MAX_RESULTS_CAP);
  const langRestrict = searchParams.get('langRestrict');

  if (q.length < 4) return json({ items: [] }, 'public');

  try {
    const items = await searchGoogle(q, maxResults, langRestrict);
    return json({ items, source: 'google' }, 'public');
  } catch (e: any) {
    // Logged server-side (visible in Vercel logs) so the real cause is never lost.
    console.error(`[api/books] ${e?.message || e} — falling back to Open Library for "${q}"`);
  }

  try {
    const items = await searchOpenLibrary(q, maxResults, langRestrict);
    return json({ items, source: 'openlibrary' }, 'public');
  } catch (e: any) {
    console.error(`[api/books] Open Library fallback failed for "${q}": ${e?.message || e}`);
    return json({ error: 'search_unavailable' }, 'none');
  }
}
