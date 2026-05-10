import { useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle, Send, X, Phone } from "lucide-react";
import { useSiteSettings } from "@/lib/use-site-settings";

/** يحوّل رقم الهاتف إلى رابط whatsapp/wa.me صالح. */
function buildWhatsAppUrl(value: string): string {
  const v = value.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  // إزالة كل ما ليس رقماً
  const digits = v.replace(/[^0-9]/g, "");
  return digits ? `https://wa.me/${digits}` : "";
}

function buildTelegramUrl(value: string): string {
  const v = value.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  const handle = v.replace(/^@/, "");
  return handle ? `https://t.me/${handle}` : "";
}

export function FloatingContact() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { settings } = useSiteSettings();
  const [open, setOpen] = useState(false);

  // إخفاء داخل لوحة التحكم
  if (path.startsWith("/dashboard")) return null;

  const contact = (settings.contact ?? {}) as Record<string, string>;
  const wa = buildWhatsAppUrl(contact.whatsapp ?? "");
  const tg = buildTelegramUrl(contact.telegram ?? "");
  const phone = (contact.phone ?? "").trim();

  if (!wa && !tg && !phone) return null;

  return (
    <div className="fixed bottom-5 left-5 z-50 flex flex-col items-start gap-2">
      {open && (
        <div className="flex flex-col gap-2 mb-1 animate-in fade-in slide-in-from-bottom-2">
          {wa && (
            <a
              href={wa}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-2 rounded-full bg-[#25D366] text-white shadow-lg pl-3 pr-4 py-2 text-sm font-medium hover:scale-105 transition-transform"
              aria-label="واتساب"
            >
              <MessageCircle className="h-4 w-4" />
              <span>واتساب</span>
            </a>
          )}
          {tg && (
            <a
              href={tg}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-2 rounded-full bg-[#0088cc] text-white shadow-lg pl-3 pr-4 py-2 text-sm font-medium hover:scale-105 transition-transform"
              aria-label="تلغرام"
            >
              <Send className="h-4 w-4" />
              <span>تلغرام</span>
            </a>
          )}
          {phone && (
            <a
              href={`tel:${phone}`}
              className="group flex items-center gap-2 rounded-full bg-primary text-primary-foreground shadow-lg pl-3 pr-4 py-2 text-sm font-medium hover:scale-105 transition-transform"
              aria-label="اتصال"
            >
              <Phone className="h-4 w-4" />
              <span>اتصل</span>
            </a>
          )}
        </div>
      )}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "إغلاق" : "تواصل معنا"}
        className="h-14 w-14 rounded-full bg-gradient-emerald text-gold shadow-xl ring-2 ring-gold/40 flex items-center justify-center hover:scale-105 transition-transform"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </button>
    </div>
  );
}
