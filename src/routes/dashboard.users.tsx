import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Users as UsersIcon, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";

export const Route = createFileRoute("/dashboard/users")({
  head: () => ({ meta: [{ title: "إدارة المستخدمين — لوحة التحكم" }] }),
  component: UsersAdminPage,
});

type AppRole = "admin" | "editor" | "moderator" | "user";
const ASSIGNABLE: Exclude<AppRole, "user">[] = ["admin", "editor", "moderator"];
const ROLE_LABEL: Record<AppRole, string> = {
  admin: "مسؤول",
  editor: "محرر",
  moderator: "مشرف محتوى",
  user: "مستخدم",
};
const ROLE_COLOR: Record<AppRole, string> = {
  admin: "bg-gold text-primary-foreground",
  editor: "bg-blue-600 text-white",
  moderator: "bg-purple-600 text-white",
  user: "bg-muted text-foreground",
};

type Row = {
  id: string;
  full_name: string | null;
  created_at: string;
  roles: AppRole[];
};

type Filter = "all" | AppRole;

function UsersAdminPage() {
  const { user: me } = useAuth();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<Row | null>(null);
  const [draft, setDraft] = useState<Set<AppRole>>(new Set());
  const [busy, setBusy] = useState(false);

  async function load() {
    setRows(null);
    const [{ data: profs }, { data: roles }] = await Promise.all([
      supabase.from("profiles").select("id, full_name, created_at").order("created_at", { ascending: false }),
      supabase.from("user_roles").select("user_id, role"),
    ]);
    if (!profs) {
      setRows([]);
      return;
    }
    const map = new Map<string, AppRole[]>();
    (roles ?? []).forEach((r: any) => {
      const arr = map.get(r.user_id) ?? [];
      arr.push(r.role as AppRole);
      map.set(r.user_id, arr);
    });
    setRows(
      profs.map((p) => ({
        id: p.id,
        full_name: p.full_name,
        created_at: p.created_at,
        roles: (map.get(p.id) ?? ["user"]) as AppRole[],
      })),
    );
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const s = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (filter !== "all" && !r.roles.includes(filter)) return false;
      if (s && !(r.full_name ?? "").toLowerCase().includes(s) && !r.id.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [rows, search, filter]);

  function openEditor(r: Row) {
    setEditing(r);
    setDraft(new Set(r.roles.filter((x) => x !== "user")));
  }

  function toggleDraft(role: AppRole) {
    const next = new Set(draft);
    if (next.has(role)) next.delete(role);
    else next.add(role);
    setDraft(next);
  }

  async function saveRoles() {
    if (!editing) return;
    setBusy(true);
    // delete all admin/editor/moderator rows for this user, then insert new set
    const { error: delErr } = await supabase
      .from("user_roles")
      .delete()
      .eq("user_id", editing.id)
      .in("role", ASSIGNABLE);
    if (delErr) {
      setBusy(false);
      return toast.error(delErr.message);
    }
    const inserts = Array.from(draft).map((role) => ({ user_id: editing.id, role }));
    if (inserts.length > 0) {
      const { error: insErr } = await supabase.from("user_roles").insert(inserts);
      if (insErr) {
        setBusy(false);
        return toast.error(insErr.message);
      }
    }
    setBusy(false);
    setEditing(null);
    toast.success("تم تحديث الصلاحيات");
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-primary flex items-center gap-2">
            <UsersIcon className="h-6 w-6" /> إدارة المستخدمين
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            إدارة جميع المستخدمين والصلاحيات (مسؤول / محرر / مشرف محتوى).
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
        <div className="flex gap-2 flex-wrap">
          {(["all", "admin", "editor", "moderator", "user"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium border transition ${
                filter === f
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card text-foreground border-border hover:bg-accent"
              }`}
            >
              {f === "all" ? "الكل" : ROLE_LABEL[f]}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث بالاسم أو المعرف…"
            className="pr-9 w-full sm:w-72"
          />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-soft overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-right">
              <tr>
                <th className="px-4 py-3 font-medium">الاسم</th>
                <th className="px-4 py-3 font-medium">الأدوار</th>
                <th className="px-4 py-3 font-medium">تاريخ التسجيل</th>
                <th className="px-4 py-3 font-medium text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {rows === null && [...Array(5)].map((_, i) => (
                <tr key={i} className="border-t border-border">
                  <td className="px-4 py-3"><Skeleton className="h-4 w-32" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-5 w-20" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                  <td className="px-4 py-3"><Skeleton className="h-8 w-24" /></td>
                </tr>
              ))}
              {rows !== null && filtered.length === 0 && (
                <tr><td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">لا يوجد مستخدمون</td></tr>
              )}
              {filtered.map((r) => {
                const isMe = r.id === me?.id;
                return (
                  <tr key={r.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">
                      {r.full_name || <span className="text-muted-foreground">— بدون اسم —</span>}
                      {isMe && <Badge variant="outline" className="mr-2 text-[10px]">أنت</Badge>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1 flex-wrap">
                        {r.roles.map((role) => (
                          <Badge key={role} className={`${ROLE_COLOR[role]} hover:opacity-90`}>
                            {ROLE_LABEL[role]}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(r.created_at).toLocaleDateString("ar-DZ")}
                    </td>
                    <td className="px-4 py-3 text-left">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={isMe}
                        onClick={() => openEditor(r)}
                        title={isMe ? "لا يمكنك تعديل صلاحياتك بنفسك" : ""}
                      >
                        <ShieldCheck className="h-4 w-4" /> تعديل الصلاحيات
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>تعديل صلاحيات: {editing?.full_name || "—"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            {ASSIGNABLE.map((role) => (
              <label key={role} className="flex items-center gap-3 rounded-lg border border-border p-3 hover:bg-accent cursor-pointer">
                <Checkbox checked={draft.has(role)} onCheckedChange={() => toggleDraft(role)} />
                <div className="flex-1">
                  <div className="font-medium flex items-center gap-2">
                    <Badge className={ROLE_COLOR[role]}>{ROLE_LABEL[role]}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {role === "admin" && "صلاحيات كاملة على الموقع ولوحة التحكم."}
                    {role === "editor" && "إنشاء وتعديل المحتوى (المعالم، الباقات، المقالات…)."}
                    {role === "moderator" && "الإشراف على التعليقات والدردشة."}
                  </p>
                </div>
              </label>
            ))}
            <p className="text-xs text-muted-foreground">
              عدم اختيار أي دور يجعل المستخدم بدور "مستخدم" عادي.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>إلغاء</Button>
            <Button disabled={busy} onClick={saveRoles}>{busy ? "جارٍ…" : "حفظ"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
