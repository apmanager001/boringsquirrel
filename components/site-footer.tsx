import Image from "next/image";
import Link from "next/link";
import { Mail, Rss } from "lucide-react";
import { footerLinks, getSocialLinks, siteConfig } from "@/lib/site";

export function SiteFooter() {
  const socialLinks = getSocialLinks();

  return (
    <footer className="mt-24 hidden border-t border-base-content/8 bg-base-200/60 lg:block">
      <div className="page-shell grid gap-12 py-14 md:grid-cols-[minmax(0,2fr)_1fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <span className="relative block size-8 overflow-hidden rounded-lg ring-1 ring-base-content/10">
              <Image
                src={siteConfig.logoPath}
                alt=""
                fill
                sizes="32px"
                className="object-cover"
              />
            </span>
            <p className="font-semibold tracking-tight">{siteConfig.name}</p>
          </div>
          <p className="max-w-sm text-sm leading-6 text-base-content/65">
            Free browser games, daily puzzles and real leaderboards, plus
            writing about games and the tech behind them.
          </p>
          <a
            href={`mailto:${siteConfig.contactEmail}`}
            className="inline-flex items-center gap-2 text-sm text-base-content/65 hover:text-base-content"
          >
            <Mail className="size-4" />
            {siteConfig.contactEmail}
          </a>
        </div>

        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-base-content/50">
            Explore
          </p>
          <ul className="grid gap-2.5 text-sm">
            {footerLinks.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-base-content/70 hover:text-base-content"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-base-content/50">
            Follow
          </p>
          <div className="space-y-4">
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={item.label}
                    className="inline-flex size-9 items-center justify-center rounded-lg border border-base-content/10 bg-surface hover:border-base-content/20"
                  >
                    <Image
                      src={item.icon}
                      alt=""
                      width={16}
                      height={16}
                      // The X mark is a light glyph; darken it on the light theme.
                      className={item.label === "X" ? "invert dark:invert-0" : undefined}
                    />
                  </a>
                ))}
              </div>
            )}
            <Link
              href="/rss.xml"
              target="_blank"
              type="application/rss+xml"
              aria-label="RSS feed for all blog posts"
              className="inline-flex items-center gap-2 text-sm text-base-content/70 hover:text-base-content"
            >
              <Rss className="size-4" />
              RSS feed
            </Link>
          </div>
        </div>
      </div>

      <div className="border-t border-base-content/8 py-5 text-sm text-base-content/50">
        <div className="page-shell">
          <p>
            © {new Date().getFullYear()} {siteConfig.name}. All rights
            reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
