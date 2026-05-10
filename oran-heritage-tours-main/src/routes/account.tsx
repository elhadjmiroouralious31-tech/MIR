import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Loader2, Upload, Save, KeyRound, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ title: "حسابي — السياحة الدينية في وهران" }] }),
  component: AccountPage,
});

function AccountPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("full_name, phone, avatar_url")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setFullName(data.full_name ?? "");
          setPhone(data.phone ?? "");
          setAvatarUrl(data.avatar_url ?? null);
        }
      });
  }, [user]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName.trim(), phone: phone.trim() || null, avatar_url: avatarUrl })
      .eq("id", user.id);
    setSavingProfile(false);
    if (error) return toast.error(error.message);
    toast.success("تم تحديث البيانات");
  }

  async function handleAvatar(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    if (!file.type.startsWith("image/")) return toast.error("الملف ليس صورة");
    if (file.size > 4 * 1024 * 1024) return toast.error("الحجم أكبر من 4MB");
    setUploading(true);
    try {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${user.id}/avatar-${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from("avatars").getPublicUrl(path);
      setAvatarUrl(data.publicUrl);
      await supabase.from("profiles").update({ avatar_url: data.publicUrl }).eq("id", user.id);
      toast.success("تم تحديث الصورة");
    } catch (err: any) {
      toast.error(err.message ?? "فشل رفع الصورة");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    const parsed = z.string().min(6, "كلمة المرور قصيرة (6 أحرف على الأقل)").max(72).safeParse(newPw);
    if (!parsed.success) return toast.error(parsed.error.issues[0].message);
    if (newPw !== confirmPw) return toast.error("كلمتا المرور غير متطابقتين");
    setSavingPw(true);
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setSavingPw(false);
    if (error) return toast.error(error.message);
    setNewPw(""); setConfirmPw("");
    toast.success("تم تحديث كلمة المرور");
  }

  if (loading || !user) {
    return (
      <div className="container mx-auto flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const initials = (fullName || user.email || "؟").trim().charAt(0).toUpperCase();

  return (
    <div className="container mx-auto px-4 py-10 md:px-6 max-w-3xl">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold text-primary">حسابي</h1>
        <Link to="/" className="text-sm text-muted-foreground hover:text-gold inline-flex items-center gap-1">
          <ArrowRight className="h-4 w-4" /> العودة
        </Link>
      </div>

      <div className="grid gap-6">
        <section className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <h2 className="font-display text-lg font-bold text-primary mb-4">الملف الشخصي</h2>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-20 w-20 ring-2 ring-gold/40">
                {avatarUrl ? <AvatarImage src={avatarUrl} alt={fullName} /> : null}
                <AvatarFallback className="bg-gradient-emerald text-gold text-xl font-display">{initials}</AvatarFallback>
              </Avatar>
              <div>
                <Button type="button" variant="outline" size="sm" disabled={uploading} onClick={() => fileRef.current?.click()}>
                  {uploading ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Upload className="ml-2 h-4 w-4" />}
                  {uploading ? "جارٍ الرفع…" : "تغيير الصورة"}
                </Button>
                <input ref={fileRef} type="file" accept="image/*" onChange={handleAvatar} className="hidden" />
                <p className="mt-2 text-xs text-muted-foreground">JPG/PNG/WEBP بحد أقصى 4MB</p>
              </div>
            </div>

            <div>
              <Label htmlFor="email">البريد الإلكتروني</Label>
              <Input id="email" value={user.email ?? ""} disabled dir="ltr" />
            </div>
            <div>
              <Label htmlFor="name">الاسم الكامل</Label>
              <Input id="name" value={fullName} onChange={(e) => setFullName(e.target.value)} maxLength={100} />
            </div>
            <div>
              <Label htmlFor="phone">رقم الهاتف</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} dir="ltr" maxLength={20} />
            </div>

            <Button type="submit" disabled={savingProfile} className="bg-gradient-emerald text-primary-foreground">
              {savingProfile ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
              حفظ التغييرات
            </Button>
          </form>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-soft">
          <h2 className="font-display text-lg font-bold text-primary mb-4 flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-gold" /> تغيير كلمة المرور
          </h2>
          <form onSubmit={changePassword} className="space-y-4 max-w-md">
            <div>
              <Label htmlFor="np">كلمة المرور الجديدة</Label>
              <Input id="np" type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} dir="ltr" />
            </div>
            <div>
              <Label htmlFor="cp">تأكيد كلمة المرور</Label>
              <Input id="cp" type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} dir="ltr" />
            </div>
            <Button type="submit" disabled={savingPw} className="bg-gradient-emerald text-primary-foreground">
              {savingPw ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <Save className="ml-2 h-4 w-4" />}
              تحديث كلمة المرور
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
