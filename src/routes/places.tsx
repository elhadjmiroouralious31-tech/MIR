import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { MapPin, Sparkles, Crown, X, BookOpen, ImageIcon, FileText } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { resolvePlaceImage } from "@/lib/place-images";
import { PlaceComments } from "@/components/site/PlaceComments";

type Place = {
  id: string;
  name: string;
  category: "mosque" | "shrine" | "church";
  description: string;
  history: string | null;
  image_url: string | null;
  location: string | null;
  pdf_url: string | null;
};

const CATS = [
  { key: "all", label: "الكل", icon: Sparkles },
  { key: "mosque", label: "المساجد", icon: MapPin },
  { key: "shrine", label: "الأضرحة والزوايا", icon: Sparkles },
  { key: "church", label: "الكنائس", icon: Crown },
] as const;

export const Route = createFileRoute("/places")({
  validateSearch: (s: Record<string, unknown>): { category?: string } => ({
    category: (s.category as string) || undefined,
  }),
  head: () => ({
    meta: [
      { title: "المعالم الدينية في وهران — مساجد، أضرحة، كنائس" },
      {
        name: "description",
        content:
          "دليل شامل لأهم المعالم الدينية في ولاية وهران: مساجد عثمانية، أضرحة صوفية، وكنائس استعمارية تاريخية.",
      },
    ],
  }),
  component: PlacesPage,
});

