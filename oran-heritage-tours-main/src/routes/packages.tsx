import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Check, Users, Sparkles, Crown, Calendar, Car, UtensilsCrossed, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { z } from "zod";

type Pkg = {
  id: string;
  name: string;
  tier: "standard" | "premium" | "luxury";
  price_dzd: number;
  duration: string;
  transport: string;
  dining: string;
  places_count: number;
  features: string[];
  is_active: boolean;
  display_order: number;
};

export const Route = createFileRoute("/packages")({
  head: () => ({
    meta: [
      { title: "الباقات السياحية — السياحة الدينية في وهران" },
      {
        name: "description",
        content:
          "اختر الباقة التي تناسبك: أساسية، مميزة، أو فاخرة. تشمل المواصلات، الوجبات، والمرشدين.",
      },
    ],
  }),
  component: PackagesPage,
});

const ICONS = { standard: Users, premium: Sparkles, luxury: Crown };

function PackagesPage() {
  const [pkgs, setPkgs] = useState<Pkg[]>([]);

  useEffect(() => {
    supabase
      .from("packages")
      .select("*")
      .eq("is_active", true)
      .order("display_order")
      .then(({ data }) => setPkgs((data ?? []) as Pkg[]));
  }, []);

  return (
    <>
      {/* HEADER BANNER */}
      <section className="relative isolate overflow-hidden bg-gradient-emerald">
        <div className="absolute inset-0 opacity-25" style={{
          backgroundImage:
            "radial-gradient(circle at 25% 30%, rgba(212,175,55,.5) 0, transparent 45%), radial-gradient(circle at 75% 70%, rgba(255,255,255,.3) 0, transparent 45%)",
        }} />
        <div className="container mx-auto px-4 py-16 md:px-6 md:py-24 text-primary-foreground relative">
          <div className="ornament-divider mx-auto max-w-md mb-4 text-gold/80">
            <span className="text-gold text-lg">۞</span>
          </div>
          <h1 className="text-center font-display text-4xl md:text-5xl lg:text-6xl font-bold drop-shadow-lg">
            باقات السياحة الدينية
          </h1>
          <p className="mt-4 text-center max-w-2xl mx-auto leading-7 opacity-95">
            ثلاث تجارب صُممت بعناية لكل ميزانية واهتمام —
            مع مرشدين متخصصين، نقل مريح، ووجبات أصيلة.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 md:px-6 md:py-16">

      <div className="mt-12 grid gap-8 lg:grid-cols-3">
        {pkgs.map((pkg, i) => {
          const Icon = ICONS[pkg.tier];
          const featured = pkg.tier === "premium";
          return (
            <div
              key={pkg.id}
              className={`relative flex flex-col rounded-2xl border bg-card p-8 shadow-soft transition-all hover:shadow-elegant ${
                featured
                  ? "border-gold ring-2 ring-gold/30 lg:scale-105"
                  : "border-border"
              }`}
            >
              {featured && (
                <span className="absolute -top-3 right-6 rounded-full bg-gradient-gold px-4 py-1 text-xs font-bold text-primary shadow-gold">
                  الأكثر اختياراً
                </span>
              )}
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-emerald text-gold shadow-gold">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-primary">{pkg.name}</h3>
              </div>

              <div className="mt-6">
                <span className="font-display text-4xl font-bold text-primary">
                  {pkg.price_dzd.toLocaleString("ar-DZ")}
                </span>
                <span className="text-sm text-muted-foreground"> دج / شخص</span>
              </div>

              <ul className="mt-6 space-y-3 text-sm">
                <Row icon={Calendar} text={pkg.duration} />
                <Row icon={MapPin} text={`${pkg.places_count} أماكن للزيارة`} />
                <Row icon={Car} text={pkg.transport} />
                <Row icon={UtensilsCrossed} text={pkg.dining} />
                {pkg.features.map((f, j) => (
                  <li key={j} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-gold" />
                    <span className="text-foreground/85">{f}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8 flex-1 flex flex-col items-stretch gap-2 justify-end">
                <BookDialog pkg={pkg} />
                <SubscribeButton pkg={pkg} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
    </>
  );
}

function Row({ icon: Icon, text }: { icon: any; text: string }) {
  return (
    <li className="flex items-center gap-2 text-foreground/85">
      <Icon className="h-4 w-4 text-primary" />
      {text}
    </li>
  );
}

const bookingSchema = z.object({
  full_name: z.string().trim().min(2, "الاسم قصير جداً").max(100),
  phone: z.string().trim().min(8, "رقم الهاتف غير صحيح").max(20),
  email: z.string().trim().email("بريد إلكتروني غير صحيح").max(255),
  travel_date: z.string().min(1, "اختر تاريخ الرحلة"),
  persons: z.coerce.number().min(1).max(50),
  notes: z.string().max(500).optional(),
});

function BookDialog({ pkg }: { pkg: Pkg }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = bookingSchema.safeParse({
      full_name: fd.get("full_name"),
      phone: fd.get("phone"),
      email: fd.get("email"),
      travel_date: fd.get("travel_date"),
      persons: fd.get("persons"),
      notes: fd.get("notes") || "",
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("bookings").insert({
      ...parsed.data,
      package_id: pkg.id,
      user_id: user?.id ?? null,
    });
    setSubmitting(false);
    if (error) {
      toast.error("حدث خطأ، حاول مجدداً");
      return;
    }
    toast.success("تم استلام طلب الحجز بنجاح! سنتواصل معك قريباً.");
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="w-full bg-gradient-emerald text-primary-foreground shadow-gold">
          احجز هذه الباقة
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md" dir="rtl">
        <DialogHeader>
          <DialogTitle className="font-display text-primary">حجز: {pkg.name}</DialogTitle>
          <DialogDescription>
            املأ البيانات وسنتواصل معك لتأكيد الحجز
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-3">
          <div>
            <Label htmlFor="full_name">الاسم الكامل</Label>
            <Input id="full_name" name="full_name" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="phone">الهاتف</Label>
              <Input id="phone" name="phone" required dir="ltr" />
            </div>
            <div>
              <Label htmlFor="email">البريد</Label>
              <Input id="email" name="email" type="email" required dir="ltr" defaultValue={user?.email ?? ""} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="travel_date">تاريخ الرحلة</Label>
              <Input id="travel_date" name="travel_date" type="date" required />
            </div>
            <div>
              <Label htmlFor="persons">عدد الأشخاص</Label>
              <Input id="persons" name="persons" type="number" min={1} max={50} defaultValue={1} required />
            </div>
          </div>
          <div>
            <Label htmlFor="notes">ملاحظات (اختياري)</Label>
            <Textarea id="notes" name="notes" rows={2} />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={submitting} className="bg-gradient-emerald text-primary-foreground">
              {submitting ? "جارٍ الإرسال…" : "تأكيد الطلب"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function SubscribeButton({ pkg }: { pkg: Pkg }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  async function subscribe() {
    if (!user) return toast.error("سجّل الدخول أولاً لطلب الاشتراك");
    if (!confirm(`تأكيد طلب الاشتراك في باقة "${pkg.name}"؟`)) return;
    setLoading(true);
    const { error } = await supabase.from("subscription_requests").insert({
      user_id: user.id,
      package_id: pkg.id,
      full_name: user.user_metadata?.full_name || user.email || "مستخدم",
      phone: user.phone || "",
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("تم إرسال طلب الاشتراك. سنراجعه قريباً.");
  }
  return (
    <Button onClick={subscribe} disabled={loading} variant="outline" className="w-full border-gold/50 text-primary hover:bg-gold/10">
      {loading ? "جارٍ الإرسال…" : "تأكيد الاشتراك في الباقة"}
    </Button>
  );
}
