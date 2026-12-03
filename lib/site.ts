import type { Metadata } from "next";
import { env } from "@/lib/env";

export type GameEntry = {
  /** Internal ID. Scores are stored under it, so never change it for a live game. */
  slug:
    | "sudoku"
    | "cave-diver"
    | "wordle"
    | "waffle"
    | "word-search"
    | "oilcap"
    | "acornsweeper";
  /** URL segment under /games/, when it differs from the internal slug. */
  urlSlug?: string;
  name: string;
  eyebrow: string;
  description: string;
  longDescription: string;
  heroImage: string;
  status: string;
  draft: boolean;
  scoreHook: string;
  features: string[];
  keywords: string[];
  /** Page <title> before the site suffix. Keep under ~42 characters. */
  seoTitle: string;
  /** Search-result snippet, roughly 140–160 characters. */
  seoDescription: string;
  /** schema.org genre for structured data. */
  genre: string;
  howToPlay: string[];
  /** Has a shared daily board. */
  hasDaily?: boolean;
};

export const siteConfig = {
  name: "Boring Squirrel",
  description:
    "Free browser games, daily word puzzles and real leaderboards. Play Sudoku, Word Search, AcornSweeper and more with no sign-up.",
  url: env.siteUrl,
  logoPath: "/squirrelglasses.webp",
  ogImage: "/squirrelglasses.webp",
  /** Generated 1200×630 share card (app/opengraph-image.tsx). */
  shareImage: "/opengraph-image",
  defaultAuthor: env.defaultAuthor,
  defaultKeywords: [
    "free browser games",
    "online puzzle games",
    "daily puzzles",
    "no sign-up games",
    "boring squirrel",
  ],
  contactEmail: env.contactTo,
  googleSiteVerification: env.googleSiteVerification,
};

export const primaryNav = [
  { label: "Home", href: "/" },
  { label: "Blog", href: "/blog" },
  { label: "Games", href: "/games" },
  { label: "Leaderboard", href: "/leaderboard" },
  { label: "Contact", href: "/contact" },
] as const;

export const footerLinks = [
  ...primaryNav,
  // { label: "Profile", href: "/profile" },
  // { label: "Settings", href: "/settings" },
  // { label: "Admin", href: "/admin" },
] as const;

