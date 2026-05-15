import { useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Props = {
  value?: string | null;
  onChange: (url: string) => void;
  /** أقصى عرض للصورة بعد التصغير (بالبكسل) */
  defaultMaxWidth?: number;
  /** جودة JPEG/WEBP من 0.5 إلى 1 */
  defaultQuality?: number;
  label?: string;
};

/** يضغط الصورة في المتصفح إلى أبعاد محدّدة قبل الرفع. */
async function compressImage(file: File, maxWidth: number, quality: number): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, maxWidth / bitmap.width);
  const w = Math.round(bitmap.width * ratio);
  const h = Math.round(bitmap.height * ratio);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0, w, h);
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob failed"))),
      "image/webp",
      quality,
    ),
  );
}

export function MediaUploader({
  value,
  onChange,
  defaultMaxWidth = 1600,
  defaultQuality = 0.85,
  label = "الصورة",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [maxWidth, setMaxWidth] = useState(defaultMaxWidth);
  const [quality, setQuality] = useState(defaultQuality);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("الملف ليس صورة");
      return;
    }
    setBusy(true);
    try {
      const blob = await compressImage(file, maxWidth, quality);
      const ext = "webp";
      const path = `uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage.from("media").upload(path, blob, {
        contentType: "image/webp",
        cacheControl: "3600",
        upsert: false,
      });
      if (error) throw error;
      const { data } = supabase.storage.from("media").getPublicUrl(path);
      onChange(data.publicUrl);
      toast.success("تم رفع الصورة");
    } catch (err: any) {
      toast.error(err.message ?? "فشل رفع الصورة");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
      <Label className="text-xs font-semibold text-muted-foreground">{label}</Label>

      <div className="flex items-start gap-3">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md border border-border bg-muted flex items-center justify-center">
          {value ? (
            <img src={value} alt="" className="h-full w-full object-cover" />
          ) : (
            <ImageIcon className="h-8 w-8 text-muted-foreground" />
          )}
        </div>

        <div className="flex-1 space-y-2">
          <Input
            dir="ltr"
            placeholder="https://… أو ارفع من الأسفل"
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            className="text-xs"
          />

          <div className="grid grid-cols-2 gap-2">
            <label className="text-xs">
              العرض (px)
              <Input
                type="number"
                min={400}
                max={2400}
                step={100}
                value={maxWidth}
                onChange={(e) => setMaxWidth(parseInt(e.target.value) || 1600)}
                className="h-8 text-xs mt-1"
              />
            </label>
            <label className="text-xs">
              الجودة ({Math.round(quality * 100)}%)
              <Input
                type="range"
                min={0.5}
                max={1}
                step={0.05}
                value={quality}
                onChange={(e) => setQuality(parseFloat(e.target.value))}
                className="h-8 mt-1"
              />
            </label>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="w-full"
          >
            {busy ? (
              <Loader2 className="ml-2 h-4 w-4 animate-spin" />
            ) : (
              <Upload className="ml-2 h-4 w-4" />
            )}
            {busy ? "جارٍ الرفع…" : "رفع صورة من جهازك"}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
        </div>
      </div>
    </div>
  );
}
