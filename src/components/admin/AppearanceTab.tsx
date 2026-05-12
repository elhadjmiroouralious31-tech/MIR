import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, RotateCcw, Palette } from "lucide-react";
import { toast } from "sonner";

const FONT_OPTIONS = [
  "Cairo",
  "Tajawal",
  "Almarai",
  "Reem Kufi",
  "Amiri",
  "Lateef",
  "Scheherazade New",
  "Noto Naskh Arabic",
  "Noto Kufi Arabic",
  "Markazi Text",
  "Rubik",
  "IBM Plex Sans Arabic",
];

const PRESETS: Record<string, any> = {
  "عثماني (افتراضي)": {
    primary: "oklch(0.38 0.09 160)",
    primaryGlow: "oklch(0.52 0.13 160)",
    gold: "oklch(0.74 0.13 80)",
    background: "oklch(0.972 0.018 90)",
    foreground: "oklch(0.22 0.04 160)",
    fontBody: "Cairo",
    fontDisplay: "Reem Kufi",
    fontWeightBody: 400,
    fontWeightHeading: 700,
    fontScale: 1,
    radius: 0.75,
  },
  "صحراوي ذهبي": {
    primary: "oklch(0.45 0.12 60)",
    primaryGlow: "oklch(0.6 0.14 70)",
    gold: "oklch(0.78 0.14 85)",
    background: "oklch(0.97 0.025 80)",
    foreground: "oklch(0.25 0.05 50)",
    fontBody: "Tajawal",
    fontDisplay: "Amiri",
    fontWeightBody: 400,
    fontWeightHeading: 700,
    fontScale: 1,
    radius: 0.5,
  },
  "أزرق متوسطي": {
    primary: "oklch(0.4 0.13 240)",
    primaryGlow: "oklch(0.55 0.15 240)",
    gold: "oklch(0.78 0.13 80)",
    background: "oklch(0.98 0.01 230)",
    foreground: "oklch(0.22 0.05 240)",
    fontBody: "Almarai",
    fontDisplay: "Noto Kufi Arabic",
    fontWeightBody: 400,
    fontWeightHeading: 800,
    fontScale: 1,
    radius: 1,
  },
  "ليلي فاخر": {
    primary: "oklch(0.78 0.14 85)",
    primaryGlow: "oklch(0.86 0.12 90)",
    gold: "oklch(0.8 0.15 85)",
    background: "oklch(0.18 0.03 160)",
    foreground: "oklch(0.96 0.02 90)",
    fontBody: "Tajawal",
    fontDisplay: "Reem Kufi",
    fontWeightBody: 400,
    fontWeightHeading: 700,
    fontScale: 1,
    radius: 0.75,
  },
};