export const gameCatalog: GameEntry[] = [
  {
    slug: "sudoku",
    name: "Sudoku",
    eyebrow: "Puzzle",
    description:
      "A playable Sudoku board with easy, medium, and hard generation plus verified score saving.",
    longDescription:
      "Solve Sudoku puzzles across three difficulty levels, add notes to track your logic, and compete on the global leaderboard.",
    heroImage: "/games/screens/sudoku-dark.webp",
    status: "Ready To Play",
    draft: false,
    scoreHook:
      "Each completed board scores from difficulty, remaining speed bonus, and mistake control.",
    features: [
      "Easy, medium, and hard puzzle generation with a unique-solution check.",
      "Responsive board with keyboard navigation, mobile keypad input, and pencil marks.",
      "Verified accounts can save a personal best directly into the live game leaderboard.",
    ],
    keywords: [
      "sudoku",
      "daily sudoku",
      "online sudoku",
      "logic game",
      "browser puzzle",
    ],
    seoTitle: "Free Online Sudoku – Easy to Hard",
    seoDescription:
      "Play free Sudoku online with easy, medium and hard puzzles. Pencil notes, keyboard and touch controls, and a leaderboard. No sign-up needed.",
    genre: "Puzzle",
    howToPlay: [
      "Fill every row, column and 3×3 box with the numbers 1 to 9, each exactly once.",
      "Pick a square, then type a number or tap it on the keypad.",
      "Turn on notes to pencil in candidates while you work out the logic.",
      "Wrong numbers are rejected and count as mistakes, so accuracy matters.",
      "Finish faster and with fewer mistakes for a higher score.",
    ],
  },
  {
    slug: "cave-diver",
    urlSlug: "stash-finder",
    name: "Stash Finder",
    eyebrow: "Push your luck",
    description:
      "Dig down through the soil for buried acorns. Sniff, listen, and pick the cell that won't end your run.",
    longDescription:
      "A squirrel digs down a grid burrow one row at a time, picking cells that hide acorn stashes, golden acorns, rock or hazards like snakes, floods and cave-ins. Use a few sniffs and listens wisely, keep an eye on your energy, and see how deep you can get.",
    heroImage: "/games/screens/stash-finder-grid-dark.webp",
    status: "Ready To Play",
    draft: false,
    hasDaily: true,
    scoreHook:
      "Acorns, golden acorns and depth all score. Eating to keep digging costs you points.",
    features: [
      "Dig through a grid burrow that zooms out as you go deeper, on desktop or mobile.",
      "Sniff to see what's buried and listen for danger. Three of each per run.",
      "A daily burrow that's the same for everyone, plus unlimited free digs.",
    ],
    keywords: [
      "squirrel game",
      "push your luck game",
      "digging game",
      "daily browser game",
      "acorn game",
    ],
    seoTitle: "Stash Finder – Squirrel Digging Game",
    seoDescription:
      "Help a squirrel dig for buried acorns. Sniff, listen and pick the safe tunnel in this free push-your-luck browser game with a daily burrow.",
    genre: "Puzzle",
    howToPlay: [
      "The burrow is a grid. From your cell you can dig down-left, straight down or down-right. Rocks block some cells, and you can see them two rows ahead.",
      "The map tells you how many of the cells you can reach hide a hazard. Safe cells add whatever acorns are buried there.",
      "Turn on Sniff and pick a cell to see what's buried in it. Turn on Listen to hear whether something dangerous is there. You get three of each per run.",
      "Every dig costs energy. If you run low, eat an acorn from your stash to get some back.",
      "Digging into a hazard ends the run, but you keep everything you've stashed.",
    ],
  },
  {
    slug: "wordle",
    urlSlug: "nutcracker",
    name: "Nutcracker",
    eyebrow: "Word puzzle",
    description:
      "Guess a five-letter word in six tries with keyboard-first input and verified score saving.",
    longDescription:
      "Take on a fresh five-letter word, read the color feedback, and race the clock for a cleaner score on the leaderboard.",
    heroImage: "/games/screens/nutcracker-dark.webp",
    status: "Ready To Play",
    draft: false,
    scoreHook:
      "Fewer guesses and faster solves keep more of the score intact for verified saves.",
    features: [
      "Fresh five-letter answers are drawn from the shared editable word bank.",
      "Physical keyboard input and a full on-screen key layout keep the game usable on desktop and mobile.",
      "Verified accounts can save their strongest solve once the hidden word is cracked.",
    ],
    keywords: [
      "five letter word game",
      "word game",
      "guess the word",
      "five letter word",
      "browser word puzzle",
    ],
    seoTitle: "Nutcracker – Daily Five-Letter Word Game",
    seoDescription:
      "Crack the hidden five-letter word in six tries. Play the free daily word or unlimited rounds, then compare scores on the leaderboard.",
    genre: "Word",
    howToPlay: [
      "Guess the hidden five-letter word in six tries or fewer.",
      "Type a real five-letter word and press Enter.",
      "Green letters are in the right spot. Gold letters are in the word but somewhere else. Gray letters are not in the word.",
      "Use the clues to narrow it down. Fewer guesses and a faster solve score higher.",
      "Play the daily word to compete with everyone on the same puzzle.",
    ],
    hasDaily: true,
  },
  {
    slug: "waffle",
    urlSlug: "kitswitch",
    name: "KitSwitch",
    eyebrow: "Swap puzzle",
    description:
      "Swap letters to rebuild six crossing words, and finish with swaps to spare.",
    longDescription:
      "Untangle a shuffled grid of six crossing words. Swap any two letters, read the color hints, and solve it in fifteen swaps or fewer. Every swap you save adds to your score.",
    heroImage: "/games/screens/kitswitch-dark.webp",
    status: "Ready To Play",
    draft: false,
    scoreHook:
      "Every swap left in the budget adds bonus value on top of the time-based core score.",
    features: [
      "Each board starts from six crossing five-letter words drawn from the shared bank.",
      "The opening shuffle stays solvable within the move budget because it is produced from controlled swaps.",
      "Verified accounts can save completed grids with their remaining swaps and finish time.",
    ],
    keywords: [
      "letter swap puzzle",
      "word swap game",
      "daily word puzzle",
      "browser word game",
      "crossing word puzzle",
    ],
    seoTitle: "KitSwitch – Daily Letter Swap Word Puzzle",
    seoDescription:
      "Swap letters to rebuild six crossing words in this free word puzzle. Finish with swaps to spare for a bigger score. Daily boards included.",
    genre: "Word",
    howToPlay: [
      "The grid hides six five-letter words: three across and three down.",
      "Swap any two letters to move them into place.",
      "Colors show which letters are right, in the wrong spot, or not in that word.",
      "You have a limited number of swaps. Every swap you save adds bonus points.",
    ],
    hasDaily: true,
  },
  {
    slug: "word-search",
    name: "Word Search",
    eyebrow: "Grid hunt",
    description:
      "Scan a fresh letter grid, lock the hidden words, and save the quickest verified clears.",
    longDescription:
      "Trace hidden words across a fresh grid, keep false lines down, and finish fast enough to save a better leaderboard run.",
    heroImage: "/games/screens/word-search-dark.webp",
    status: "Ready To Play",
    draft: false,
    scoreHook:
      "Fast clears and fewer bad selections preserve the most score for the leaderboard.",
    features: [
      "Fresh target words are pulled from the shared word bank and dropped into a new grid each run.",
      "Pointer drag support lets players trace horizontal, vertical, and diagonal words directly on the board.",
      "Verified accounts can save fully cleared grids with time and miss tracking in the score details.",
    ],
    keywords: [
      "word search",
      "hidden word game",
      "letter grid puzzle",
      "browser word search",
      "find the words",
    ],
    seoTitle: "Free Word Search – Daily Puzzles Online",
    seoDescription:
      "Find every hidden word in a fresh letter grid. Play a free daily word search or unlimited puzzles on desktop or mobile, no sign-up needed.",
    genre: "Word",
    howToPlay: [
      "Find every word from the list hidden in the letter grid.",
      "Words run across, down or diagonally.",
      "Drag from the first letter to the last to select a word.",
      "Wrong selections count against you, and faster clears score higher.",
      "Play the daily puzzle to compete on the same grid as everyone else.",
    ],
    hasDaily: true,
  },
  {
    slug: "oilcap",
    name: "Oilcap",
    eyebrow: "Pipe strategy",
    description:
      "Route oil from the source to the cap with a rolling queue of pipe pieces.",
    longDescription:
      "Pick from a queue of three pipe pieces, connect the oil source to the cap, then open the valve. Short, leak-free routes with moves to spare score highest.",
    heroImage: "/games/screens/oilcap-dark.webp",
    status: "Ready To Play",
    draft: false,
    scoreHook:
      "Seal the cap with moves to spare. Leaks and stray pipes cost points.",
    features: [
      "Pick a pipe from the queue, then place it on the board with a click, a tap or the keyboard.",
      "You have twelve moves. Once the route reaches the cap, open the valve whenever you are ready.",
      "Verified accounts can save their best deliveries to the leaderboard.",
    ],
    keywords: [
      "pipe game",
      "oilcap",
      "pipe puzzle",
      "strategy puzzle",
      "grid game",
    ],
    seoTitle: "Oilcap – Free Pipe Puzzle Game",
    seoDescription:
      "Connect the oil source to the cap with a queue of pipe pieces, then open the valve. A free pipe puzzle that rewards short, leak-free routes.",
    genre: "Puzzle",
    howToPlay: [
      "Oil enters on the left of row 3. The cap is on the right, on a different row each round.",
      "Pick one of three pipes from the queue and place it on an empty square.",
      "Pipes only connect where both ends meet. Open ends on the route will leak.",
      "When the route reaches the cap, open the valve. You can keep building first to plug leaks.",
      "You have twelve moves. Short, leak-free routes with moves left score highest.",
    ],
  },
  {
    slug: "acornsweeper",
    name: "AcornSweeper",
    eyebrow: "Classic minesweeper",
    description:
      "A twist on minesweeper where hidden acorns replace mines, and you can mark danger with squirrel icons instead of flags.",
    longDescription:
      "Avoid hidden acorns, flag danger with squirrel markers, and clear the field fast enough to post a verified score to the leaderboard.",
    heroImage: "/games/screens/acornsweeper-dark.webp",
    status: "Ready To Play",
    draft: false,
    scoreHook:
      "Each difficulty starts with a base score that drops over time, and only cleared fields can be saved.",
    features: [
      "Right-click hidden squares to plant squirrel flags, or switch into flag mode for touch play.",
      "Easy, medium, and hard each generate a fresh field with a safe first reveal zone.",
      "Verified accounts can save clean clears directly into the live leaderboard.",
    ],
    keywords: [
      "minesweeper",
      "browser minesweeper",
      "squirrel game",
      "acorn game",
      "puzzle grid",
    ],
    seoTitle: "AcornSweeper – Free Minesweeper Game",
    seoDescription:
      "A free minesweeper game with hidden acorns instead of mines. Clear easy, medium or hard fields, flag danger with squirrels and beat the clock.",
    genre: "Puzzle",
    howToPlay: [
      "Reveal every square that doesn't hide an acorn.",
      "Numbers show how many acorns touch that square, including diagonals.",
      "Right-click, or switch to flag mode on touch screens, to mark a suspected acorn with a squirrel.",
      "Your first reveal is always safe.",
      "Choose easy (9×9), medium (12×12) or hard (16×16). Faster clears score higher.",
    ],
  },
];

