import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Check, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/dashboard/subscriptions")({
  component: SubsAdmin,
});

function SubsAdmin() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const { data } = await supabase
      .from("subscription_requests")
      .select("*, packages(name, price_dzd)")
      .order("created_at", { ascending: false });
    setItems(data ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function setStatus(id: string, status: "approved" | "rejected") {
    const { error } = await supabase.from("subscription_requests").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(status === "approved" ? "تم القبول" : "تم الرفض");
    load();
  }

  if (loading) return <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mx-auto" />;

  return (
    <div className="space-y-3">
      <h2 className="font-display text-xl font-bold text-primary">طلبات الاشتراك في الباقات</h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">لا توجد طلبات.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-muted text-right">
              <tr>
                <th className="p-3">التاريخ</th>
                <th className="p-3">المتقدم</th>
                <th className="p-3">الباقة</th>
                <th className="p-3">الهاتف</th>
                <th className="p-3">الحالة</th>
                <th className="p-3">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="p-3 text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString("ar-DZ")}</td>
                  <td className="p-3">{r.full_name}</td>
                  <td className="p-3">{r.packages?.name ?? "—"}</td>
                  <td className="p-3" dir="ltr">{r.phone}</td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      r.status === "approved" ? "bg-emerald-100 text-emerald-800"
                      : r.status === "rejected" ? "bg-rose-100 text-rose-800"
                      : "bg-amber-100 text-amber-800"
                    }`}>
                      {r.status === "approved" ? "مقبول" : r.status === "rejected" ? "مرفوض" : "قيد المراجعة"}
                    </span>
                  </td>
                  <td className="p-3">
                    {r.status === "pending" && (
                      <div className="flex gap-2">
                        <button onClick={() => setStatus(r.id, "approved")} className="text-emerald-700 hover:underline text-xs inline-flex items-center gap-1">
                          <Check className="h-3 w-3" /> قبول
                        </button>
                        <button onClick={() => setStatus(r.id, "rejected")} className="text-destructive hover:underline text-xs inline-flex items-center gap-1">
                          <X className="h-3 w-3" /> رفض
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
