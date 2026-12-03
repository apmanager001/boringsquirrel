import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Boring Squirrel",
    short_name: "Boring Squirrel",
    description:
      "Free browser games, daily word puzzles and real leaderboards.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f5",
    theme_color: "#faf8f5",
    icons: [
      {
        src: "/squirrelglasses.webp",
        sizes: "1024x1024",
        type: "image/webp",
      },
    ],
  };
}