export function isListedGame(game: GameEntry) {
  return !game.draft;
}

export const listedGameCatalog = gameCatalog.filter(isListedGame);

export function getGameBySlug(slug: GameEntry["slug"]) {
  return gameCatalog.find((game) => game.slug === slug);
}

export function getSocialLinks() {
  return [
    env.socialXUrl
      ? { label: "X", icon: "/socialIcons/x2.svg", href: env.socialXUrl }
      : null,
    env.socialBlueskyUrl
      ? {
          label: "Bluesky",
          icon: "/socialIcons/bluesky.svg",
          href: env.socialBlueskyUrl,
        }
      : null,
    env.socialGithubUrl
      ? {
          label: "GitHub",
          icon: "/socialIcons/github.svg",
          href: env.socialGithubUrl,
        }
      : null,
  ].filter((item): item is { label: string; href: string; icon: string } =>
    Boolean(item),
  );
}

export function absoluteUrl(pathname = "/") {
  return new URL(pathname, siteConfig.url).toString();
}

export function formatDate(input: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(input));
}

type BuildMetadataInput = {
  title?: string;
  /** Use the title as-is, without the " | Boring Squirrel" suffix. */
  absoluteTitle?: boolean;
  description?: string;
  path?: string;
  /** false: leave images to an opengraph-image file in the route. */
  image?: string | null | false;
  keywords?: string[];
  type?: "website" | "article";
  publishedTime?: string;
  modifiedTime?: string;
  tags?: string[];
  noIndex?: boolean;
};

