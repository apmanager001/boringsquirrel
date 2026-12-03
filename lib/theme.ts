export const THEME_STORAGE_KEY = "bs-theme";
export const LIGHT_THEME = "boringsquirrel";
export const DARK_THEME = "boringsquirrel-dark";

/**
 * Runs in <head> before first paint so the page never flashes the wrong theme.
 * Uses the saved choice, otherwise the visitor's system setting.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t!=="${LIGHT_THEME}"&&t!=="${DARK_THEME}"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"${DARK_THEME}":"${LIGHT_THEME}"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})();`;