function PlacesPage() {
  const search = Route.useSearch();
  const [places, setPlaces] = useState<Place[]>([]);
  const [filter, setFilter] = useState<string>(search.category ?? "all");
  const [loading, setLoading] = useState(true);
  const [active, setActive] = useState<Place | null>(null);

  useEffect(() => {
    setLoading(true);
    supabase
      .from("places")
      .select("*")
      .order("display_order")
      .then(({ data }) => {
        setPlaces((data ?? []) as Place[]);
        setLoading(false);
      });
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: places.length, mosque: 0, shrine: 0, church: 0 };
    places.forEach((p) => (c[p.category] = (c[p.category] ?? 0) + 1));
    return c;
  }, [places]);

  const filtered = filter === "all" ? places : places.filter((p) => p.category === filter);

  return (
    <>
      {/* HEADER BANNER */}
      <section className="relative isolate overflow-hidden bg-gradient-emerald">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage:
            "radial-gradient(circle at 20% 30%, rgba(255,255,255,.4) 0, transparent 40%), radial-gradient(circle at 80% 70%, rgba(212,175,55,.4) 0, transparent 40%)",
        }} />
        <div className="container mx-auto px-4 py-16 md:px-6 md:py-24 text-primary-foreground relative">
          <div className="ornament-divider mx-auto max-w-md mb-4 text-gold/80">
            <span className="text-gold text-lg">۞</span>
          </div>
          <h1 className="text-center font-display text-4xl md:text-5xl lg:text-6xl font-bold drop-shadow-lg">
            المعالم الدينية في وهران
          </h1>
          <p className="mt-4 text-center max-w-2xl mx-auto leading-7 opacity-95">
            من المساجد العثمانية إلى الأضرحة الصوفية والكنائس الاستعمارية —
            رحلة عبر طبقات تاريخ لؤلؤة الغرب الجزائري.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 md:px-6 md:py-16">
        {/* FILTER PILLS */}
        <div className="flex flex-wrap justify-center gap-2">
          {CATS.map((c) => {
            const isActive = filter === c.key;
            return (
              <button
                key={c.key}
                onClick={() => setFilter(c.key)}
                className={`group inline-flex items-center gap-2 rounded-full border px-5 py-2 text-sm font-medium transition-all ${
                  isActive
                    ? "border-transparent bg-gradient-emerald text-primary-foreground shadow-elegant"
                    : "border-border bg-card text-foreground/80 hover:border-gold/50 hover:text-primary"
                }`}
              >
                <c.icon className="h-4 w-4" />
                {c.label}
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  isActive ? "bg-white/25 text-white" : "bg-muted text-muted-foreground"
                }`}>
                  {counts[c.key] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="aspect-[4/3] animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-20 text-center">
            <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground" />
            <p className="mt-4 text-muted-foreground">لا توجد معالم في هذه الفئة بعد.</p>
          </div>
        ) : (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p, idx) => {
              const img = resolvePlaceImage(p.image_url);
              return (
                <article
                  key={p.id}
                  className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all hover:shadow-elegant hover:-translate-y-1"
                  style={{ animationDelay: `${idx * 60}ms` }}
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-gradient-emerald">
                    {img ? (
                      <img
                        src={img}
                        alt={p.name}
                        loading="lazy"
                        width={1280}
                        height={832}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-gold">
                        <span className="font-display text-6xl">۞</span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                    <span className="absolute top-3 right-3 rounded-full bg-gold/95 px-3 py-1 text-[11px] font-bold text-primary shadow">
                      {labelFor(p.category)}
                    </span>
                    <div className="absolute bottom-4 right-4 left-4 text-white">
                      <h3 className="font-display text-lg font-bold leading-snug drop-shadow-lg">
                        {p.name}
                      </h3>
                      {p.location && (
                        <div className="mt-1 flex items-center gap-1 text-xs opacity-90">
                          <MapPin className="h-3 w-3" />
                          {p.location}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="p-5">
                    <p className="text-sm leading-7 text-muted-foreground line-clamp-3">
                      {p.description}
                    </p>
                    <button
                      onClick={() => setActive(p)}
                      className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-gold hover:text-primary transition-colors"
                    >
                      <BookOpen className="h-4 w-4" />
                      اقرأ التفاصيل والتاريخ
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* DETAIL MODAL */}
      {active && <PlaceModal place={active} onClose={() => setActive(null)} />}
    </>
  );
}

function PlaceModal({ place, onClose }: { place: Place; onClose: () => void }) {
  const img = resolvePlaceImage(place.image_url);
  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-card shadow-elegant"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-3 left-3 z-10 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
          aria-label="إغلاق"
        >
          <X className="h-5 w-5" />
        </button>
        {img && (
          <div className="aspect-[16/10] overflow-hidden">
            <img src={img} alt={place.name} className="h-full w-full object-cover" />
          </div>
        )}
        <div className="p-6 md:p-8">
          <span className="inline-block rounded-full bg-gold/20 px-3 py-1 text-xs font-bold text-gold">
            {labelFor(place.category)}
          </span>
          <h2 className="mt-3 font-display text-2xl md:text-3xl font-bold text-primary">
            {place.name}
          </h2>
          {place.location && (
            <div className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              {place.location}
            </div>
          )}
          <p className="mt-5 text-base leading-8 text-foreground/90">{place.description}</p>
          {place.history && (
            <div className="mt-6 rounded-xl border border-gold/30 bg-gold/5 p-5">
              <h3 className="font-display text-lg font-bold text-primary flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-gold" />
                نبذة تاريخية
              </h3>
              <p className="mt-3 text-sm leading-8 text-foreground/85">{place.history}</p>
            </div>
          )}
          {place.pdf_url && (
            <a
              href={place.pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-gold/40 bg-gold/10 px-4 py-2 text-sm font-semibold text-primary hover:bg-gold/20 transition-colors"
            >
              <FileText className="h-4 w-4 text-gold" />
              تحميل الكتيب التعريفي (PDF)
            </a>
          )}

          <div className="mt-8 border-t border-border pt-6">
            <h3 className="font-display text-lg font-bold text-primary mb-4">
              التعليقات والتقييم
            </h3>
            <PlaceComments placeId={place.id} />
          </div>
        </div>
      </div>
    </div>
  );
}

function labelFor(c: Place["category"]) {
  return c === "mosque" ? "مسجد" : c === "shrine" ? "ضريح / زاوية" : "كنيسة";
}
