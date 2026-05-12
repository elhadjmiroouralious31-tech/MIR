import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Trash2, Plus, Save, Download, Upload } from "lucide-react";
import { MediaUploader } from "@/components/admin/MediaUploader";

/* ---------- helpers ---------- */
export function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-soft space-y-3">
      <h3 className="font-display text-lg font-bold text-primary">{title}</h3>
      {children}
    </div>
  );
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-1"><Label>{label}</Label>{children}</div>;
}
function Loading() { return <div className="text-center text-muted-foreground py-12">جارٍ التحميل…</div>; }

/* ---------- BACKUP / EXPORT ---------- */
async function downloadBackup() {
  toast.info("جارٍ تجهيز الملف…");
  const [settings, places, packages, articles] = await Promise.all([
    supabase.from("site_settings").select("*"),
    supabase.from("places").select("*").order("display_order"),
    supabase.from("packages").select("*").order("display_order"),
    supabase.from("articles").select("*").order("created_at", { ascending: false }),
  ]);
  const payload = {
    exported_at: new Date().toISOString(),
    version: 1,
    site_settings: settings.data ?? [],
    places: places.data ?? [],
    packages: packages.data ?? [],
    articles: articles.data ?? [],
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `oran-tourism-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast.success("تم تنزيل النسخة الاحتياطية");
}

export function ExportTab() {
  const [importing, setImporting] = useState(false);

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!confirm("سيتم استبدال محتوى الموقع بمحتوى الملف. متابعة؟")) return;
    setImporting(true);
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const tables: [string, any[]][] = [
        ["site_settings", data.site_settings ?? []],
        ["places", data.places ?? []],
        ["packages", data.packages ?? []],
        ["articles", data.articles ?? []],
      ];
      for (const [table, rows] of tables) {
        if (rows.length === 0) continue;
        const { error } = await supabase.from(table as any).upsert(rows);
        if (error) throw new Error(`${table}: ${error.message}`);
      }
      toast.success("تم استيراد البيانات بنجاح");
    } catch (err: any) {
      toast.error(err.message ?? "فشل الاستيراد");
    } finally {
      setImporting(false);
      e.target.value = "";
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card title="📥 تنزيل نسخة احتياطية">
        <p className="text-sm text-muted-foreground leading-7">
          نزّل ملف JSON يحتوي على كل محتوى الموقع (الإعدادات، المعالم، الباقات، المقالات).
        </p>
        <Button onClick={downloadBackup} variant="outline" className="gap-2">
          <Download className="h-4 w-4" /> تنزيل الآن
        </Button>
      </Card>

      <Card title="📤 استيراد من ملف">
        <p className="text-sm text-muted-foreground leading-7">
          ارفع ملف JSON تم تصديره مسبقاً.
          <br />
          <span className="text-destructive">⚠️ سيتم استبدال السجلات الموجودة بنفس المعرّف.</span>
        </p>
        <label className="flex items-center justify-center gap-2 cursor-pointer rounded-md border-2 border-dashed border-border bg-muted/30 p-6 text-sm hover:bg-muted/50 transition-colors">
          <Upload className="h-4 w-4" />
          {importing ? "جارٍ الاستيراد…" : "اختر ملف JSON"}
          <input type="file" accept="application/json" onChange={handleImport} disabled={importing} className="hidden" />
        </label>
      </Card>

      <Card title="💻 تنزيل الكود المصدري للمشروع">
        <p className="text-sm text-muted-foreground leading-7">
          لتنزيل الكود الكامل وتعديله من حاسوبك:
        </p>
        <ol className="text-sm text-muted-foreground leading-8 list-decimal pr-5 space-y-1">
          <li>افتح قائمة <b>GitHub</b> في Lovable من أعلى الصفحة</li>
          <li>اضغط <b>Connect to GitHub</b> لربط المستودع</li>
          <li>من حاسوبك: <code dir="ltr" className="bg-muted px-2 py-0.5 rounded text-xs">git clone</code></li>
          <li>عدّل ثم <code dir="ltr" className="bg-muted px-2 py-0.5 rounded text-xs">git push</code></li>
        </ol>
      </Card>

      <Card title="🔐 الوصول لقاعدة البيانات">
        <p className="text-sm text-muted-foreground leading-7">
          للوصول المباشر لقاعدة البيانات والمستخدمين، استخدم زر <b>View Backend</b> في أعلى محرر Lovable.
        </p>
      </Card>
    </div>
  );
}

/* ---------- SETTINGS ---------- */
const CONTACT_FIELDS: Array<{ key: string; label: string; placeholder?: string; hint?: string }> = [
  { key: "phone", label: "رقم الهاتف", placeholder: "+213 555 000 000" },
  { key: "email", label: "البريد الإلكتروني", placeholder: "contact@example.com" },
  { key: "address", label: "العنوان", placeholder: "وهران، الجزائر" },
  { key: "whatsapp", label: "WhatsApp", placeholder: "213555000000 أو رابط wa.me", hint: "أدخل الرقم بدون + أو رابطاً مباشراً" },
  { key: "telegram", label: "Telegram", placeholder: "@username أو رابط t.me", hint: "أدخل اسم المستخدم أو رابطاً مباشراً" },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/..." },
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/..." },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/..." },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@..." },
];

export function SettingsTab() {
  const [hero, setHero] = useState<any>({ title: "", subtitle: "", cta: "" });
  const [brand, setBrand] = useState<any>({ logo_url: "", site_name: "", site_tagline: "" });
  const [about, setAbout] = useState<any>({ title: "", subtitle: "", content: "", image_url: "" });
  const [contact, setContact] = useState<any>(
    Object.fromEntries(CONTACT_FIELDS.map((f) => [f.key, ""]))
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase.from("site_settings").select("*").then(({ data }) => {
      const map: any = {}; (data ?? []).forEach((r: any) => (map[r.key] = r.value));
      setHero((h: any) => ({ ...h, ...(map.hero ?? {}) }));
      setBrand((b: any) => ({ ...b, ...(map.brand ?? {}) }));
      setAbout((a: any) => ({ ...a, ...(map.about ?? {}) }));
      setContact((c: any) => ({ ...c, ...(map.contact ?? {}) }));
      setLoading(false);
    });
  }, []);

  async function save(key: string, value: any) {
    const { error } = await supabase.from("site_settings").upsert({ key, value });
    if (error) toast.error(error.message); else toast.success("تم الحفظ");
  }

  if (loading) return <Loading />;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card title="🎨 العلامة التجارية (اللوغو والاسم)">
        <Field label="اسم الموقع">
          <Input value={brand.site_name ?? ""} placeholder="السياحة الدينية" onChange={(e) => setBrand({ ...brand, site_name: e.target.value })} />
        </Field>
        <Field label="الوصف المختصر">
          <Input value={brand.site_tagline ?? ""} placeholder="ولاية وهران" onChange={(e) => setBrand({ ...brand, site_tagline: e.target.value })} />
        </Field>
        <MediaUploader
          value={brand.logo_url}
          onChange={(url) => setBrand({ ...brand, logo_url: url })}
          label="اللوغو (يحل محل الدائرة الخضراء)"
          defaultMaxWidth={400}
          defaultQuality={0.92}
        />
        <Button onClick={() => save("brand", brand)} className="bg-gradient-emerald text-primary-foreground">
          <Save className="ml-2 h-4 w-4" />حفظ العلامة
        </Button>
      </Card>

      <Card title="القسم الرئيسي (Hero)">
        <Field label="العنوان"><Input value={hero.title ?? ""} onChange={(e) => setHero({ ...hero, title: e.target.value })} /></Field>
        <Field label="العنوان الفرعي"><Textarea rows={3} value={hero.subtitle ?? ""} onChange={(e) => setHero({ ...hero, subtitle: e.target.value })} /></Field>
        <Field label="نص الزر"><Input value={hero.cta ?? ""} onChange={(e) => setHero({ ...hero, cta: e.target.value })} /></Field>
        <Button onClick={() => save("hero", hero)} className="bg-gradient-emerald text-primary-foreground"><Save className="ml-2 h-4 w-4" />حفظ</Button>
      </Card>

      <Card title="📞 معلومات التواصل والروابط الاجتماعية">
        <p className="text-xs text-muted-foreground leading-6">
          اترك أي حقل فارغاً ليُخفى من الموقع تلقائياً. روابط WhatsApp و Telegram تظهر كأزرار عائمة في الموقع.
        </p>
        {CONTACT_FIELDS.map((f) => (
          <Field key={f.key} label={f.label}>
            <Input
              dir="ltr"
              placeholder={f.placeholder}
              value={contact[f.key] ?? ""}
              onChange={(e) => setContact({ ...contact, [f.key]: e.target.value })}
            />
            {f.hint && <p className="text-[11px] text-muted-foreground mt-1">{f.hint}</p>}
          </Field>
        ))}
        <Button onClick={() => save("contact", contact)} className="bg-gradient-emerald text-primary-foreground">
          <Save className="ml-2 h-4 w-4" />حفظ التواصل
        </Button>
      </Card>

      <Card title="📖 صفحة 'من نحن'">
        <Field label="العنوان">
          <Input value={about.title ?? ""} placeholder="من نحن" onChange={(e) => setAbout({ ...about, title: e.target.value })} />
        </Field>
        <Field label="العنوان الفرعي">
          <Input value={about.subtitle ?? ""} placeholder="رحلات روحانية وتاريخية" onChange={(e) => setAbout({ ...about, subtitle: e.target.value })} />
        </Field>
        <Field label="المحتوى الكامل">
          <Textarea
            rows={10}
            value={about.content ?? ""}
            placeholder="اكتب نص صفحة من نحن هنا… يدعم الفقرات المتعددة"
            onChange={(e) => setAbout({ ...about, content: e.target.value })}
          />
        </Field>
        <MediaUploader
          value={about.image_url}
          onChange={(url) => setAbout({ ...about, image_url: url })}
          label="صورة الصفحة (اختيارية)"
        />
        <Button onClick={() => save("about", about)} className="bg-gradient-emerald text-primary-foreground">
          <Save className="ml-2 h-4 w-4" />حفظ صفحة من نحن
        </Button>
      </Card>
    </div>
  );
}

/* ---------- PLACES ---------- */
export function PlacesTab() {
  const [items, setItems] = useState<any[]>([]);
  const reload = () => supabase.from("places").select("*").order("display_order").then(({ data }) => setItems(data ?? []));
  useEffect(() => { reload(); }, []);

  async function add() {
    const { error } = await supabase.from("places").insert({ name: "معلم جديد", category: "mosque" });
    if (error) toast.error(error.message); else { toast.success("أُضيف"); reload(); }
  }
  async function remove(id: string) {
    if (!confirm("حذف هذا المعلم؟")) return;
    await supabase.from("places").delete().eq("id", id); reload();
  }

  return (
    <div className="space-y-4">
      <Button onClick={add} className="bg-gradient-emerald text-primary-foreground"><Plus className="ml-2 h-4 w-4" />إضافة معلم</Button>
      {items.map((p) => (
        <PlaceEditor key={p.id} initial={p} onDelete={() => remove(p.id)} />
      ))}
    </div>
  );
}

function PlaceEditor({ initial, onDelete }: { initial: any; onDelete: () => void }) {
  const [p, setP] = useState(initial);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  async function save() {
    const { error } = await supabase.from("places").update({
      name: p.name, category: p.category, description: p.description,
      history: p.history, image_url: p.image_url, location: p.location,
      pdf_url: p.pdf_url,
    }).eq("id", p.id);
    if (error) toast.error(error.message); else toast.success("حُفظ");
  }
  async function uploadPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== "application/pdf") return toast.error("الملف يجب أن يكون PDF");
    if (file.size > 25 * 1024 * 1024) return toast.error("الحجم أكبر من 25MB");
    setUploadingPdf(true);
    try {
      const path = `places/${p.id}/${Date.now()}-${file.name}`;
      const { error } = await supabase.storage.from("documents").upload(path, file, { upsert: true, contentType: "application/pdf" });
      if (error) throw error;
      const { data } = supabase.storage.from("documents").getPublicUrl(path);
      setP({ ...p, pdf_url: data.publicUrl });
      await supabase.from("places").update({ pdf_url: data.publicUrl }).eq("id", p.id);
      toast.success("تم رفع الملف");
    } catch (err: any) {
      toast.error(err.message ?? "فشل الرفع");
    } finally {
      setUploadingPdf(false);
      e.target.value = "";
    }
  }
  return (
    <Card title={p.name}>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="الاسم"><Input value={p.name ?? ""} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
        <Field label="الفئة">
          <select value={p.category} onChange={(e) => setP({ ...p, category: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
            <option value="mosque">مسجد</option><option value="shrine">ضريح/زاوية</option><option value="church">كنيسة</option>
          </select>
        </Field>
      </div>
      <Field label="الموقع"><Input value={p.location ?? ""} onChange={(e) => setP({ ...p, location: e.target.value })} /></Field>
      <Field label="الوصف"><Textarea rows={3} value={p.description ?? ""} onChange={(e) => setP({ ...p, description: e.target.value })} /></Field>
      <Field label="السياق التاريخي"><Textarea rows={3} value={p.history ?? ""} onChange={(e) => setP({ ...p, history: e.target.value })} /></Field>
      <MediaUploader value={p.image_url} onChange={(url) => setP({ ...p, image_url: url })} label="صورة المعلم" />
      <Field label="ملف PDF (كتيب تعريفي / مرجع)">
        <div className="flex items-center gap-2 flex-wrap">
          <label className="cursor-pointer inline-flex items-center gap-2 rounded-md border border-dashed border-border bg-muted/30 px-4 py-2 text-sm hover:bg-muted/50">
            <Upload className="h-4 w-4" />
            {uploadingPdf ? "جارٍ الرفع…" : p.pdf_url ? "استبدال الملف" : "رفع PDF"}
            <input type="file" accept="application/pdf" onChange={uploadPdf} disabled={uploadingPdf} className="hidden" />
          </label>
          {p.pdf_url && (
            <>
              <a href={p.pdf_url} target="_blank" rel="noreferrer" className="text-xs text-gold hover:underline">عرض الملف</a>
              <button type="button" onClick={() => setP({ ...p, pdf_url: null })} className="text-xs text-destructive hover:underline">إزالة</button>
            </>
          )}
        </div>
        <Input dir="ltr" placeholder="أو ألصق رابط PDF مباشر" value={p.pdf_url ?? ""} onChange={(e) => setP({ ...p, pdf_url: e.target.value || null })} />
      </Field>
      <div className="flex gap-2">
        <Button size="sm" onClick={save} className="bg-gradient-emerald text-primary-foreground"><Save className="ml-1 h-3 w-3" />حفظ</Button>
        <Button size="sm" variant="destructive" onClick={onDelete}><Trash2 className="ml-1 h-3 w-3" />حذف</Button>
      </div>
    </Card>
  );
}

/* ---------- PACKAGES ---------- */
export function PackagesTab() {
  const [items, setItems] = useState<any[]>([]);
  const reload = () => supabase.from("packages").select("*").order("display_order").then(({ data }) => setItems(data ?? []));
  useEffect(() => { reload(); }, []);

  async function add() {
    const { error } = await supabase.from("packages").insert({ name: "باقة جديدة", tier: "standard", price_dzd: 5000 });
    if (error) toast.error(error.message); else reload();
  }
  async function remove(id: string) {
    if (!confirm("حذف هذه الباقة؟")) return;
    await supabase.from("packages").delete().eq("id", id); reload();
  }

  return (
    <div className="space-y-4">
      <Button onClick={add} className="bg-gradient-emerald text-primary-foreground"><Plus className="ml-2 h-4 w-4" />إضافة باقة</Button>
      {items.map((p) => (
        <PackageEditor key={p.id} initial={p} onDelete={() => remove(p.id)} />
      ))}
    </div>
  );
}

function PackageEditor({ initial, onDelete }: { initial: any; onDelete: () => void }) {
  const [p, setP] = useState({ ...initial, featuresText: (initial.features ?? []).join("\n") });
  async function save() {
    const features = p.featuresText.split("\n").map((s: string) => s.trim()).filter(Boolean);
    const { error } = await supabase.from("packages").update({
      name: p.name, tier: p.tier, price_dzd: p.price_dzd, duration: p.duration,
      places_count: p.places_count, transport: p.transport, dining: p.dining,
      features, image_url: p.image_url, is_active: p.is_active,
    }).eq("id", p.id);
    if (error) toast.error(error.message); else toast.success("حُفظ");
  }
  return (
    <Card title={`${p.name} — ${p.price_dzd} دج`}>
      <div className="grid gap-3 md:grid-cols-3">
        <Field label="الاسم"><Input value={p.name ?? ""} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
        <Field label="الفئة">
          <select value={p.tier} onChange={(e) => setP({ ...p, tier: e.target.value })} className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
            <option value="standard">عادية</option><option value="premium">مميزة</option><option value="luxury">فاخرة</option>
          </select>
        </Field>
        <Field label="السعر (دج)"><Input type="number" value={p.price_dzd ?? 0} onChange={(e) => setP({ ...p, price_dzd: parseInt(e.target.value) || 0 })} /></Field>
        <Field label="المدة"><Input value={p.duration ?? ""} onChange={(e) => setP({ ...p, duration: e.target.value })} /></Field>
        <Field label="عدد الأماكن"><Input type="number" value={p.places_count ?? 0} onChange={(e) => setP({ ...p, places_count: parseInt(e.target.value) || 0 })} /></Field>
        <Field label="المواصلات"><Input value={p.transport ?? ""} onChange={(e) => setP({ ...p, transport: e.target.value })} /></Field>
      </div>
      <Field label="الإطعام"><Input value={p.dining ?? ""} onChange={(e) => setP({ ...p, dining: e.target.value })} /></Field>
      <Field label="المميزات (سطر لكل ميزة)">
        <Textarea rows={4} value={p.featuresText} onChange={(e) => setP({ ...p, featuresText: e.target.value })} />
      </Field>
      <MediaUploader value={p.image_url} onChange={(url) => setP({ ...p, image_url: url })} label="صورة الباقة" />
      <div className="flex gap-2 items-center">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!p.is_active} onChange={(e) => setP({ ...p, is_active: e.target.checked })} />
          مُفعّلة
        </label>
        <Button size="sm" onClick={save} className="bg-gradient-emerald text-primary-foreground"><Save className="ml-1 h-3 w-3" />حفظ</Button>
        <Button size="sm" variant="destructive" onClick={onDelete}><Trash2 className="ml-1 h-3 w-3" />حذف</Button>
      </div>
    </Card>
  );
}

/* ---------- ARTICLES ---------- */
export function ArticlesTab() {
  const [items, setItems] = useState<any[]>([]);
  const reload = () => supabase.from("articles").select("*").order("created_at", { ascending: false }).then(({ data }) => setItems(data ?? []));
  useEffect(() => { reload(); }, []);

  async function add() {
    const { error } = await supabase.from("articles").insert({ title: "مقال جديد", excerpt: "", content: "", category: "مقال", author: "إدارة الموقع" });
    if (error) toast.error(error.message); else reload();
  }
  async function remove(id: string) {
    if (!confirm("حذف هذا المقال؟")) return;
    await supabase.from("articles").delete().eq("id", id); reload();
  }

  return (
    <div className="space-y-4">
      <Button onClick={add} className="bg-gradient-emerald text-primary-foreground"><Plus className="ml-2 h-4 w-4" />إضافة مقال</Button>
      {items.map((a) => (
        <ArticleEditor key={a.id} initial={a} onDelete={() => remove(a.id)} />
      ))}
    </div>
  );
}

function ArticleEditor({ initial, onDelete }: { initial: any; onDelete: () => void }) {
  const [a, setA] = useState(initial);
  async function save() {
    const { error } = await supabase.from("articles").update({
      title: a.title, category: a.category, author: a.author,
      excerpt: a.excerpt, content: a.content, published: a.published, image_url: a.image_url,
    }).eq("id", a.id);
    if (error) toast.error(error.message); else toast.success("حُفظ");
  }
  return (
    <Card title={a.title}>
      <Field label="العنوان"><Input value={a.title ?? ""} onChange={(e) => setA({ ...a, title: e.target.value })} /></Field>
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="التصنيف"><Input value={a.category ?? ""} onChange={(e) => setA({ ...a, category: e.target.value })} /></Field>
        <Field label="الكاتب"><Input value={a.author ?? ""} onChange={(e) => setA({ ...a, author: e.target.value })} /></Field>
      </div>
      <Field label="الملخص"><Textarea rows={2} value={a.excerpt ?? ""} onChange={(e) => setA({ ...a, excerpt: e.target.value })} /></Field>
      <Field label="المحتوى"><Textarea rows={8} value={a.content ?? ""} onChange={(e) => setA({ ...a, content: e.target.value })} /></Field>
      <MediaUploader value={a.image_url} onChange={(url) => setA({ ...a, image_url: url })} label="صورة المقال" />
      <div className="flex gap-2 items-center">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={!!a.published} onChange={(e) => setA({ ...a, published: e.target.checked })} /> منشور
        </label>
        <Button size="sm" onClick={save} className="bg-gradient-emerald text-primary-foreground"><Save className="ml-1 h-3 w-3" />حفظ</Button>
        <Button size="sm" variant="destructive" onClick={onDelete}><Trash2 className="ml-1 h-3 w-3" />حذف</Button>
      </div>
    </Card>
  );
}

/* ---------- BOOKINGS ---------- */
export function BookingsTab() {
  const [items, setItems] = useState<any[]>([]);
  useEffect(() => { supabase.from("bookings").select("*, packages(name)").order("created_at", { ascending: false }).then(({ data }) => setItems(data ?? [])); }, []);

  async function setStatus(id: string, status: string) {
    await supabase.from("bookings").update({ status }).eq("id", id);
    setItems((s) => s.map((b) => b.id === id ? { ...b, status } : b));
  }

  if (items.length === 0) return <p className="text-muted-foreground">لا توجد حجوزات بعد.</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border border-border bg-card">
      <table className="w-full text-sm">
        <thead className="bg-muted text-right">
          <tr><th className="p-3">التاريخ</th><th className="p-3">العميل</th><th className="p-3">الباقة</th><th className="p-3">الرحلة</th><th className="p-3">الأشخاص</th><th className="p-3">الحالة</th></tr>
        </thead>
        <tbody>
          {items.map((b) => (
            <tr key={b.id} className="border-t border-border">
              <td className="p-3 text-xs text-muted-foreground">{new Date(b.created_at).toLocaleDateString("ar-DZ")}</td>
              <td className="p-3"><div className="font-medium">{b.full_name}</div><div className="text-xs text-muted-foreground" dir="ltr">{b.phone} · {b.email}</div></td>
              <td className="p-3">{b.packages?.name ?? "—"}</td>
              <td className="p-3">{b.travel_date}</td>
              <td className="p-3">{b.persons}</td>
              <td className="p-3">
                <select value={b.status} onChange={(e) => setStatus(b.id, e.target.value)} className="rounded-md border border-input bg-background px-2 py-1 text-xs">
                  <option value="pending">قيد المراجعة</option><option value="confirmed">مؤكد</option><option value="cancelled">ملغى</option>
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
