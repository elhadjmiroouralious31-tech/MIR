import { useSiteSettings } from "@/lib/use-site-settings";

type Props = {
  size?: "sm" | "md" | "lg";
  showText?: boolean;
};

const SIZES = {
  sm: { box: "h-9 w-9", text: "text-lg" },
  md: { box: "h-10 w-10", text: "text-xl" },
  lg: { box: "h-12 w-12", text: "text-2xl" },
} as const;

export function BrandLogo({ size = "md", showText = true }: Props) {
  const { settings } = useSiteSettings();
  const brand = (settings.brand ?? {}) as {
    logo_url?: string;
    site_name?: string;
    site_tagline?: string;
  };
  const s = SIZES[size];
  const name = brand.site_name?.trim() || "السياحة الدينية";
  const tagline = brand.site_tagline?.trim() || "ولاية وهران";

  return (
    <div className="flex items-center gap-3">
      <div
        className={`${s.box} flex items-center justify-center rounded-full bg-gradient-emerald shadow-gold overflow-hidden ring-1 ring-gold/30`}
      >
        {brand.logo_url ? (
          <img
            src={brand.logo_url}
            alt={name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className={`text-gold font-display ${s.text}`}>و</span>
        )}
      </div>
      {showText && (
        <div className="hidden sm:block">
          <div className="font-display text-base font-bold leading-tight text-primary">
            {name}
          </div>
          <div className="text-[11px] text-muted-foreground">{tagline}</div>
        </div>
      )}
    </div>
  );
}
