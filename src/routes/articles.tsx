import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Calendar, User, BookOpen, X, Search, FileText, Download, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";

type Article = {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  image_url: string | null;
  created_at: string;
};

type Doc = {
  id: string;
  title: string;
  description: string;
  file_url: string;
  file_type: "local" | "url";
  category: "book" | "article" | "memoire";
  cover_url: string | null;
  size_bytes: number;
  downloads_count: number;
  created_at: string;
};

const TABS = [
  { v: "all", l: "الكل" },
  { v: "article", l: "مقالات" },
  { v: "book", l: "كتب" },
  { v: "memoire", l: "مذكرات" },
] as const;

export const Route = createFileRoute("/articles")({
  head: () => ({
    meta: [
      { title: "مقالات وكتب ومذكرات — السياحة الدينية في وهران" },
      {
        name: "description",
        content:
          "مكتبة من المقالات والكتب والمذكرات حول التاريخ الديني والمعالم الإسلامية والمسيحية في ولاية وهران.",
      },
    ],
  }),
  component: ArticlesPage,
});

function formatSize(bytes: number) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function ArticlesPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [active, setActive] = useState<Article | null>(null);
  const [previewDoc, setPreviewDoc] = useState<Doc | null>(null);
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["v"]>("all");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      supabase
        .from("articles")
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false }),
      (supabase.from("documents" as any) as any)
        .select("*")
        .eq("published", true)
        .order("created_at", { ascending: false }),
    ]).then(([a, d]) => {
      setArticles((a.data ?? []) as Article[]);
      setDocs((d.data ?? []) as Doc[]);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (!active && !previewDoc) return;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setActive(null);
        setPreviewDoc(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [active, previewDoc]);

  const filteredArticles = useMemo(() => {
    if (tab !== "all" && tab !== "article") return [];
    const ql = q.toLowerCase();
    return articles.filter(
      (a) => !ql || a.title.toLowerCase().includes(ql) || a.excerpt.toLowerCase().includes(ql),
    );
  }, [articles, q, tab]);

  const filteredDocs = useMemo(() => {
    const ql = q.toLowerCase();
    return docs.filter((d) => {
      if (tab !== "all" && tab !== d.category) return false;
      return !ql || d.title.toLowerCase().includes(ql) || d.description.toLowerCase().includes(ql);
    });
  }, [docs, q, tab]);

  async function handleDownload(d: Doc) {
    await supabase.rpc("increment_document_downloads" as any, { _id: d.id });
    window.open(d.file_url, "_blank");
    setDocs((s) => s.map((x) => (x.id === d.id ? { ...x, downloads_count: x.downloads_count + 1 } : x)));
  }

  return (
    <>
      <section className="relative isolate overflow-hidden bg-gradient-emerald">
        <div
          className="absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 30% 30%, rgba(212,175,55,.5) 0, transparent 45%), radial-gradient(circle at 70% 70%, rgba(255,255,255,.3) 0, transparent 45%)",
          }}
        />
        <div className="container mx-auto px-4 py-16 md:px-6 md:py-24 text-primary-foreground relative">
          <div className="ornament-divider mx-auto max-w-md mb-4 text-gold/80">
            <span className="text-gold text-lg">۞</span>
          </div>
          <h1 className="text-center font-display text-4xl md:text-5xl lg:text-6xl font-bold drop-shadow-lg">
            المكتبة
          </h1>
          <p className="mt-4 text-center max-w-2xl mx-auto leading-7 opacity-95">
            مقالات وكتب ومذكرات حول التاريخ الديني والمعالم التاريخية في ولاية وهران.
          </p>

          <div className="mt-8 mx-auto max-w-md relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="ابحث في المكتبة…"
              className="pr-10 bg-white/95 text-foreground border-0 shadow-elegant"
            />
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {TABS.map((t) => (
              <button
                key={t.v}
                onClick={() => setTab(t.v)}
                className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  tab === t.v
                    ? "bg-gold text-gold-foreground"
                    : "bg-white/15 text-primary-foreground hover:bg-white/25"
                }`}
              >
                {t.l}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 md:px-6 md:py-16 space-y-12">
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : (
          <>
            {filteredDocs.length > 0 && (
              <section>
                <h2 className="font-display text-2xl font-bold text-primary mb-5">
                  📚 الكتب والمذكرات والمقالات (PDF)
                </h2>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {filteredDocs.map((d) => (
                    <article
                      key={d.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all hover:shadow-elegant hover:-translate-y-1"
                    >
                      <div className="aspect-[16/10] overflow-hidden bg-gradient-to-br from-primary/10 to-gold/20 relative flex items-center justify-center">
                        {d.cover_url ? (
                          <img
                            src={d.cover_url}
                            alt={d.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <FileText className="h-16 w-16 text-gold/70" />
                        )}
                        <span className="absolute top-2 right-2 rounded-full bg-gold/95 px-3 py-1 text-[10px] font-bold text-gold-foreground">
                          {d.category === "book" ? "كتاب" : d.category === "memoire" ? "مذكرة" : "مقال PDF"}
                        </span>
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        <h3 className="font-display text-lg font-bold text-primary leading-snug line-clamp-2">
                          {d.title}
                        </h3>
                        <p className="mt-2 text-sm leading-7 text-muted-foreground line-clamp-3 flex-1">
                          {d.description}
                        </p>
                        <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                          <span>{formatSize(d.size_bytes)}</span>
                          <span className="flex items-center gap-1">
                            <Download className="h-3 w-3" /> {d.downloads_count}
                          </span>
                        </div>
                        <div className="mt-4 flex gap-2">
                          <button
                            onClick={() => setPreviewDoc(d)}
                            className="flex-1 flex items-center justify-center gap-1 rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-accent transition-colors"
                          >
                            <Eye className="h-3 w-3" /> معاينة
                          </button>
                          <button
                            onClick={() => handleDownload(d)}
                            className="flex-1 flex items-center justify-center gap-1 rounded-md bg-gradient-emerald text-primary-foreground px-3 py-2 text-xs font-semibold hover:opacity-90 transition-opacity"
                          >
                            <Download className="h-3 w-3" /> تحميل
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {filteredArticles.length > 0 && (
              <section>
                <h2 className="font-display text-2xl font-bold text-primary mb-5">📝 المقالات</h2>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredArticles.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setActive(a)}
                      className="text-right group flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-soft transition-all hover:shadow-elegant hover:-translate-y-1"
                    >
                      {a.image_url ? (
                        <div className="aspect-[16/10] overflow-hidden bg-muted">
                          <img
                            src={a.image_url}
                            alt={a.title}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      ) : (
                        <div className="aspect-[16/10] bg-gradient-emerald flex items-center justify-center">
                          <BookOpen className="h-12 w-12 text-gold/70" />
                        </div>
                      )}
                      <div className="p-6 flex-1 flex flex-col">
                        <span className="inline-block self-start rounded-full bg-gold/15 px-3 py-1 text-xs font-medium text-gold">
                          {a.category}
                        </span>
                        <h3 className="mt-3 font-display text-lg font-bold text-primary group-hover:text-gold transition-colors leading-snug">
                          {a.title}
                        </h3>
                        <p className="mt-2 text-sm leading-7 text-muted-foreground line-clamp-3 flex-1">
                          {a.excerpt}
                        </p>
                        <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" /> {a.author || "مجهول"}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(a.created_at).toLocaleDateString("ar-DZ")}
                          </span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {filteredArticles.length === 0 && filteredDocs.length === 0 && (
              <div className="py-20 text-center">
                <BookOpen className="mx-auto h-12 w-12 text-muted-foreground" />
                <p className="mt-4 text-muted-foreground">
                  {q ? "لا توجد نتائج مطابقة." : "لا يوجد محتوى منشور بعد."}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* ARTICLE MODAL */}
      {active && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={() => setActive(null)}
        >
          <article
            className="relative my-8 w-full max-w-3xl overflow-hidden rounded-2xl bg-card shadow-elegant"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActive(null)}
              className="absolute top-3 left-3 z-10 rounded-full bg-black/50 p-2 text-white hover:bg-black/70"
              aria-label="إغلاق"
            >
              <X className="h-5 w-5" />
            </button>
            {active.image_url && (
              <div className="aspect-[16/9] overflow-hidden">
                <img src={active.image_url} alt={active.title} className="h-full w-full object-cover" />
              </div>
            )}
            <div className="p-6 md:p-10">
              <span className="inline-block rounded-full bg-gold/20 px-3 py-1 text-xs font-bold text-gold">
                {active.category}
              </span>
              <h2 className="mt-3 font-display text-2xl md:text-3xl font-bold text-primary leading-tight">
                {active.title}
              </h2>
              <div className="mt-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <User className="h-3 w-3" /> {active.author || "مجهول"}
                </span>
                <span className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {new Date(active.created_at).toLocaleDateString("ar-DZ")}
                </span>
              </div>
              <div className="mt-6 font-serif-ar text-base md:text-lg leading-9 text-foreground/90 whitespace-pre-wrap">
                {active.content || active.excerpt}
              </div>
            </div>
          </article>
        </div>
      )}

      {/* PDF PREVIEW */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2 md:p-6"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="relative w-full max-w-5xl h-full bg-card rounded-xl overflow-hidden shadow-elegant flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 p-3 border-b border-border bg-card">
              <h3 className="font-display font-bold text-primary truncate">{previewDoc.title}</h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => handleDownload(previewDoc)}
                  className="rounded-md bg-gradient-emerald text-primary-foreground px-3 py-1.5 text-xs font-semibold flex items-center gap-1"
                >
                  <Download className="h-3 w-3" /> تحميل
                </button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="rounded-md p-2 hover:bg-accent"
                  aria-label="إغلاق"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <iframe
              src={previewDoc.file_url}
              title={previewDoc.title}
              className="flex-1 w-full bg-muted"
            />
          </div>
        </div>
      )}
    </>
  );
}
