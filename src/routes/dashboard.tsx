import { createFileRoute, Link, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import {
  LayoutDashboard,
  Settings,
  MapPin,
  Package,
  FileText,
  CalendarCheck,
  Palette,
  Database,
  Shield,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Users,
  FileText as PdfIcon,
  MessageSquare,
  MessageCircle,
  CreditCard,
} from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "لوحة التحكم — السياحة الدينية في وهران" }] }),
  component: DashboardLayout,
});

type NavItem = { to: string; label: string; icon: typeof LayoutDashboard; exact?: boolean };
const NAV: NavItem[] = [
  { to: "/dashboard", label: "نظرة عامة", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/users", label: "المستخدمون", icon: Users },
  { to: "/dashboard/appearance", label: "المظهر والألوان", icon: Palette },
  { to: "/dashboard/settings", label: "إعدادات الموقع", icon: Settings },
  { to: "/dashboard/places", label: "المعالم", icon: MapPin },
  { to: "/dashboard/packages", label: "الباقات", icon: Package },
  { to: "/dashboard/articles", label: "المقالات", icon: FileText },
  { to: "/dashboard/documents", label: "كتب ومذكرات (PDF)", icon: PdfIcon },
  { to: "/dashboard/bookings", label: "الحجوزات", icon: CalendarCheck },
  { to: "/dashboard/subscriptions", label: "طلبات الاشتراك", icon: CreditCard },
  { to: "/dashboard/comments", label: "التعليقات", icon: MessageSquare },
  { to: "/dashboard/messages", label: "الدردشة", icon: MessageCircle },
  { to: "/dashboard/data", label: "تصدير / استيراد", icon: Database },
];

function DashboardLayout() {
  const { user, isAdmin, isEditor, isModerator, loading, signOut } = useAuth();
  const isStaff = isAdmin || isEditor || isModerator;
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <p className="text-muted-foreground">جارٍ التحميل…</p>
      </div>
    );
  }
  if (!user) return null;

  if (!isStaff) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
        <div className="max-w-md text-center rounded-2xl border border-border bg-card p-8 shadow-soft">
          <Shield className="mx-auto h-14 w-14 text-gold" />
          <h1 className="mt-4 font-display text-2xl font-bold text-primary">لا توجد صلاحية</h1>
          <p className="mt-3 text-sm text-muted-foreground leading-7">
            هذه اللوحة مخصصة للمشرفين فقط. حسابك:
          </p>
          <code className="mt-2 inline-block rounded bg-muted px-2 py-1 text-xs" dir="ltr">{user.id}</code>
          <Button asChild className="mt-6 w-full"><Link to="/">العودة للموقع</Link></Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/20 flex" dir="rtl">
      {/* Sidebar */}
      <aside
        className={`${
          open ? "translate-x-0" : "translate-x-full"
        } md:translate-x-0 fixed md:sticky inset-y-0 right-0 z-40 w-72 bg-sidebar border-l border-sidebar-border flex flex-col transition-transform top-0 h-screen`}
      >
        <div className="p-5 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-emerald shadow-gold">
              <span className="text-gold font-display text-xl">و</span>
            </div>
            <div>
              <div className="font-display text-base font-bold text-sidebar-foreground">لوحة التحكم</div>
              <div className="text-[11px] text-sidebar-foreground/60">السياحة الدينية — وهران</div>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV.map((item) => {
            const active = item.exact ? path === item.to : path.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to as any}
                onClick={() => setOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors ${
                  active
                    ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border space-y-1">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground hover:bg-sidebar-accent"
          >
            <ExternalLink className="h-4 w-4" />
            عرض الموقع
          </Link>
          <button
            onClick={() => signOut().then(() => navigate({ to: "/" }))}
            className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
          >
            <LogOut className="h-4 w-4" />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-14 bg-card border-b border-border flex items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              className="md:hidden p-2 -mr-2"
              onClick={() => setOpen(true)}
              aria-label="فتح القائمة"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold text-primary">
              {NAV.find((n) => (n.exact ? path === n.to : path.startsWith(n.to)))?.label ?? "لوحة التحكم"}
            </h1>
          </div>
          <div className="text-xs text-muted-foreground hidden sm:block" dir="ltr">
            {user.email}
          </div>
          <button
            className="md:hidden p-2"
            onClick={() => setOpen(false)}
            style={{ display: open ? "block" : "none" }}
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
