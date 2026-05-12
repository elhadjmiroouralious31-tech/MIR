import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "استعادة كلمة المرور — السياحة الدينية في وهران" },
      { name: "description", content: "استعادة كلمة المرور لحسابك في موقع السياحة الدينية بوهران." },
    ],
  }),
  component: ForgotPasswordPage,
});

const schema = z.object({
  email: z.string().trim().email("بريد إلكتروني غير صحيح").max(255),
});

function ForgotPasswordPage() {
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({ email: fd.get("email") });
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);

    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);

    if (error) return toast.error(error.message);
    setSent(true);
    toast.success("تم إرسال رابط الاستعادة إلى بريدك");
  }

  return (
    <div className="container mx-auto flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-elegant">
        <div className="text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gradient-emerald shadow-gold">
            <span className="text-gold font-display text-2xl">و</span>
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-primary">استعادة كلمة المرور</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            أدخل بريدك الإلكتروني وسنرسل لك رابط إعادة التعيين
          </p>
        </div>

        {sent ? (
          <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-center text-sm text-emerald-900">
            ✓ تحقق من بريدك الإلكتروني للحصول على رابط إعادة تعيين كلمة المرور.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-3">
            <div>
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input id="email" name="email" type="email" required dir="ltr" />
            </div>
            <Button
              type="submit"
              disabled={submitting}
              className="w-full bg-gradient-emerald text-primary-foreground"
            >
              {submitting ? "جارٍ الإرسال…" : "إرسال رابط الاستعادة"}
            </Button>
          </form>
        )}

        <div className="mt-6 flex justify-between text-xs text-muted-foreground">
          <Link to="/auth" className="hover:text-gold">العودة لتسجيل الدخول</Link>
          <Link to="/" className="hover:text-gold">الصفحة الرئيسية</Link>
        </div>
      </div>
    </div>
  );
}
