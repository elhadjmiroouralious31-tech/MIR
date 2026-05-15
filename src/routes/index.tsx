import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, MapPin, Sparkles, Crown, Users, Star, Quote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useSiteSettings } from "@/lib/use-site-settings";
import { resolvePlaceImage } from "@/lib/place-images";
import heroImg from "@/assets/hero-oran.jpg";

type FeaturedPlace = {
  id: string;
  name: string;
  category: "mosque" | "shrine" | "church";
  description: string;
  image_url: string | null;
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "السياحة الدينية في ولاية وهران — الرئيسية" },
      {
        name: "description",
        content:
          "اكتشف رحلات السياحة الدينية في وهران: مساجد عثمانية، أضرحة صوفية، وكنائس عريقة. باقات بأسعار متعددة.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { settings } = useSiteSettings();
  const hero = settings.hero ?? {};
  const [stats, setStats] = useState({ places: 0, packages: 0, articles: 0 });
  const [featured, setFeatured] = useState<FeaturedPlace[]>([]);

  useEffect(() => {
    Promise.all([
      supabase.from("places").select("id", { count: "exact", head: true }),
      supabase.from("packages").select("id", { count: "exact", head: true }),
      supabase.from("articles").select("id", { count: "exact", head: true }).eq("published", true),
      supabase.from("places").select("id,name,category,description,image_url").order("display_order").limit(6),
    ]).then(([p, k, a, f]) => {
      setStats({
        places: p.count ?? 0,
        packages: k.count ?? 0,
        articles: a.count ?? 0,
      });
      setFeatured((f.data ?? []) as FeaturedPlace[]);
    });
  }, []);

  return (
    <>
      {/* HERO */}
      <section className="relative isolate overflow-hidden">
        <img
          src={heroImg}
          alt="مسجد عبد الحميد بن باديس في وهران عند الغروب"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-overlay" />
        <div className="container mx-auto px-4 py-28 md:py-40 md:px-6 text-primary-foreground">
          <div className="ornament-divider mb-6 max-w-xl">
            <Sparkles className="h-4 w-4" />
          </div>
          <h1 className="font-display text-4xl md:text-6xl font-bold leading-tight max-w-3xl drop-shadow-lg">
            {hero.title ?? "السياحة الدينية في ولاية وهران"}
          </h1>
          <p className="mt-6 max-w-2xl text-lg md:text-xl leading-relaxed opacity-95 drop-shadow">
            {hero.subtitle ??
              "اكتشف عبق التاريخ بين مساجد عثمانية، أضرحة صوفية، وكنائس عريقة في لؤلؤة الغرب الجزائري"}
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <Button asChild size="lg" className="bg-gradient-gold text-primary shadow-gold hover:opacity-90 font-semibold">
              <Link to="/packages">
                {hero.cta ?? "احجز جولتك الآن"}
                <ArrowLeft className="mr-2 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="bg-white/10 border-white/30 text-white hover:bg-white/20">
              <Link to="/places">استكشف المعالم</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="border-y border-border bg-card">
        <div className="container mx-auto grid grid-cols-3 px-4 py-8 md:px-6">
          <Stat n={stats.places} label="معلم ديني" />
          <Stat n={stats.packages} label="باقة سياحية" />
          <Stat n={stats.articles} label="مقال ومذكرة" />
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container mx-auto px-4 py-20 md:px-6">
        <SectionHeader title="تنوع روحي وثقافي" subtitle="ثلاث فئات من المعالم تروي تاريخ وهران" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {CATEGORIES.map((c) => (
            <Link
              key={c.slug}
              to="/places"
              search={{ category: c.slug } as any}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card p-8 shadow-soft transition-all hover:shadow-elegant hover:-translate-y-1"
            >
              <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-full bg-gradient-emerald text-gold shadow-gold">
                <c.icon className="h-6 w-6" />
              </div>
              <h3 className="font-display text-xl font-bold text-primary">{c.title}</h3>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{c.desc}</p>
              <div className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-gold">
                استكشف <ArrowLeft className="h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED PLACES — gallery with real images */}
      {featured.length > 0 && (
        <section className="bg-gradient-to-b from-secondary/30 to-background">
          <div className="container mx-auto px-4 py-20 md:px-6">
            <SectionHeader title="معالم لا تُفوَّت" subtitle="نخبة من أجمل الوجهات الدينية في وهران" />
            <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {featured.map((p) => {
                const img = resolvePlaceImage(p.image_url);
                return (
                  <Link
                    key={p.id}
                    to="/places"
                    className="group relative block aspect-[4/5] overflow-hidden rounded-2xl shadow-soft hover:shadow-elegant transition-all"
                  >
                    {img ? (
                      <img
                        src={img}
                        alt={p.name}
                        loading="lazy"
                        width={1280}
                        height={832}
                        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                    ) : (
                      <div className="absolute inset-0 bg-gradient-emerald" />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute bottom-0 right-0 left-0 p-5 text-white">
                      <span className="inline-block rounded-full bg-gold/90 px-3 py-1 text-[10px] font-bold text-primary">
                        {p.category === "mosque" ? "مسجد" : p.category === "shrine" ? "ضريح" : "كنيسة"}
                      </span>
                      <h4 className="mt-2 font-display text-lg font-bold drop-shadow">{p.name}</h4>
                    </div>
                  </Link>
                );
              })}
            </div>
            <div className="mt-10 text-center">
              <Button asChild size="lg" variant="outline" className="border-gold text-primary hover:bg-gold/10">
                <Link to="/places">شاهد جميع المعالم <ArrowLeft className="mr-2 h-4 w-4" /></Link>
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* PACKAGES TEASER */}
      <section className="bg-secondary/40">
        <div className="container mx-auto px-4 py-20 md:px-6">
          <SectionHeader title="باقات الجولات" subtitle="ثلاث فئات تناسب كل ميزانية وتفضيل" />
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              { name: "الباقة الأساسية", icon: Users, price: "4,500 دج", note: "حافلة + 3 أماكن" },
              { name: "الباقة المميزة", icon: Sparkles, price: "9,500 دج", note: "فان فاخرة + 5 أماكن" },
              { name: "الباقة الفاخرة", icon: Crown, price: "18,000 دج", note: "سيارة فاخرة + 8 أماكن" },
            ].map((p) => (
              <div key={p.name} className="rounded-2xl border border-border bg-card p-6 shadow-soft">
                <p.icon className="h-8 w-8 text-gold" />
                <h4 className="mt-4 font-display text-lg font-bold">{p.name}</h4>
                <p className="mt-1 text-sm text-muted-foreground">{p.note}</p>
                <p className="mt-4 font-display text-2xl text-primary">{p.price}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 text-center">
            <Button asChild size="lg" className="bg-gradient-emerald text-primary-foreground shadow-elegant">
              <Link to="/packages">عرض كل الباقات</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="container mx-auto px-4 py-20 md:px-6">
        <SectionHeader title="آراء زوارنا" subtitle="قصص من رحلات لا تُنسى عبر معالم وهران" />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t, i) => (
            <div key={i} className="relative rounded-2xl border border-border bg-card p-7 shadow-soft hover:shadow-elegant transition-all">
              <Quote className="absolute top-5 left-5 h-8 w-8 text-gold/20" />
              <div className="flex gap-1 text-gold">
                {[...Array(5)].map((_, k) => <Star key={k} className="h-4 w-4 fill-current" />)}
              </div>
              <p className="mt-4 text-sm leading-7 text-foreground/85">{t.text}</p>
              <div className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-emerald font-bold text-gold">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <div className="font-bold text-sm text-primary">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA FINAL */}
      <section className="relative overflow-hidden bg-gradient-emerald">
        <div className="absolute inset-0 opacity-30" style={{
          backgroundImage: "radial-gradient(circle at 30% 50%, rgba(212,175,55,.5) 0, transparent 50%)",
        }} />
        <div className="container mx-auto px-4 py-16 md:px-6 md:py-20 text-center text-primary-foreground relative">
          <h2 className="font-display text-3xl md:text-4xl font-bold drop-shadow-lg">
            جاهز لاكتشاف وهران الروحية؟
          </h2>
          <p className="mt-4 max-w-xl mx-auto leading-8 opacity-95">
            انضم إلى مئات الزوار الذين عاشوا تجارب لا تُنسى عبر تاريخ وثقافة لؤلؤة الغرب.
          </p>
          <Button asChild size="lg" className="mt-8 bg-gradient-gold text-primary shadow-gold hover:opacity-90 font-semibold">
            <Link to="/packages">احجز جولتك الآن <ArrowLeft className="mr-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="text-center">
      <div className="font-display text-3xl md:text-4xl font-bold text-primary">{n}+</div>
      <div className="mt-1 text-xs md:text-sm text-muted-foreground">{label}</div>
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="text-center">
      <div className="ornament-divider mx-auto max-w-md mb-4">
        <span className="text-gold text-lg">۞</span>
      </div>
      <h2 className="font-display text-3xl md:text-4xl font-bold text-primary">{title}</h2>
      <p className="mt-3 text-muted-foreground">{subtitle}</p>
    </div>
  );
}

const CATEGORIES = [
  {
    slug: "mosque",
    title: "المساجد التاريخية",
    desc: "من الجامع الكبير ابن باديس إلى مسجد الباي العثماني، اكتشف روائع العمارة الإسلامية في وهران.",
    icon: MapPin,
  },
  {
    slug: "shrine",
    title: "الأضرحة والزوايا الصوفية",
    desc: "ضريح سيدي الهواري والزوايا القادرية والتجانية: وجهات روحانية مفعمة بعبق التصوف.",
    icon: Sparkles,
  },
  {
    slug: "church",
    title: "الكنائس التاريخية",
    desc: "كنيسة سانتا كروز فوق جبل مرجاجو وكاتدرائيات المدينة: شواهد على الحقبة الاستعمارية.",
    icon: Crown,
  },
] as const;

const TESTIMONIALS = [
  {
    name: "أمينة بوعلام",
    role: "زائرة من الجزائر العاصمة",
    text: "تجربة لا تُنسى! المرشد كان مذهلاً وشرح تاريخ كل معلم بشغف. زيارة كنيسة سانتا كروز كانت ذروة الرحلة.",
  },
  {
    name: "Karim Belkacem",
    role: "Tourist from France",
    text: "Une découverte spirituelle incroyable. L'organisation était parfaite et les sites visités sont d'une beauté à couper le souffle.",
  },
  {
    name: "محمد العربي",
    role: "باحث في التاريخ الإسلامي",
    text: "زيارة مسجد الباي والزاوية القادرية أعطتني منظوراً جديداً لتاريخ الإسلام في الغرب الجزائري. ينصح بشدة.",
  },
] as const;
