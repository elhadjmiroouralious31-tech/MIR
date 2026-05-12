import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, Trash2, Save } from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/admin/AdminTabs";
import { PdfUploader } from "@/components/admin/PdfUploader";
import { MediaUploader } from "@/components/admin/MediaUploader";

type Doc = {
  id: string;
  title: string;
  description: string;
  file_url: string;
  file_type: "local" | "url";
  category: "book" | "article" | "memoire";
  cover_url: string | null;
  size_bytes: number;
  downloads_count: number;
  published: boolean;
};

const CATS = [
  { v: "book", l: "كتاب" },
  { v: "article", l: "مقال PDF" },
  { v: "memoire", l: "مذكرة" },
] as const;

export function DocumentsTab() {
  const [items, setItems] = useState<Doc[]>([]);
  const reload = () =>
    (supabase.from("documents" as any).select("*").order("created_at", { ascending: false }) as any).then(
      ({ data }: any) => setItems((data ?? []) as Doc[]),
    );
  useEffect(() => { reload(); }, []);

  async function add() {
    const { error } = await (supabase.from("documents" as any) as any).insert({
      title: "ملف جديد",
      description: "",
      file_url: "",
      file_type: "local",
      category: "book",
    });
    if (error) toast.error(error.message); else reload();
  }
  async function remove(id: string) {
    if (!confirm("حذف هذا الملف؟")) return;
    await (supabase.from("documents" as any) as any).delete().eq("id", id);
    reload();
  }

  return (
    <div className="space-y-4">
      <Button onClick={add} className="bg-gradient-emerald text-primary-foreground">
        <Plus className="ml-2 h-4 w-4" /> إضافة ملف PDF
      </Button>
      {items.map((d) => <DocEditor key={d.id} initial={d} onDelete={() => remove(d.id)} />)}
      {items.length === 0 && (
        <p className="text-sm text-muted-foreground py-8 text-center">لا توجد ملفات بعد.</p>
      )}
    </div>
  );
}

function DocEditor({ initial, onDelete }: { initial: Doc; onDelete: () => void }) {
  const [d, setD] = useState<Doc>(initial);

  async function save() {
    const { error } = await (supabase.from("documents" as any) as any)
      .update({
        title: d.title,
        description: d.description,
        file_url: d.file_url,
        file_type: d.file_type,
        category: d.category,
        cover_url: d.cover_url,
        size_bytes: d.size_bytes,
        published: d.published,
      })
      .eq("id", d.id);
    if (error) toast.error(error.message); else toast.success("حُفظ");
  }

  return (
    <Card title={d.title || "ملف بدون عنوان"}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="space-y-1">
          <Label>العنوان</Label>
          <Input value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label>الفئة</Label>
          <select
            value={d.category}
            onChange={(e) => setD({ ...d, category: e.target.value as any })}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {CATS.map((c) => <option key={c.v} value={c.v}>{c.l}</option>)}
          </select>
        </div>
      </div>
      <div className="space-y-1">
        <Label>الوصف</Label>
        <Textarea rows={2} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
      </div>
      <PdfUploader
        value={d.file_url}
        fileType={d.file_type}
        onChange={({ url, fileType, size }) =>
          setD({ ...d, file_url: url, file_type: fileType, size_bytes: size })
        }
      />
      <MediaUploader
        value={d.cover_url}
        onChange={(url) => setD({ ...d, cover_url: url })}
        label="صورة الغلاف (اختياري)"
      />
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span>التحميلات: {d.downloads_count}</span>
        {d.size_bytes > 0 && <span>الحجم: {(d.size_bytes / 1024 / 1024).toFixed(2)} MB</span>}
      </div>
      <div className="flex gap-2 items-center">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={d.published} onChange={(e) => setD({ ...d, published: e.target.checked })} />
          منشور
        </label>
        <Button size="sm" onClick={save} className="bg-gradient-emerald text-primary-foreground">
          <Save className="ml-1 h-3 w-3" /> حفظ
        </Button>
        <Button size="sm" variant="destructive" onClick={onDelete}>
          <Trash2 className="ml-1 h-3 w-3" /> حذف
        </Button>
      </div>
    </Card>
  );
}
