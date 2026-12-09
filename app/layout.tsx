import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { AnalyticsScript } from "@/components/analytics-script";
import { MobileSiteDock } from "@/components/mobile-site-dock";
import { PendingScoresPrompt } from "@/components/games/pending-scores-prompt";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { themeInitScript } from "@/lib/theme";
import { hasBetterAuthConfig } from "@/lib/env";
import { absoluteUrl, siteConfig } from "@/lib/site";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.name,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.defaultAuthor }],
  creator: siteConfig.defaultAuthor,
  publisher: siteConfig.name,
  keywords: siteConfig.defaultKeywords,
  alternates: {
    types: {
      "application/rss+xml": [
        { url: "/rss.xml", title: `${siteConfig.name} blog` },
      ],
    },
  },
  category: "games",
  verification: siteConfig.googleSiteVerification
    ? {
        google: siteConfig.googleSiteVerification,
      }
    : undefined,
  icons: {
    icon: "/squirrelglasses.webp",
    apple: "/squirrelglasses.webp",
  },
  manifest: "/manifest.webmanifest",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    title: siteConfig.name,
    description: siteConfig.description,
    url: "/",
    siteName: siteConfig.name,
    locale: "en_US",
    images: [
      {
        url: absoluteUrl(siteConfig.shareImage),
        width: 1200,
        height: 630,
        alt: `${siteConfig.name}: free browser games and daily puzzles`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.name,
    description: siteConfig.description,
    images: [absoluteUrl(siteConfig.shareImage)],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf8f5" },
    { media: "(prefers-color-scheme: dark)", color: "#141210" },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const mobileDockItems = [
    { label: "Blog", href: "/blog" },
    { label: "Games", href: "/games" },
  ] as const;

  const mobileMenuItems = [
    { label: "Leaderboard", href: "/leaderboard" },
    { label: "Contact", href: "/contact" },
    { label: "Latest Posts", href: "/blog/recent" },
  ] as const;

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${geist.variable} ${geistMono.variable} h-full antialiased`}
      // data-theme is set by themeInitScript before paint, so it differs from the server HTML.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full font-sans text-base-content">
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          <div className="flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
            {children}
          </div>
          <SiteFooter />
        </div>
        <MobileSiteDock
          siteName={siteConfig.name}
          logoPath={siteConfig.logoPath}
          authEnabled={hasBetterAuthConfig()}
          dockItems={mobileDockItems}
          menuItems={mobileMenuItems}
        />
        {hasBetterAuthConfig() ? <PendingScoresPrompt /> : null}
        <AnalyticsScript />
      </body>
    </html>
  );
}
