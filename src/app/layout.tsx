import type { Metadata, Viewport } from "next";
import { Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { SiteAnalytics } from "@/components/analytics";
import { Providers } from "@/components/providers";
import { siteUrl } from "@/lib/site-url";
import "./globals.css";

// "Sky" look: Plus Jakarta Sans for everything (headings set heavier, tighter).
const jakarta = Plus_Jakarta_Sans({
  variable: "--font-body",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  // Absolute base for Open Graph image and canonical URLs.
  metadataBase: new URL(siteUrl),
  title: "Tripfolio — Your world, your journeys",
  description: "Map the countries you've visited, keep your travel memories, and explore the world through other travelers.",
  // Added to a phone's home screen, open full screen with this name (see manifest.ts).
  appleWebApp: { capable: true, title: "Tripfolio", statusBarStyle: "default" },
  // Search Console / Bing Webmaster Tools ownership tags, set as env vars in Vercel (verifying by DNS works too).
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
    other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#dcebff" },
    { media: "(prefers-color-scheme: dark)", color: "#13284a" },
  ],
};

// Applies the saved theme before first paint (no light/dark flash) and marks JS
// as available, which enables the scroll-reveal animations.
const themeScript = `document.documentElement.classList.add('js');try{var t=localStorage.getItem('tripfolio-theme')||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d)}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      // Lets Next.js turn off smooth scrolling during route changes (pages jump to top instantly).
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${jakarta.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
        <SiteAnalytics />
      </body>
    </html>
  );
}
