import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X, User, LogOut, LayoutDashboard, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { ThemeToggle } from "@/lib/theme-mode";
import { GlobalSearch } from "@/components/site/GlobalSearch";
import { BrandLogo } from "@/components/site/BrandLogo";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";

const NAV = [
  { to: "/", label: "الرئيسية" },
  { to: "/places", label: "المعالم الدينية" },
  { to: "/packages", label: "الباقات السياحية" },
  { to: "/articles", label: "مقالات ومذكرات" },
  { to: "/chat", label: "الدردشة" },
  { to: "/about", label: "من نحن" },
  { to: "/contact", label: "اتصل بنا" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { user, isAdmin, isEditor, isModerator, signOut } = useAuth();
  const isStaff = isAdmin || isEditor || isModerator;

  return (
    <>
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="container mx-auto flex h-16 items-center justify-between gap-4 px-4 md:px-6">
        <Link to="/" className="flex items-center gap-3">
          <BrandLogo size="md" />
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {NAV.map((item) => {
            const active = path === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  active ? "text-gold" : "text-foreground/80 hover:text-primary"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSearchOpen(true)}
            aria-label="بحث"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border bg-background hover:bg-accent transition-colors"
          >
            <Search className="h-4 w-4" />
          </button>
          <ThemeToggle />

          {isStaff && (
            <Button
              asChild
              size="sm"
              className="hidden sm:inline-flex bg-gradient-gold text-primary shadow-gold hover:opacity-90 font-semibold"
            >
              <Link to="/dashboard">
                <LayoutDashboard className="ml-1 h-4 w-4" />
                لوحة التحكم
              </Link>
            </Button>
          )}
          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">حسابي</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem asChild>
                  <Link to="/account" className="gap-2">
                    <User className="h-4 w-4" />
                    حسابي
                  </Link>
                </DropdownMenuItem>
                {isStaff && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to="/dashboard" className="gap-2 font-semibold text-gold">
                        <LayoutDashboard className="h-4 w-4" />
                        لوحة التحكم
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={signOut} className="gap-2 text-destructive">
                  <LogOut className="h-4 w-4" />
                  تسجيل الخروج
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button asChild size="sm" variant="outline">
              <Link to="/auth">دخول</Link>
            </Button>
          )}

          <Button asChild size="sm" className="hidden md:inline-flex bg-gradient-emerald text-primary-foreground shadow-gold hover:opacity-90">
            <Link to="/packages">احجز جولتك</Link>
          </Button>

          <button
            className="lg:hidden rounded-md p-2 hover:bg-accent"
            onClick={() => setOpen(!open)}
            aria-label="القائمة"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lg:hidden border-t border-border bg-background">
          <nav className="container mx-auto flex flex-col gap-1 px-4 py-3">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="rounded-md px-3 py-2 text-sm font-medium hover:bg-accent"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
    {searchOpen && <GlobalSearch onClose={() => setSearchOpen(false)} />}
    </>
  );
}
