import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Phone, Mail, MapPin, Facebook, Instagram, Youtube, Send, MessageSquare } from "lucide-react";
import { useSiteSettings } from "@/lib/use-site-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "تواصل معنا — السياحة الدينية في وهران" },
      { name: "description", content: "تواصل معنا لتنظيم رحلتك الدينية في ولاية وهران." },
    ],
  }),
  component: ContactPage,
});

const messageSchema = z.object({
  name: z.string().trim().min(2, "الاسم قصير جداً").max(100),
  email: z.string().trim().email("بريد إلكتروني غير صحيح").max(255),
  message: z.string().trim().min(10, "الرسالة قصيرة جداً").max(2000),
});

function ContactPage() {
  const { settings } = useSiteSettings();
  const c = settings.contact ?? {};
  const [submitting, setSubmitting] = useState(false);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = messageSchema.safeParse({
      name: fd.get("name"),
      email: fd.get("email"),
      message: fd.get("message"),
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      toast.success("شكراً لك! سنتواصل معك قريباً عبر البريد.");
      setSubmitting(false);
      (e.target as HTMLFormElement).reset();
    }, 800);
  }

  return (
    <>
      {/* HEADER BANNER */}
      <section className="relative isolate overflow-hidden bg-gradient-emerald">
        <div className="absolute inset-0 opacity-25" style={{
          backgroundImage:
            "radial-gradient(circle at 30% 30%, rgba(212,175,55,.5) 0, transparent 45%), radial-gradient(circle at 70% 70%, rgba(255,255,255,.3) 0, transparent 45%)",
        }} />
        <div className="container mx-auto px-4 py-16 md:px-6 md:py-24 text-primary-foreground relative">
          <div className="ornament-divider mx-auto max-w-md mb-4 text-gold/80">
            <span className="text-gold text-lg">۞</span>
          </div>
          <h1 className="text-center font-display text-4xl md:text-5xl lg:text-6xl font-bold drop-shadow-lg">
            تواصل معنا
          </h1>
          <p className="mt-4 text-center max-w-xl mx-auto leading-7 opacity-95">
            نحن هنا للإجابة على استفساراتك ومساعدتك في تنظيم رحلتك المثالية في وهران.
          </p>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 md:px-6 md:py-16">
        {/* CONTACT CARDS */}
        <div className="mx-auto grid max-w-3xl gap-4 md:grid-cols-3">
          <Card icon={Phone} label="الهاتف" value={c.phone ?? "—"} href={c.phone ? `tel:${c.phone}` : undefined} />
          <Card icon={Mail} label="البريد" value={c.email ?? "—"} href={c.email ? `mailto:${c.email}` : undefined} />
          <Card icon={MapPin} label="العنوان" value={c.address ?? "وهران، الجزائر"} />
        </div>

        {/* MESSAGE FORM + INFO */}
        <div className="mt-12 grid gap-8 lg:grid-cols-2 max-w-5xl mx-auto">
          <div className="rounded-2xl border border-border bg-card p-8 shadow-soft">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-emerald text-gold shadow-gold">
                <MessageSquare className="h-5 w-5" />
              </div>
              <h2 className="font-display text-2xl font-bold text-primary">أرسل لنا رسالة</h2>
            </div>
            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="name">الاسم الكامل</Label>
                <Input id="name" name="name" required placeholder="اسمك..." />
              </div>
              <div>
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <Input id="email" name="email" type="email" dir="ltr" required placeholder="you@example.com" />
              </div>
              <div>
                <Label htmlFor="message">رسالتك</Label>
                <Textarea id="message" name="message" rows={5} required placeholder="كيف يمكننا مساعدتك؟" />
              </div>
              <Button type="submit" disabled={submitting} className="w-full bg-gradient-emerald text-primary-foreground shadow-gold">
                <Send className="ml-2 h-4 w-4" />
                {submitting ? "جارٍ الإرسال…" : "إرسال الرسالة"}
              </Button>
            </form>
          </div>

          <div className="space-y-6">
            <div className="rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/5 to-transparent p-8">
              <h3 className="font-display text-xl font-bold text-primary">ساعات العمل</h3>
              <ul className="mt-4 space-y-2 text-sm">
                <li className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted-foreground">السبت – الخميس</span>
                  <span className="font-bold text-primary">9:00 – 18:00</span>
                </li>
                <li className="flex justify-between">
                  <span className="text-muted-foreground">الجمعة</span>
                  <span className="font-bold text-primary">14:00 – 18:00</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-card p-8">
              <h3 className="font-display text-xl font-bold text-primary">تابعنا</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                ابق على اطلاع بآخر الجولات والعروض عبر منصاتنا الاجتماعية.
              </p>
              <div className="mt-5 flex gap-3">
                <Social href={c.facebook} icon={Facebook} label="Facebook" />
                <Social href={c.instagram} icon={Instagram} label="Instagram" />
                <Social href={c.youtube} icon={Youtube} label="YouTube" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function Card({ icon: Icon, label, value, href }: any) {
  const Inner = (
    <div className="rounded-2xl border border-border bg-card p-6 text-center shadow-soft transition-all hover:shadow-elegant hover:-translate-y-1 h-full">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-emerald text-gold shadow-gold">
        <Icon className="h-5 w-5" />
      </div>
      <div className="mt-4 text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-display text-base font-bold text-primary break-words" dir="ltr">{value}</div>
    </div>
  );
  return href ? <a href={href} className="block">{Inner}</a> : Inner;
}

function Social({ href, icon: Icon, label }: any) {
  return (
    <a
      href={href || "#"}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-emerald text-gold shadow-gold hover:scale-110 transition-transform"
    >
      <Icon className="h-5 w-5" />
    </a>
  );
}
