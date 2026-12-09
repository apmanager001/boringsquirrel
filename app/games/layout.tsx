import type { CSSProperties, ReactNode } from "react";
import { Toaster } from "react-hot-toast";
import { GameInfoDrawerProvider } from "@/components/games/game-info-drawer";

type GamesLayoutProps = {
  children: ReactNode;
};

// Toasts take the theme's colours, so they match light and dark mode. Colours
// are CSS variables because react-hot-toast styles each toast inline.
// Border longhands only: mixing `border` with `borderColor` makes React warn.
const baseToastStyle: CSSProperties = {
  background: "var(--bs-surface)",
  color: "var(--color-base-content)",
  borderWidth: "1px",
  borderStyle: "solid",
  borderColor:
    "color-mix(in oklab, var(--color-base-content) 14%, transparent)",
  borderRadius: "var(--radius-box)",
  boxShadow: "var(--bs-shadow-hover)",
  padding: "0.75rem 1rem",
  maxWidth: "min(28rem, calc(100vw - 2rem))",
  fontSize: "0.95rem",
  fontWeight: 600,
  lineHeight: 1.45,
};

function toneStyle(tone: "success" | "error"): CSSProperties {
  return {
    ...baseToastStyle,
    borderColor: `color-mix(in oklab, var(--color-${tone}) 45%, transparent)`,
    background: `color-mix(in oklab, var(--color-${tone}) 10%, var(--bs-surface))`,
  };
}

export default function GamesLayout({ children }: GamesLayoutProps) {
  return (
    <>
      <Toaster
        position="top-center"
        gutter={10}
        containerStyle={{ top: "1rem" }}
        toastOptions={{
          duration: 4000,
          style: baseToastStyle,
          success: {
            style: toneStyle("success"),
            iconTheme: {
              primary: "var(--color-success)",
              secondary: "var(--color-success-content)",
            },
          },
          error: {
            duration: 5000,
            style: toneStyle("error"),
            iconTheme: {
              primary: "var(--color-error)",
              secondary: "var(--color-error-content)",
            },
          },
        }}
      />
      <GameInfoDrawerProvider>{children}</GameInfoDrawerProvider>
    </>
  );
}
