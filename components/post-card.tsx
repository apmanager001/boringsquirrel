import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import type { BlogPostSummary } from "@/lib/blog";
import { formatDate, siteConfig } from "@/lib/site";

type PostCardProps = {
  post: BlogPostSummary;
};

export function PostCard({ post }: PostCardProps) {
  const heroImage = post.resolvedHeroImage ?? siteConfig.ogImage;

  return (
    <article className="card-surface card-interactive group flex h-full flex-col overflow-hidden rounded-2xl">
      <Link href={post.canonicalPath} className="flex h-full flex-col">
        <div className="relative aspect-video overflow-hidden bg-base-200">
          <Image
            src={heroImage}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            loading="eager"
          />
        </div>

        <div className="flex flex-1 flex-col gap-3 p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-base-content/55">
            <span className="text-primary">{post.category}</span>
            <span aria-hidden>·</span>
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span aria-hidden>·</span>
            <span>{post.readingTime} min read</span>
          </div>

          <h3 className="display-font text-xl font-semibold leading-snug text-base-content group-hover:text-primary">
            {post.title}
          </h3>
          <p className="line-clamp-3 text-sm leading-6 text-base-content/65">
            {post.description}
          </p>

          <div className="mt-auto flex items-center justify-between gap-3 pt-2">
            <div className="flex flex-wrap gap-1.5">
              {post.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-base-200 px-2 py-0.5 text-xs font-medium text-base-content/70"
                >
                  {tag}
                </span>
              ))}
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-base-content/55">
              <Heart className="size-3.5" />
              {post.likeCount}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
