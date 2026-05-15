import { useEffect, useMemo, useRef, useState } from "react";
import { Search, X, FileText, BookOpen, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";

type Result = {
  kind: "article" | "book" | "memoire" | "article_pdf";
  id: string;
  title: string;
  excerpt: string;
  url?: string;
  date?: string;
};

const TYPE_LABEL: Record<Result["kind"], string> = {
  article: "مقالات",
  article_pdf: "مقالات PDF",
  book: "كتب",
  memoire: "مذكرات",
};

function useDebounced<T>(value: T, ms = 280) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

export function GlobalSearch({ onClose }: { onClose: () => void }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "article" | "book" | "memoire">("all");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const debounced = useDebounced(q, 280);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    const term = debounced.trim();
    if (term.length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    (async () => {
      const like = `%${term}%`;
      const [a, d] = await Promise.all([
        supabase
          .from("articles")
          .select("id,title,excerpt,content,created_at")
          .eq("published", true)
          .or(`title.ilike.${like},excerpt.ilike.${like},content.ilike.${like}`)
          .limit(15),
        (supabase.from("documents" as any) as any)
          .select("id,title,description,file_url,category,created_at,published")
          .eq("published", true)
          .or(`title.ilike.${like},description.ilike.${like}`)
          .limit(20),
      ]);
      if (cancelled) return;
      const items: Result[] = [];
      (a.data ?? []).forEach((r: any) =>
        items.push({
          kind: "article",
          id: r.id,
          title: r.title,
          excerpt: r.excerpt ?? "",
          date: r.created_at,
        }),
      );
      (d.data ?? []).forEach((r: any) =>
        items.push({
          kind: r.category === "book" ? "book" : r.category === "memoire" ? "memoire" : "article_pdf",
          id: r.id,
          title: r.title,
          excerpt: r.description ?? "",
          url: r.file_url,
          date: r.created_at,
        }),
      );
      setResults(items);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [debounced]);

  const filtered = useMemo(() => {
    if (filter === "all") return results;
    if (filter === "article") return results.filter((r) => r.kind === "article" || r.kind === "article_pdf");
    return results.filter((r) => r.kind === filter);
  }, [results, filter]);

  const grouped = useMemo(() => {
    const g: Record<string, Result[]> = {};
    filtered.forEach((r) => {
      g[r.kind] ??= [];
      g[r.kind].push(r);
    });
    return g;
  }, [filtered]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center p-4 pt-[10vh]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-card shadow-elegant border border-border overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-border p-3">
          <Search className="h-5 w-5 text-muted-foreground" />
          <Input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="ابحث في المقالات والكتب والمذكرات…"
            className="border-0 shadow-none focus-visible:ring-0 text-base"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          <button onClick={onClose} className="p-1 rounded hover:bg-accent" aria-label="إغلاق">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-1 p-2 border-b border-border overflow-x-auto">
          {([
            ["all", "الكل"],
            ["article", "مقالات"],
            ["book", "كتب"],
            ["memoire", "مذكرات"],
          ] as const).map(([v, l]) => (
            <button
              key={v}
              onClick={() => setFilter(v)}
              className={`px-3 py-1 rounded-full text-xs whitespace-nowrap transition-colors ${
                filter === v
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-accent"
              }`}
            >
              {l}
            </button>
          ))}
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {q.trim().length < 2 && (
            <p className="text-center text-xs text-muted-foreground py-8">اكتب حرفين على الأقل للبحث</p>
          )}
          {q.trim().length >= 2 && !loading && filtered.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-8">لا توجد نتائج لـ "{q}"</p>
          )}

          {Object.entries(grouped).map(([kind, list]) => (
            <div key={kind} className="mb-3">
              <div className="px-2 py-1 text-[11px] font-bold text-gold uppercase tracking-wide">
                {TYPE_LABEL[kind as Result["kind"]]} ({list.length})
              </div>
              <ul className="space-y-1">
                {list.map((r) => (
                  <li key={`${r.kind}-${r.id}`}>
                    {r.kind === "article" ? (
                      <a
                        href={`/articles?id=${r.id}`}
                        onClick={onClose}
                        className="flex gap-3 p-2 rounded-lg hover:bg-accent transition-colors"
                      >
                        <BookOpen className="h-4 w-4 mt-1 text-primary shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium text-sm truncate">{r.title}</div>
                          <div className="text-xs text-muted-foreground truncate">{r.excerpt}</div>
                        </div>
                      </a>
                    ) : (
                      <a
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        onClick={onClose}
                        className="flex gap-3 p-2 rounded-lg hover:bg-accent transition-colors"
                      >
                        <FileText className="h-4 w-4 mt-1 text-gold shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium text-sm truncate">{r.title}</div>
                          <div className="text-xs text-muted-foreground truncate">{r.excerpt}</div>
                        </div>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
