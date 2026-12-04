import path from "path";
import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const withMDX = createMDX({
  extension: /\.mdx?$/,
  options: {
    remarkPlugins: [
      "remark-frontmatter",
      "remark-mdx-frontmatter",
      "remark-gfm",
    ],
    rehypePlugins: [],
  },
});

const nextConfig: NextConfig = {
  output: "standalone",
  // Prevent Next.js from walking up to the parent directory's
  // package-lock.json (C:\backup\CoolifyServer holds many unrelated
  // projects) and misresolving modules like tailwindcss from there.
  outputFileTracingRoot: path.join(__dirname),
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  serverExternalPackages: ["nodemailer"],
  // Renamed games: 308 keeps search rankings and old links. Query strings
  // (e.g. ?mode=daily) carry over.
  async redirects() {
    return [
      { source: "/games/wordle", destination: "/games/nutcracker", permanent: true },
      { source: "/games/waffle", destination: "/games/kitswitch", permanent: true },
      { source: "/games/cave-diver", destination: "/games/stash-finder", permanent: true },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.googleusercontent.com",
      },
      // Images in blog posts (assets/... in the content repo).
      {
        protocol: "https",
        hostname: "content.localemichigan.com",
        pathname: "/assets/**",
      },
    ],
  },
};

export default withMDX(nextConfig);
