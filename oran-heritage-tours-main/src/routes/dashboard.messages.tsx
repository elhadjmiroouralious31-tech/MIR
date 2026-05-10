import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Trash2, ShieldOff, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/messages")({
  component: MessagesAdmin,
});

function MessagesAdmin() {
  const [msgs, setMsgs] = useState<any[]>([]);
  const [blocks, setBlocks] = useState<any[]>([]);

  async function load() {
    const [{ data: m }, { data: b }] = await Promise.all([
      supabase.from("messages").select("id, content, created_at, user_id").order("created_at", { ascending: false }).limit(200),
      supabase.from("user_blocks").select("user_id, reason, created_at"),
    ]);
    const ids = [...new Set([...(m ?? []).map((x: any) => x.user_id), ...(b ?? []).map((x: any) => x.user_id)])];
    const { data: profs } = await supabase.from("profiles").select("id, full_name").in("id", ids);
    const map = new Map((profs ?? []).map((p: any) => [p.id, p.full_name]));
    setMsgs((m ?? []).map((x: any) => ({ ...x, name: map.get(x.user_id) })));
    setBlocks((b ?? []).map((x: any) => ({ ...x, name: map.get(x.user_id) })));
  }
  useEffect(() => { load(); }, []);

  async function del(id: string) {
    if (!confirm("حذف الرسالة؟")) return;
    await supabase.from("messages").delete().eq("id", id); load();
  }
  async function block(uid: string) {
    await supabase.from("user_blocks").upsert({ user_id: uid, reason: "chat" });
    toast.success("تم الحظر"); load();
  }
  async function unblock(uid: string) {
    await supabase.from("user_blocks").delete().eq("user_id", uid);
    toast.success("تم رفع الحظر"); load();
  }

  return (
    <div className="space-y-6">
      <section>
        <h2 className="font-display text-xl font-bold text-primary mb-3">رسائل الدردشة</h2>
        {msgs.length === 0 ? (
          <p className="text-muted-foreground text-sm">لا توجد رسائل.</p>
        ) : (
          <div className="space-y-2">
            {msgs.map((m) => (
              <div key={m.id} className="rounded-xl border border-border bg-card p-3 shadow-soft">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <b className="text-foreground">{m.name || "زائر"}</b>
                  <span>{new Date(m.created_at).toLocaleString("ar-DZ")}</span>
                </div>
                <p className="mt-1 text-sm leading-6">{m.content}</p>
                <div className="mt-2 flex gap-3 text-xs">
                  <button onClick={() => del(m.id)} className="text-destructive hover:underline inline-flex items-center gap-1">
                    <Trash2 className="h-3 w-3" /> حذف
                  </button>
                  <button onClick={() => block(m.user_id)} className="text-amber-700 hover:underline inline-flex items-center gap-1">
                    <ShieldOff className="h-3 w-3" /> حظر
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-primary mb-3">المستخدمون المحظورون ({blocks.length})</h2>
        {blocks.length === 0 ? (
          <p className="text-muted-foreground text-sm">لا يوجد محظورون.</p>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {blocks.map((b) => (
              <div key={b.user_id} className="rounded-xl border border-border bg-card p-3 flex items-center justify-between shadow-soft">
                <div>
                  <div className="font-medium text-sm">{b.name || "—"}</div>
                  <div className="text-xs text-muted-foreground">{b.reason || "بدون سبب"} · {new Date(b.created_at).toLocaleDateString("ar-DZ")}</div>
                </div>
                <button onClick={() => unblock(b.user_id)} className="text-xs text-emerald-700 hover:underline inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> رفع الحظر
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
