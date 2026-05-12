import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, FileText, Loader2, Link2 } from "lucide-react";
import { toast } from "sonner";

type Props = {
  value?: string | null;
  fileType?: "local" | "url";
  onChange: (v: { url: string; fileType: "local" | "url"; size: number }) => void;
};

/** رفع ملف PDF: من الجهاز (Drag&Drop أو زر) أو من رابط URL */
export function PdfUploader({ value, fileType = "local", onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [urlInput, setUrlInput] = useState(fileType === "url" ? value ?? "" : "");

  async function uploadFile(file: File) {
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      toast.error("يرجى اختيار ملف PDF فقط");
      return;
    }
    setBusy(true);
    try {
      const path = `pdfs/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.pdf`;
      const { error } = await supabase.storage.from("documents").upload(path, file, {
        contentType: "application/pdf",
        cacheControl: "3600",
        upsert: false,
      });
      if (error) throw error;
      const { data } = supabase.storage.from("documents").getPublicUrl(path);
      onChange({ url: data.publicUrl, fileType: "local", size: file.size });
      toast.success("تم رفع الملف");
    } catch (err: any) {
      toast.error(err.message ?? "فشل رفع الملف");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function applyUrl() {
    const u = urlInput.trim();
    if (!u) return toast.error("أدخل رابطاً صحيحاً");
    try {
      new URL(u);
    } catch {
      return toast.error("رابط غير صالح");
    }
    onChange({ url: u, fileType: "url", size: 0 });
    toast.success("تم حفظ الرابط");
  }

  return (
    <div className="space-y-3 rounded-lg border border-dashed border-border p-3">
      <Label className="text-xs font-semibold text-muted-foreground">ملف PDF</Label>

      {value && (
        <div className="flex items-center gap-2 rounded-md bg-muted/50 p-2 text-xs">
          <FileText className="h-4 w-4 text-gold shrink-0" />
          <a href={value} target="_blank" rel="noreferrer" className="truncate text-primary hover:underline" dir="ltr">
            {value}
          </a>
          <span className="rounded bg-background px-2 py-0.5 text-[10px]">
            {fileType === "url" ? "رابط" : "محلي"}
          </span>
        </div>
      )}

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          const f = e.dataTransfer.files?.[0];
          if (f) uploadFile(f);
        }}
        className={`rounded-lg border-2 border-dashed p-4 text-center transition-colors ${
          drag ? "border-gold bg-gold/5" : "border-border bg-muted/20"
        }`}
      >
        <Upload className="mx-auto h-6 w-6 text-muted-foreground" />
        <p className="mt-2 text-xs text-muted-foreground">اسحب ملف PDF هنا أو</p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          className="mt-2"
        >
          {busy ? <Loader2 className="ml-1 h-3 w-3 animate-spin" /> : <Upload className="ml-1 h-3 w-3" />}
          {busy ? "جارٍ الرفع…" : "اختر ملف"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0])}
          className="hidden"
        />
      </div>

      {/* URL input */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
          <Input
            dir="ltr"
            placeholder="أو ألصق رابط PDF من الإنترنت"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            className="pr-7 text-xs"
          />
        </div>
        <Button type="button" size="sm" variant="outline" onClick={applyUrl}>
          استخدم الرابط
        </Button>
      </div>
    </div>
  );
}