export function buildMetadata({
  title,
  absoluteTitle = false,
  description = siteConfig.description,
  path = "/",
  image = siteConfig.shareImage,
  keywords = siteConfig.defaultKeywords,
  type = "website",
  publishedTime,
  modifiedTime,
  tags,
  noIndex = false,
}: BuildMetadataInput): Metadata {
  const imageUrl =
    image === false ? null : absoluteUrl(image || siteConfig.shareImage);

  return {
    title: title && absoluteTitle ? { absolute: title } : title,
    description,
    alternates: {
      canonical: path,
    },
    keywords,
    robots: noIndex
      ? {
          index: false,
          follow: false,
        }
      : undefined,
    openGraph: {
      type,
      title: title ?? siteConfig.name,
      description,
      url: path,
      siteName: siteConfig.name,
      ...(imageUrl
        ? { images: [{ url: imageUrl, alt: title ?? siteConfig.name }] }
        : {}),
      ...(type === "article"
        ? {
            publishedTime,
            modifiedTime,
            authors: [siteConfig.defaultAuthor],
            tags,
          }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: title ?? siteConfig.name,
      description,
      ...(imageUrl ? { images: [imageUrl] } : {}),
    },
  };
}

export function gamePath(game: GameEntry) {
  return `/games/${game.urlSlug ?? game.slug}`;
}

/** URL for an internal game ID (e.g. "wordle" -> "/games/nutcracker"). */
export function gamePathForSlug(slug: string) {
  const game = gameCatalog.find((entry) => entry.slug === slug);
  return game ? gamePath(game) : `/games/${slug}`;
}

/** Per-game metadata. The share image comes from the route's opengraph-image. */
export function buildGameMetadata(game: GameEntry): Metadata {
  return buildMetadata({
    title: game.seoTitle,
    description: game.seoDescription,
    path: gamePath(game),
    image: false,
    keywords: game.keywords,
    // Unfinished games stay reachable by link but out of search results.
    noIndex: game.draft,
  });
}
