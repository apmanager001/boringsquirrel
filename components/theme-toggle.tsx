"use client";

import { Moon, Sun } from "lucide-react";

import { DARK_THEME, LIGHT_THEME, THEME_STORAGE_KEY } from "@/lib/theme";

type ThemeToggleProps = {
  className?: string;
  showLabel?: boolean;
};

export function ThemeToggle({ className = "", showLabel = false }: ThemeToggleProps) {
  function toggleTheme() {
    const root = document.documentElement;
    const next =
      root.getAttribute("data-theme") === DARK_THEME ? LIGHT_THEME : DARK_THEME;

    root.setAttribute("data-theme", next);

    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked; the toggle still works for this page view.
    }
  }

  // Icons and labels swap through CSS (.theme-icon-*) so server and client
  // render identical markup and nothing mismatches on hydration.
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className={className}
    >
      <Sun className="theme-icon-dark size-4" aria-hidden />
      <Moon className="theme-icon-light size-4" aria-hidden />
      {showLabel ? (
        <>
          <span className="theme-icon-light">Dark mode</span>
          <span className="theme-icon-dark">Light mode</span>
        </>
      ) : null}
    </button>
  );
}
