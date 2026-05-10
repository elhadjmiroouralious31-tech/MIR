import { useEffect } from "react";
import { useSiteSettings } from "@/lib/use-site-settings";

/**
 * يطبّق إعدادات المظهر (theme) المحفوظة في site_settings على الجذر.
 * المفاتيح المدعومة:
 *  - primary, gold, background, foreground (oklch أو hex/rgb)
 *  - fontBody, fontDisplay (أسماء عائلات Google Fonts)
 *  - fontWeightBody, fontWeightHeading (300..900)
 *  - fontScale (نسبة 0.85..1.4) — تكبير/تصغير عام للنص
 *  - radius (نسبة بالـ rem)
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const { settings } = useSiteSettings();
  const theme = (settings.theme ?? {}) as Record<string, any>;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;

    const setVar = (k: string, v?: string) => {
      if (v && String(v).trim()) root.style.setProperty(k, String(v));
      else root.style.removeProperty(k);
    };

    setVar("--primary", theme.primary);
    setVar("--primary-glow", theme.primaryGlow);
    setVar("--gold", theme.gold);
    setVar("--background", theme.background);
    setVar("--foreground", theme.foreground);

    if (theme.fontBody) setVar("--font-sans", `"${theme.fontBody}", system-ui, sans-serif`);
    if (theme.fontDisplay) setVar("--font-display", `"${theme.fontDisplay}", "${theme.fontBody ?? "Cairo"}", serif`);

    if (theme.fontScale) root.style.fontSize = `${Math.max(0.7, Math.min(1.6, Number(theme.fontScale)))}rem`;
    else root.style.fontSize = "";

    if (theme.radius) setVar("--radius", `${theme.radius}rem`);

    // ضخّ أوزان الخط عبر متغيرات مخصّصة + style global
    const styleId = "dynamic-theme-weights";
    let style = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!style) {
      style = document.createElement("style");
      style.id = styleId;
      document.head.appendChild(style);
    }
    style.textContent = `
      body { font-weight: ${theme.fontWeightBody ?? 400}; }
      h1,h2,h3,h4,h5,h6 { font-weight: ${theme.fontWeightHeading ?? 700}; }
    `;

    // تحميل خطوط Google ديناميكياً عند الحاجة
    if (theme.fontBody || theme.fontDisplay) {
      const families: string[] = [];
      if (theme.fontBody) families.push(`${theme.fontBody}:wght@300;400;500;600;700;800;900`);
      if (theme.fontDisplay && theme.fontDisplay !== theme.fontBody)
        families.push(`${theme.fontDisplay}:wght@400;500;600;700;800;900`);
      const href = `https://fonts.googleapis.com/css2?${families
        .map((f) => `family=${encodeURIComponent(f.replace(":wght", ":wght").replace(/ /g, "+"))}`)
        .join("&")}&display=swap`;
      const linkId = "dynamic-google-fonts";
      let link = document.getElementById(linkId) as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement("link");
        link.id = linkId;
        link.rel = "stylesheet";
        document.head.appendChild(link);
      }
      if (link.href !== href) link.href = href;
    }
  }, [JSON.stringify(theme)]);

  return <>{children}</>;
}
