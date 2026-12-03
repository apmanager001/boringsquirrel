import type { BlogPostSummary } from "@/lib/blog";
import {
  absoluteUrl,
  gamePath,
  siteConfig,
  type GameEntry,
} from "@/lib/site";

type JsonLdObject = Record<string, unknown>;

const organizationId = absoluteUrl("/#organization");
const websiteId = absoluteUrl("/#website");

export function organizationJsonLd(): JsonLdObject {
  return {
    "@type": "Organization",
    "@id": organizationId,
    name: siteConfig.name,
    url: absoluteUrl("/"),
    logo: absoluteUrl(siteConfig.logoPath),
  };
}

export function websiteJsonLd(): JsonLdObject {
  return {
    "@type": "WebSite",
    "@id": websiteId,
    name: siteConfig.name,
    url: absoluteUrl("/"),
    description: siteConfig.description,
    inLanguage: "en",
    publisher: { "@id": organizationId },
  };
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
): JsonLdObject {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function gameJsonLd(game: GameEntry): JsonLdObject {
  const url = absoluteUrl(gamePath(game));

  return {
    "@type": ["VideoGame", "WebApplication"],
    "@id": `${url}#game`,
    name: game.name,
    url,
    description: game.seoDescription,
    image: absoluteUrl(`${gamePath(game)}/opengraph-image`),
    genre: game.genre,
    gamePlatform: "Web browser",
    applicationCategory: "GameApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript.",
    playMode: "SinglePlayer",
    inLanguage: "en",
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
    publisher: { "@id": organizationId },
    isPartOf: { "@id": websiteId },
  };
}

export function gamesItemListJsonLd(games: GameEntry[]): JsonLdObject {
  return {
    "@type": "ItemList",
    name: `${siteConfig.name} games`,
    itemListElement: games.map((game, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: absoluteUrl(gamePath(game)),
      name: game.name,
    })),
  };
}

export function blogPostingJsonLd(post: BlogPostSummary): JsonLdObject {
  const url = absoluteUrl(post.canonicalPath);

  return {
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: post.title,
    description: post.description,
    url,
    mainEntityOfPage: url,
    image: absoluteUrl(post.resolvedHeroImage ?? siteConfig.shareImage),
    datePublished: post.date,
    dateModified: post.updated || post.date,
    author: { "@type": "Person", name: post.author || siteConfig.defaultAuthor },
    publisher: { "@id": organizationId },
    articleSection: post.category,
    keywords: post.tags.join(", "),
    inLanguage: "en",
    isPartOf: { "@id": websiteId },
  };
}

/** Wraps nodes in one @graph so a page emits a single JSON-LD block. */
export function jsonLdGraph(...nodes: JsonLdObject[]) {
  return { "@context": "https://schema.org", "@graph": nodes };
}
