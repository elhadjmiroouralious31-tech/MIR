import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Youtube, Phone, Mail, MapPin, MessageCircle, Send } from "lucide-react";
import { useSiteSettings } from "@/lib/use-site-settings";

export function SiteFooter() {
  const { settings } = useSiteSettings();
  const contact = (settings.contact ?? {}) as Record<string, string>;
  const brand = (settings.brand ?? {}) as { logo_url?: string; site_name?: string; site_tagline?: string };
  const siteName = brand.site_name?.trim() || "السياحة الدينية في وهران";
  const tagline = brand.site_tagline?.trim() || "رحلات روحانية وتاريخية";

  // أدوات بناء الروابط الاجتماعية
  const wa = contact.whatsapp ? (contact.whatsapp.startsWith("http") ? contact.whatsapp : `https://wa.me/${contact.whatsapp.replace(/[^0-9]/g, "")}`) : "";
  const tg = contact.telegram ? (contact.telegram.startsWith("http") ? contact.telegram : `https://t.me/${contact.telegram.replace(/^@/, "")}`) : "";

  return (
    <footer className="mt-20 border-t border-border bg-gradient-emerald text-primary-foreground">
      <div className="container mx-auto grid gap-10 px-4 py-14 md:grid-cols-4 md:px-6">
        <div className="md:col-span-2">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold/20 ring-1 ring-gold/40 overflow-hidden">
              {brand.logo_url ? (
                <img src={brand.logo_url} alt={siteName} className="h-full w-full object-cover" />
              ) : (
                <span className="text-gold font-display text-2xl">و</span>
              )}
            </div>
            <div>
              <div className="font-display text-lg font-bold">{siteName}</div>
              <div className="text-xs opacity-80">{tagline}</div>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-7 opacity-85">
            منصة متخصصة في تنظيم الجولات الدينية والثقافية في ولاية وهران،
            تقدم باقات متنوعة لزيارة أهم المساجد، الأضرحة، والكنائس التاريخية.
          </p>
        </div>

        <div>
          <h4 className="mb-4 font-display text-gold">روابط سريعة</h4>
          <ul className="space-y-2 text-sm opacity-85">
            <li><Link to="/places" className="hover:text-gold">المعالم الدينية</Link></li>
            <li><Link to="/packages" className="hover:text-gold">الباقات السياحية</Link></li>
            <li><Link to="/articles" className="hover:text-gold">مقالات ومذكرات</Link></li>
            <li><Link to="/chat" className="hover:text-gold">الدردشة العامة</Link></li>
            <li><Link to="/about" className="hover:text-gold">من نحن</Link></li>
            <li><Link to="/contact" className="hover:text-gold">اتصل بنا</Link></li>
            <li><Link to="/privacy-policy" className="hover:text-gold">سياسة الخصوصية</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="mb-4 font-display text-gold">تواصل معنا</h4>
          <ul className="space-y-3 text-sm opacity-85">
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-gold" />
              {contact.phone ?? "+213 555 000 000"}
            </li>
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-gold" />
              {contact.email ?? "contact@oran-tourism.dz"}
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold" />
              {contact.address ?? "وهران، الجزائر"}
            </li>
          </ul>
          <div className="mt-5 flex flex-wrap gap-3">
            {wa && (
              <a href={wa} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="rounded-full bg-white/10 p-2 hover:bg-gold hover:text-primary transition-colors">
                <MessageCircle className="h-4 w-4" />
              </a>
            )}
            {tg && (
              <a href={tg} target="_blank" rel="noreferrer" aria-label="Telegram" className="rounded-full bg-white/10 p-2 hover:bg-gold hover:text-primary transition-colors">
                <Send className="h-4 w-4" />
              </a>
            )}
            {contact.facebook && (
              <a href={contact.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="rounded-full bg-white/10 p-2 hover:bg-gold hover:text-primary transition-colors">
                <Facebook className="h-4 w-4" />
              </a>
            )}
            {contact.instagram && (
              <a href={contact.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="rounded-full bg-white/10 p-2 hover:bg-gold hover:text-primary transition-colors">
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {contact.youtube && (
              <a href={contact.youtube} target="_blank" rel="noreferrer" aria-label="YouTube" className="rounded-full bg-white/10 p-2 hover:bg-gold hover:text-primary transition-colors">
                <Youtube className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-5 text-center text-xs opacity-70 space-x-3 space-x-reverse">
        <span>© {new Date().getFullYear()} {siteName}. جميع الحقوق محفوظة.</span>
        <Link to="/privacy-policy" className="hover:text-gold underline-offset-4 hover:underline">سياسة الخصوصية</Link>
      </div>
    </footer>
  );
}
