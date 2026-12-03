import Image from "next/image";
import Link from "next/link";
import { SessionCta } from "@/components/auth/session-cta";
import { HeaderNav } from "@/components/header-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { hasBetterAuthConfig } from "@/lib/env";
import { primaryNav, siteConfig } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 hidden border-b border-base-content/8 bg-base-100/85 backdrop-blur-lg lg:block">
      <div className="page-shell flex h-16 items-center justify-between gap-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5"
          aria-label={`${siteConfig.name} home`}
        >
          <span className="relative block size-8 overflow-hidden rounded-lg ring-1 ring-base-content/10">
            <Image
              src={siteConfig.logoPath}
              alt=""
              fill
              sizes="32px"
              className="object-cover"
              priority
              loading="eager"
            />
          </span>
          <span className="text-[0.95rem] font-semibold tracking-tight text-base-content">
            {siteConfig.name}
          </span>
        </Link>

        <HeaderNav items={primaryNav} />

        <div className="flex items-center gap-2">
          <ThemeToggle className="btn btn-ghost btn-sm btn-square text-base-content/70 hover:text-base-content" />
          <SessionCta authEnabled={hasBetterAuthConfig()} />
        </div>
      </div>
    </header>
  );
}
