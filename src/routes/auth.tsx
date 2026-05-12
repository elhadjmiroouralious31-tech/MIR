import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [{ title: "تسجيل الدخول — السياحة الدينية في وهران" }],
  }),
  component: AuthPage,
});

const emailPwSchema = z.object({
  email: z.string().trim().email("بريد غير صحيح").max(255),
  password: z.string().min(6, "كلمة المرور قصيرة (6 أحرف على الأقل)").max(72),
});

function AuthPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) navigate({ to: "/" });
  }, [user, loading, navigate]);

  async function handleSignIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = emailPwSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    setSubmitting(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setSubmitting(false);
    if (error) {
      if (error.message?.toLowerCase().includes("email not confirmed")) {
        setPendingEmail(parsed.data.email);
        return toast.error("يرجى تأكيد بريدك أولاً. أدخل الكود المرسل إليك.");
      }
      return toast.error(error.message === "Invalid login credentials" ? "بيانات تسجيل الدخول غير صحيحة" : error.message);
    }
    toast.success("تم تسجيل الدخول");
    navigate({ to: "/" });
  }

  async function handleSignUp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = emailPwSchema.safeParse({ email: fd.get("email"), password: fd.get("password") });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    const fullName = String(fd.get("full_name") || "").trim();
    setSubmitting(true);
    const { error } = await supabase.auth.signUp({
      ...parsed.data,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/`,
      },
    });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    setPendingEmail(parsed.data.email);
    toast.success("تم إرسال كود تحقق مكون من 6 أرقام إلى بريدك");
  }

  async function handleOAuth(provider: "google" | "apple") {
    setSubmitting(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/`,
    });
    setSubmitting(false);
    if (result?.error) {
      toast.error(result.error.message ?? `تعذّر الدخول عبر ${provider === "google" ? "جوجل" : "آبل"}`);
    }
  }

  if (pendingEmail) {
    return <OtpVerify email={pendingEmail} onCancel={() => setPendingEmail(null)} onSuccess={() => navigate({ to: "/" })} />;
  }

  return (
    <div className="container mx-auto flex min-h-[70vh] items-center justify-center px-4 py-16 md:px-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-elegant">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-emerald shadow-gold">
            <span className="text-gold font-display text-2xl">و</span>
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-primary">مرحباً بك</h1>
          <p className="mt-1 text-sm text-muted-foreground">سجّل دخولك أو أنشئ حساباً جديداً</p>
        </div>

        <div className="mt-6 grid gap-2">
          <Button type="button" variant="outline" disabled={submitting} onClick={() => handleOAuth("google")} className="w-full gap-2">
            <svg className="h-4 w-4" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.83z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/></svg>
            متابعة باستخدام Google
          </Button>
          <Button type="button" variant="outline" disabled={submitting} onClick={() => handleOAuth("apple")} className="w-full gap-2 bg-black text-white hover:bg-black/90 hover:text-white border-black">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/></svg>
            متابعة باستخدام Apple
          </Button>
        </div>

        <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" />أو<div className="h-px flex-1 bg-border" />
        </div>

        <Tabs defaultValue="signin">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="signin">دخول</TabsTrigger>
            <TabsTrigger value="signup">إنشاء حساب</TabsTrigger>
          </TabsList>

          <TabsContent value="signin">
            <form onSubmit={handleSignIn} className="space-y-3 mt-4">
              <div><Label htmlFor="si-email">البريد الإلكتروني</Label><Input id="si-email" name="email" type="email" required dir="ltr" /></div>
              <div><Label htmlFor="si-pw">كلمة المرور</Label><Input id="si-pw" name="password" type="password" required dir="ltr" /></div>
              <Button type="submit" disabled={submitting} className="w-full bg-gradient-emerald text-primary-foreground">
                {submitting ? "جارٍ…" : "تسجيل الدخول"}
              </Button>
              <div className="text-center">
                <Link to="/forgot-password" className="text-xs text-muted-foreground hover:text-gold">نسيت كلمة المرور؟</Link>
              </div>
            </form>
          </TabsContent>

          <TabsContent value="signup">
            <form onSubmit={handleSignUp} className="space-y-3 mt-4">
              <div><Label htmlFor="su-name">الاسم الكامل</Label><Input id="su-name" name="full_name" required /></div>
              <div><Label htmlFor="su-email">البريد الإلكتروني</Label><Input id="su-email" name="email" type="email" required dir="ltr" /></div>
              <div><Label htmlFor="su-pw">كلمة المرور (6 أحرف على الأقل)</Label><Input id="su-pw" name="password" type="password" required dir="ltr" /></div>
              <Button type="submit" disabled={submitting} className="w-full bg-gradient-emerald text-primary-foreground">
                {submitting ? "جارٍ…" : "إنشاء حساب"}
              </Button>
              <p className="text-[11px] text-center text-muted-foreground leading-5">
                ستصلك رسالة تحتوي على كود تحقق مكوّن من 6 أرقام.
              </p>
            </form>
          </TabsContent>
        </Tabs>

        <div className="mt-6 text-center text-xs text-muted-foreground">
          <Link to="/" className="hover:text-gold">العودة للموقع</Link>
        </div>
      </div>
    </div>
  );
}

function OtpVerify({ email, onCancel, onSuccess }: { email: string; onCancel: () => void; onSuccess: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(60);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    timer.current = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [cooldown]);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (code.length !== 6) return toast.error("أدخل الكود المكوّن من 6 أرقام");
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    setBusy(false);
    if (error) return toast.error(error.message ?? "كود غير صحيح");
    toast.success("تم تأكيد بريدك");
    onSuccess();
  }

  async function resend() {
    if (cooldown > 0) return;
    setBusy(true);
    const { error } = await supabase.auth.resend({ type: "signup", email });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("أُعيد إرسال الكود");
    setCooldown(60);
  }

  return (
    <div className="container mx-auto flex min-h-[70vh] items-center justify-center px-4 py-16 md:px-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-elegant">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-gold shadow-gold">
            <span className="text-primary font-display text-2xl">✉</span>
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-primary">تأكيد البريد</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            أدخل الكود المكوّن من 6 أرقام المرسل إلى:
          </p>
          <p className="mt-1 text-sm font-semibold text-gold" dir="ltr">{email}</p>
        </div>

        <form onSubmit={verify} className="mt-6 space-y-4">
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            placeholder="••••••"
            dir="ltr"
            className="text-center text-2xl tracking-[0.5em] font-bold h-14"
            autoFocus
          />
          <Button type="submit" disabled={busy} className="w-full bg-gradient-emerald text-primary-foreground">
            {busy ? "جارٍ التحقق…" : "تأكيد"}
          </Button>
        </form>

        <div className="mt-4 flex items-center justify-between text-xs">
          <button onClick={onCancel} className="text-muted-foreground hover:text-primary">العودة</button>
          <button
            onClick={resend}
            disabled={cooldown > 0 || busy}
            className="text-gold hover:underline disabled:text-muted-foreground disabled:no-underline"
          >
            {cooldown > 0 ? `إعادة الإرسال خلال ${cooldown}s` : "إعادة إرسال الكود"}
          </button>
        </div>
      </div>
    </div>
  );
}
