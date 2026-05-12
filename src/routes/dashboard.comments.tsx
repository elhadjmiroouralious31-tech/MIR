import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Trash2, ShieldOff } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/comments")({
  component: CommentsAdmin,
});

function CommentsAdmin() {
  const [items, setItems] = useState<any[]>([]);

  async function load() {
    const { data } = await supabase
      .from("comments")
      .select("id, content, created_at, user_id, place_id")
      .order("created_at", { ascending: false })
      .limit(200);
    const list = data ?? [];
    const userIds = [...new Set(list.map((c: any) => c.user_id))];
    const placeIds = [...new Set(list.map((c: any) => c.place_id))];
    const [{ data: profs }, { data: places }] = await Promise.all([
      supabase.from("profiles").select("id, full_name").in("id", userIds),
      supabase.from("places").select("id, name").in("id", placeIds),
    ]);
    const pm = new Map((profs ?? []).map((p: any) => [p.id, p.full_name]));
    const plm = new Map((places ?? []).map((p: any) => [p.id, p.name]));
    setItems(list.map((c: any) => ({ ...c, name: pm.get(c.user_id), place: plm.get(c.place_id) })));
  }

  useEffect(() => { load(); }, []);

  async function remove(id: string) {
    if (!confirm("حذف التعليق؟")) return;
    await supabase.from("comments").delete().eq("id", id);
    load();
  }
  async function block(uid: string) {
    if (!confirm("حظر المستخدم؟")) return;
    await supabase.from("user_blocks").upsert({ user_id: uid, reason: "spam" });
    toast.success("تم الحظر");
  }

  return (
    <div className="space-y-3">
      <h2 className="font-display text-xl font-bold text-primary">إدارة التعليقات</h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">لا توجد تعليقات.</p>
      ) : (
        <div className="space-y-2">
          {items.map((c) => (
            <div key={c.id} className="rounded-xl border border-border bg-card p-4 shadow-soft">
              <div className="flex items-center justify-between flex-wrap gap-2 text-xs text-muted-foreground">
                <span><b className="text-foreground">{c.name || "زائر"}</b> على <b className="text-foreground">{c.place || "—"}</b></span>
                <span>{new Date(c.created_at).toLocaleString("ar-DZ")}</span>
              </div>
              <p className="mt-2 text-sm leading-7">{c.content}</p>
              <div className="mt-2 flex gap-3 text-xs">
                <button onClick={() => remove(c.id)} className="text-destructive hover:underline inline-flex items-center gap-1">
                  <Trash2 className="h-3 w-3" /> حذف
                </button>
                <button onClick={() => block(c.user_id)} className="text-amber-700 hover:underline inline-flex items-center gap-1">
                  <ShieldOff className="h-3 w-3" /> حظر المستخدم
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
