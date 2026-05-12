import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MapPin, Package, FileText, CalendarCheck, ArrowLeft, Users, Shield, UserPlus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/dashboard/")({
  component: DashboardHome,
});

type Recent = { id: string; full_name: string | null; created_at: string };

function DashboardHome() {
  const [stats, setStats] = useState({
    places: 0, packages: 0, articles: 0, bookings: 0, pending: 0,
    users: 0, admins: 0, newThisMonth: 0,
  });
  const [recent, setRecent] = useState<Recent[] | null>(null);

  useEffect(() => {
    (async () => {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);

      const [pl, pk, ar, bk, pn, us, ad, nm, rc] = await Promise.all([
        supabase.from("places").select("*", { count: "exact", head: true }),
        supabase.from("packages").select("*", { count: "exact", head: true }),
        supabase.from("articles").select("*", { count: "exact", head: true }),
        supabase.from("bookings").select("*", { count: "exact", head: true }),
        supabase.from("bookings").select("*", { count: "exact", head: true }).eq("status", "pending"),
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "admin"),
        supabase.from("profiles").select("*", { count: "exact", head: true }).gte("created_at", monthStart.toISOString()),
        supabase.from("profiles").select("id, full_name, created_at").order("created_at", { ascending: false }).limit(5),
      ]);
      setStats({
        places: pl.count ?? 0,
        packages: pk.count ?? 0,
        articles: ar.count ?? 0,
        bookings: bk.count ?? 0,
        pending: pn.count ?? 0,
        users: us.count ?? 0,
        admins: ad.count ?? 0,
        newThisMonth: nm.count ?? 0,
      });
      setRecent((rc.data as Recent[]) ?? []);
    })();
  }, []);

  const contentCards = [
    { label: "المعالم الدينية", value: stats.places, icon: MapPin, to: "/dashboard/places", color: "text-emerald-600" },
    { label: "الباقات السياحية", value: stats.packages, icon: Package, to: "/dashboard/packages", color: "text-amber-600" },
    { label: "المقالات", value: stats.articles, icon: FileText, to: "/dashboard/articles", color: "text-sky-600" },
    { label: "الحجوزات", value: stats.bookings, icon: CalendarCheck, to: "/dashboard/bookings", color: "text-rose-600" },
  ];

  const userCards = [
    { label: "إجمالي المستخدمين", value: stats.users, icon: Users, color: "text-emerald-600" },
    { label: "المسؤولون", value: stats.admins, icon: Shield, color: "text-gold" },
    { label: "جدد هذا الشهر", value: stats.newThisMonth, icon: UserPlus, color: "text-sky-600" },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-primary">مرحباً بك في لوحة التحكم</h2>
        <p className="text-sm text-muted-foreground mt-1">
          إدارة كاملة لمحتوى الموقع والمستخدمين.
        </p>
      </div>

      {/* User stats */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-primary">المستخدمون</h3>
          <Link to="/dashboard/users" className="text-xs text-primary hover:underline">
            إدارة المستخدمين ←
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          {userCards.map((c) => (
            <div key={c.label} className="rounded-2xl border border-border bg-card p-5 shadow-soft">
              <div className="flex items-center justify-between">
                <c.icon className={`h-7 w-7 ${c.color}`} />
              </div>
              <div className="mt-4 text-3xl font-bold font-display text-primary">{c.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{c.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Content stats */}
      <section className="space-y-3">
        <h3 className="font-display text-lg font-bold text-primary">المحتوى</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {contentCards.map((c) => (
            <Link
              key={c.to}
              to={c.to as any}
              className="rounded-2xl border border-border bg-card p-5 shadow-soft hover:shadow-gold transition-shadow group"
            >
              <div className="flex items-center justify-between">
                <c.icon className={`h-7 w-7 ${c.color}`} />
                <ArrowLeft className="h-4 w-4 text-muted-foreground group-hover:text-primary transition" />
              </div>
              <div className="mt-4 text-3xl font-bold font-display text-primary">{c.value}</div>
              <div className="text-xs text-muted-foreground mt-1">{c.label}</div>
            </Link>
          ))}
        </div>
      </section>

      {stats.pending > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-900 p-5">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h3 className="font-bold text-amber-900 dark:text-amber-200">حجوزات بانتظار المراجعة</h3>
              <p className="text-sm text-amber-800 dark:text-amber-300 mt-1">
                لديك {stats.pending} حجز{stats.pending > 1 ? "ا" : ""} يحتاج إلى مراجعة وتأكيد.
              </p>
            </div>
            <Link
              to="/dashboard/bookings"
              className="rounded-md bg-amber-600 hover:bg-amber-700 text-white text-sm px-4 py-2 font-medium"
            >
              عرض الحجوزات
            </Link>
          </div>
        </div>
      )}

      {/* Recent users */}
      <section className="rounded-2xl border border-border bg-card shadow-soft">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-primary">آخر المستخدمين المسجلين</h3>
          <Link to="/dashboard/users" className="text-xs text-primary hover:underline">عرض الكل ←</Link>
        </div>
        <div className="divide-y divide-border">
          {recent === null && [...Array(3)].map((_, i) => (
            <div key={i} className="p-4 flex items-center justify-between">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
          {recent !== null && recent.length === 0 && (
            <div className="p-6 text-center text-sm text-muted-foreground">لا يوجد مستخدمون بعد</div>
          )}
          {recent?.map((u) => (
            <div key={u.id} className="p-4 flex items-center justify-between">
              <div className="text-sm font-medium text-foreground">
                {u.full_name || <span className="text-muted-foreground">— بدون اسم —</span>}
              </div>
              <div className="text-xs text-muted-foreground">
                {new Date(u.created_at).toLocaleDateString("ar-DZ")}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="rounded-2xl border border-border bg-card p-5 shadow-soft">
        <h3 className="font-display text-lg font-bold text-primary">روابط سريعة</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <Link to="/dashboard/users" className="text-sm text-primary hover:underline">→ إدارة المستخدمين</Link>
          <Link to="/dashboard/appearance" className="text-sm text-primary hover:underline">→ تخصيص الألوان والخطوط</Link>
          <Link to="/dashboard/settings" className="text-sm text-primary hover:underline">→ إعدادات الموقع</Link>
          <Link to="/" className="text-sm text-primary hover:underline">→ معاينة الموقع</Link>
        </div>
      </div>
    </div>
  );
}
