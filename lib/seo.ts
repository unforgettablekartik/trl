import type { Metadata } from 'next';
import type { Category } from '../data/books';

export const SITE_NAME = 'The Reader’s Lawn';
export const OG_IMAGE = { url: '/og-readerslawn.png', width: 1200, height: 630, alt: SITE_NAME };

/** Per-category <head> metadata: own title, description and canonical URL. */
export function categoryMetadata(category: Category): Metadata {
  const url = `/${category.slug}`;
  return {
    title: category.title,
    description: category.description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      url,
      siteName: SITE_NAME,
      title: `${category.title} · ${SITE_NAME}`,
      description: category.description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${category.title} · ${SITE_NAME}`,
      description: category.description,
      images: [OG_IMAGE.url],
    },
  };
}
