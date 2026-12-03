import type { MetadataRoute } from "next";
import {
  getAllBlogPosts,
  getBlogArchivePath,
  getBlogCategoryPath,
  getBlogCategorySummaries,
} from "@/lib/blog";
import { absoluteUrl, gamePath, listedGameCatalog } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, categories] = await Promise.all([
    getAllBlogPosts(),
    getBlogCategorySummaries(),
  ]);

  const latestPostDate = posts[0]?.updated;
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: absoluteUrl("/"),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl("/blog"),
      lastModified: latestPostDate,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl(getBlogArchivePath("popular")),
      lastModified: latestPostDate,
      changeFrequency: "weekly",
      priority: 0.82,
    },
    {
      url: absoluteUrl(getBlogArchivePath("recent")),
      lastModified: latestPostDate,
      changeFrequency: "weekly",
      priority: 0.82,
    },
    {
      url: absoluteUrl("/games"),
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/leaderboard"),
      changeFrequency: "daily",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/contact"),
      changeFrequency: "yearly",
      priority: 0.4,
    },
  ];

  // Draft games are noindex, so they stay out of the sitemap.
  const gameRoutes: MetadataRoute.Sitemap = listedGameCatalog.map((game) => ({
    url: absoluteUrl(gamePath(game)),
    changeFrequency: game.hasDaily ? "daily" : "monthly",
    priority: 0.85,
    images: [absoluteUrl(game.heroImage)],
  }));

  const blogRoutes: MetadataRoute.Sitemap = posts.map((post) => ({
    url: absoluteUrl(post.canonicalPath),
    lastModified: post.updated,
    changeFrequency: "monthly",
    priority: 0.8,
    images: post.resolvedHeroImage
      ? [absoluteUrl(post.resolvedHeroImage)]
      : undefined,
  }));

  const categoryRoutes: MetadataRoute.Sitemap = categories.map((category) => {
    const categoryPosts = posts.filter(
      (post) => post.category === category.name,
    );

    return {
      url: absoluteUrl(getBlogCategoryPath(category.name)),
      lastModified: categoryPosts[0]?.updated,
      changeFrequency: "weekly",
      priority: 0.74,
    };
  });

  return [...staticRoutes, ...gameRoutes, ...blogRoutes, ...categoryRoutes];
}