export function AppearanceTab() {
  const [theme, setTheme] = useState<any>({
    primary: "",
    primaryGlow: "",
    gold: "",
    background: "",
    foreground: "",
    fontBody: "Cairo",
    fontDisplay: "Reem Kufi",
    fontWeightBody: 400,
    fontWeightHeading: 700,
    fontScale: 1,
    radius: 0.75,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("site_settings")
      .select("value")
      .eq("key", "theme")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.value) setTheme((t: any) => ({ ...t, ...(data.value as any) }));
        setLoading(false);
      });
  }, []);

  async function save() {
    const { error } = await supabase.from("site_settings").upsert({ key: "theme", value: theme });
    if (error) toast.error(error.message);
    else toast.success("تم حفظ المظهر — يُطبَّق على الموقع كله");
  }

  async function reset() {
    if (!confirm("استعادة المظهر الافتراضي؟")) return;
    const { error } = await supabase.from("site_settings").delete().eq("key", "theme");
    if (error) toast.error(error.message);
    else {
      toast.success("تمت الاستعادة");
      window.location.reload();
    }
  }

  function applyPreset(name: string) {
    setTheme({ ...theme, ...PRESETS[name] });
    toast.info(`تم اختيار: ${name} — اضغط حفظ للتطبيق`);
  }

  if (loading) return <div className="mt-6 text-center text-muted-foreground">جارٍ التحميل…</div>;

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-3">
      {/* القوالب الجاهزة */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft space-y-3">
        <h3 className="font-display text-lg font-bold text-primary flex items-center gap-2">
          <Palette className="h-5 w-5 text-gold" />
          قوالب جاهزة
        </h3>
        <div className="grid gap-2">
          {Object.keys(PRESETS).map((name) => (
            <button
              key={name}
              onClick={() => applyPreset(name)}
              className="text-right rounded-md border border-border bg-background hover:border-gold/50 transition-colors p-3 text-sm"
            >
              <div className="font-semibold">{name}</div>
              <div className="mt-2 flex gap-1">
                <span className="h-4 w-8 rounded" style={{ background: PRESETS[name].primary }} />
                <span className="h-4 w-8 rounded" style={{ background: PRESETS[name].gold }} />
                <span className="h-4 w-8 rounded border border-border" style={{ background: PRESETS[name].background }} />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* الخطوط */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft space-y-3">
        <h3 className="font-display text-lg font-bold text-primary">الخطوط</h3>

        <div className="space-y-1">
          <Label className="text-xs">خط النصوص (Body)</Label>
          <select
            value={theme.fontBody}
            onChange={(e) => setTheme({ ...theme, fontBody: e.target.value })}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">خط العناوين (Display)</Label>
          <select
            value={theme.fontDisplay}
            onChange={(e) => setTheme({ ...theme, fontDisplay: e.target.value })}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {FONT_OPTIONS.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <Label className="text-xs">سُمك خط النصوص: {theme.fontWeightBody}</Label>
          <input
            type="range" min={300} max={900} step={100}
            value={theme.fontWeightBody}
            onChange={(e) => setTheme({ ...theme, fontWeightBody: parseInt(e.target.value) })}
            className="w-full"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">سُمك العناوين: {theme.fontWeightHeading}</Label>
          <input
            type="range" min={400} max={900} step={100}
            value={theme.fontWeightHeading}
            onChange={(e) => setTheme({ ...theme, fontWeightHeading: parseInt(e.target.value) })}
            className="w-full"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">حجم الخط العام: {Math.round(theme.fontScale * 100)}%</Label>
          <input
            type="range" min={0.85} max={1.3} step={0.05}
            value={theme.fontScale}
            onChange={(e) => setTheme({ ...theme, fontScale: parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs">انحناء الزوايا: {theme.radius}rem</Label>
          <input
            type="range" min={0} max={2} step={0.05}
            value={theme.radius}
            onChange={(e) => setTheme({ ...theme, radius: parseFloat(e.target.value) })}
            className="w-full"
          />
        </div>
      </section>

      {/* الألوان */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-soft space-y-3">
        <h3 className="font-display text-lg font-bold text-primary">الألوان</h3>

        {[
          ["primary", "اللون الأساسي"],
          ["primaryGlow", "اللون الأساسي (متوهّج)"],
          ["gold", "اللون الذهبي"],
          ["background", "خلفية الموقع"],
          ["foreground", "لون النص"],
        ].map(([key, label]) => (
          <ColorRow
            key={key}
            label={label}
            value={theme[key]}
            onChange={(v) => setTheme({ ...theme, [key]: v })}
          />
        ))}

        <p className="text-xs text-muted-foreground leading-6">
          أدخل لوناً بصيغة <code dir="ltr">oklch(0.4 0.1 160)</code> أو <code dir="ltr">#1a3c2a</code>.
          منتقي الألوان يكتب hex تلقائياً.
        </p>
      </section>

      {/* المعاينة + الحفظ */}
      <section className="lg:col-span-3 rounded-2xl border border-border bg-card p-5 shadow-soft space-y-4">
        <h3 className="font-display text-lg font-bold text-primary">معاينة مباشرة</h3>
        <div className="rounded-xl border border-border p-6 space-y-3" style={{ background: "var(--background)" }}>
          <h2 style={{ fontFamily: `"${theme.fontDisplay}"`, fontWeight: theme.fontWeightHeading, fontSize: `${1.8 * theme.fontScale}rem`, color: "var(--primary)" }}>
            السياحة الدينية في وهران
          </h2>
          <p style={{ fontFamily: `"${theme.fontBody}"`, fontWeight: theme.fontWeightBody, fontSize: `${1 * theme.fontScale}rem`, color: "var(--foreground)" }}>
            هذا نموذج لكيفية ظهور النصوص في موقعك. الخطّ الحالي للجسم: <b>{theme.fontBody}</b>،
            وللعناوين: <b>{theme.fontDisplay}</b>. يمكنك تجربة سُمك مختلف وحجم وألوان قبل الحفظ.
          </p>
          <button className="rounded-md px-4 py-2 text-sm font-semibold" style={{ background: "var(--primary)", color: "var(--primary-foreground)", borderRadius: `${theme.radius}rem` }}>
            زرّ تجريبي
          </button>
        </div>

        <div className="flex gap-2 flex-wrap">
          <Button onClick={save} className="bg-gradient-emerald text-primary-foreground">
            <Save className="ml-2 h-4 w-4" />
            حفظ وتطبيق على الموقع
          </Button>
          <Button onClick={reset} variant="outline">
            <RotateCcw className="ml-2 h-4 w-4" />
            استعادة الافتراضي
          </Button>
        </div>
      </section>
    </div>
  );
}

function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  // إذا كانت القيمة hex، اعرضها في color picker
  const isHex = /^#[0-9a-f]{6}$/i.test(value ?? "");
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <div className="flex gap-2 items-center">
        <input
          type="color"
          value={isHex ? value : "#1a3c2a"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 cursor-pointer rounded border border-border"
        />
        <Input
          dir="ltr"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="oklch(...) أو #..."
          className="text-xs flex-1"
        />
      </div>
    </div>
  );
}
