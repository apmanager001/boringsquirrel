import Script from "next/script";

export function AnalyticsScript() {
  return (
    <Script
      defer
      src="https://umami.coupgroup.com/stats.js"
      data-website-id="7281315f-7ec7-4371-b466-06731fcb1fca"
      strategy="afterInteractive"
    />
  );
}
