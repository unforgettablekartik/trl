// app/layout.tsx
import type { Metadata } from 'next';
import Script from 'next/script';
import { Analytics } from '@vercel/analytics/next'; // ← Vercel Web Analytics

export const metadata: Metadata = {
  metadataBase: new URL('https://www.readerslawn.com'),
  title: {
    default: "The Reader’s Lawn — AI Book Summary Generator",
    template: "%s · The Reader’s Lawn",
  },
  // Keep this ~150–160 chars and make it match brand queries.
  description:
    "The Reader’s Lawn — AI book summaries. Search any book or author and get a 3-paragraph (~2,000 words) summary with Reader’s Takeaway and three similar books.",
  // No sitewide canonical here: each page declares its own (a canonical of
  // '/' in the layout told search engines every page was the homepage).
  robots: {
    index: true,
    follow: true,
    'max-snippet': -1,
    'max-image-preview': 'large',
    'max-video-preview': -1,
  },
  openGraph: {
    type: 'website',
    url: '/',
    siteName: "The Reader’s Lawn",
    title: "The Reader’s Lawn — AI Book Summary Generator",
    description:
      "Search any book or author and get a 3-paragraph (~2,000 words) summary with Reader’s Takeaway and three similar books.",
    images: [{ url: '/og-readerslawn.png', width: 1200, height: 630, alt: "The Reader’s Lawn" }],
  },
  twitter: {
    card: 'summary_large_image',
    title: "The Reader’s Lawn — AI Book Summary Generator",
    description:
      "Search any book or author and get a 3-paragraph (~2,000 words) summary with Reader’s Takeaway and three similar books.",
    images: ['/og-readerslawn.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/icon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // JSON-LD: WebSite + Organization, with alternate names to match brand variants
  const websiteLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "The Reader’s Lawn",
    "url": "https://www.readerslawn.com",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://www.readerslawn.com/?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };
  const orgLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "The Reader’s Lawn",
    "alternateName": ["Reader's Lawn", "Readers Lawn", "The Readers Lawn"],
    "url": "https://www.readerslawn.com",
    "logo": "https://www.readerslawn.com/og-readerslawn.png",
    // Optional: add your live socials when you have them
    "sameAs": []
  };

  return (
    <html lang="en">
      <head>
        {/* Google tag (gtag.js) */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-2XH7NZB2G2"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-2XH7NZB2G2');
          `}
        </Script>
      </head>
      <body>
        {children}

        {/* JSON-LD, rendered into the server HTML so crawlers see it without running JS */}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgLd) }} />

        {/* Vercel Web Analytics */}
        <Analytics />
      </body>
    </html>
  );
}
