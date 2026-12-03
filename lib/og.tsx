import { ImageResponse } from "next/og";
import { siteConfig, type GameEntry } from "@/lib/site";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/png";

type ShareCardInput = {
  kicker: string;
  title: string;
  subtitle: string;
  footer?: string;
};

/** 1200×630 share card in the site palette. Satori supports flexbox only. */
export function renderShareCard({ kicker, title, subtitle, footer }: ShareCardInput) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#faf8f5",
          color: "#1c1917",
          fontFamily: "sans-serif",
          borderTop: "16px solid #c2410c",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div
            style={{
              display: "flex",
              fontSize: 28,
              fontWeight: 600,
              letterSpacing: 2,
              textTransform: "uppercase",
              color: "#c2410c",
            }}
          >
            {kicker}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: title.length > 24 ? 76 : 96,
              fontWeight: 800,
              letterSpacing: -3,
              lineHeight: 1.02,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 34,
              lineHeight: 1.35,
              color: "#57534e",
              maxWidth: 980,
            }}
          >
            {subtitle}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 28,
            color: "#57534e",
          }}
        >
          <div style={{ display: "flex", fontWeight: 700, color: "#1c1917" }}>
            {siteConfig.name}
          </div>
          <div style={{ display: "flex" }}>
            {footer ?? "Free to play · No sign-up"}
          </div>
        </div>
      </div>
    ),
    ogSize,
  );
}

export function renderGameShareCard(game: GameEntry) {
  return renderShareCard({
    kicker: game.hasDaily ? `${game.eyebrow} · Daily puzzle` : game.eyebrow,
    title: game.name,
    subtitle: game.description,
  });
}
