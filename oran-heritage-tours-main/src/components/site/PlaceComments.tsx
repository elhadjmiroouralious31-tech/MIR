import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Trash2, ShieldOff, Loader2, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";

type Comment = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  profiles?: { full_name: string | null; avatar_url: string | null } | null;
};

type Rating = { user_id: string; rating: number };

interface Props {
  placeId: string;
}

export function PlaceComments({ placeId }: Props) {
  const { user, isAdmin } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [myRating, setMyRating] = useState<number>(0);
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);

  async function load() {
    setLoading(true);
    const [c, r] = await Promise.all([
      supabase
        .from("comments")
        .select("id, user_id, content, created_at, profiles:profiles!comments_user_id_fkey(full_name, avatar_url)")
        .eq("place_id", placeId)
        .order("created_at", { ascending: false }),
      supabase.from("ratings").select("user_id, rating").eq("place_id", placeId),
    ]);
    // ملاحظة: العلاقة بدون FK معرّفة، نعتمد fetch احتياطي
    let list = (c.data ?? []) as any[];
    if (list.length && !list[0].profiles) {
      const ids = [...new Set(list.map((x) => x.user_id))];
      const { data: profs } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("id", ids);
      const map = new Map((profs ?? []).map((p: any) => [p.id, p]));
      list = list.map((x) => ({ ...x, profiles: map.get(x.user_id) ?? null }));
    }
    setComments(list as Comment[]);
    setRatings((r.data ?? []) as Rating[]);
    if (user) {
      const mine = (r.data ?? []).find((x: Rating) => x.user_id === user.id);
      setMyRating(mine?.rating ?? 0);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placeId, user?.id]);

  const avg = ratings.length ? ratings.reduce((s, r) => s + r.rating, 0) / ratings.length : 0;

  async function rate(value: number) {
    if (!user) return toast.error("سجّل الدخول للتقييم");
    const { error } = await supabase
      .from("ratings")
      .upsert({ user_id: user.id, place_id: placeId, rating: value }, { onConflict: "user_id,place_id" });
    if (error) return toast.error(error.message);
    setMyRating(value);
    toast.success("تم تسجيل تقييمك");
    load();
  }

  async function postComment(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return toast.error("سجّل الدخول للتعليق");
    if (content.trim().length < 2) return toast.error("التعليق قصير جداً");
    setPosting(true);
    const { error } = await supabase.from("comments").insert({
      user_id: user.id,
      place_id: placeId,
      content: content.trim(),
    });
    setPosting(false);
    if (error) return toast.error(error.message);
    setContent("");
    toast.success("تم نشر التعليق");
    load();
  }

  async function deleteComment(id: string) {
    if (!confirm("حذف التعليق؟")) return;
    const { error } = await supabase.from("comments").delete().eq("id", id);
    if (error) return toast.error(error.message);
    load();
  }

  async function blockUser(uid: string) {
    if (!confirm("حظر هذا المستخدم من الدردشة؟")) return;
    const { error } = await supabase.from("user_blocks").upsert({ user_id: uid, reason: "spam" });
    if (error) return toast.error(error.message);
    toast.success("تم الحظر");
  }

  return (
    <div className="space-y-6">
      {/* Rating summary */}
      <div className="rounded-xl border border-gold/30 bg-gold/5 p-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="flex items-center gap-2">
              <StarRow value={Math.round(avg)} size={20} />
              <span className="font-display text-2xl font-bold text-primary">{avg.toFixed(1)}</span>
              <span className="text-sm text-muted-foreground">/ 5</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              من {ratings.length} {ratings.length === 1 ? "تقييم" : "تقييم"}
            </p>
          </div>

          {user ? (
            <div className="flex flex-col items-end gap-1">
              <span className="text-xs text-muted-foreground">تقييمك</span>
              <StarRow value={myRating} interactive onChange={rate} size={28} />
            </div>
          ) : (
            <Link to="/auth" className="text-sm text-gold hover:underline">
              سجّل الدخول للتقييم →
            </Link>
          )}
        </div>
      </div>

      {/* Comment form */}
      {user ? (
        <form onSubmit={postComment} className="space-y-2">
          <Textarea
            rows={3}
            placeholder="اكتب تعليقك…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            maxLength={2000}
          />
          <div className="flex justify-end">
            <Button type="submit" disabled={posting} className="bg-gradient-emerald text-primary-foreground">
              {posting ? <Loader2 className="ml-2 h-4 w-4 animate-spin" /> : <MessageSquare className="ml-2 h-4 w-4" />}
              نشر التعليق
            </Button>
          </div>
        </form>
      ) : (
        <div className="rounded-md border border-border bg-muted/30 p-4 text-sm text-center text-muted-foreground">
          <Link to="/auth" className="text-gold hover:underline">سجّل الدخول</Link> لكتابة تعليق.
        </div>
      )}

      {/* Comments list */}
      <div>
        <h4 className="font-display text-base font-bold text-primary mb-3">
          التعليقات ({comments.length})
        </h4>
        {loading ? (
          <div className="text-center py-6 text-muted-foreground text-sm">جارٍ التحميل…</div>
        ) : comments.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm">لا توجد تعليقات بعد. كن أول من يعلّق.</div>
        ) : (
          <ul className="space-y-3">
            {comments.map((c) => {
              const name = c.profiles?.full_name?.trim() || "زائر";
              const initial = name.charAt(0).toUpperCase();
              const canDelete = isAdmin || c.user_id === user?.id;
              return (
                <li key={c.id} className="rounded-xl border border-border bg-card p-4 shadow-soft">
                  <div className="flex items-start gap-3">
                    {c.profiles?.avatar_url ? (
                      <img src={c.profiles.avatar_url} alt={name} className="h-9 w-9 rounded-full object-cover ring-1 ring-gold/30" />
                    ) : (
                      <div className="h-9 w-9 rounded-full bg-gradient-emerald text-gold font-display flex items-center justify-center">
                        {initial}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="font-medium text-sm text-foreground">{name}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {new Date(c.created_at).toLocaleDateString("ar-DZ", { dateStyle: "medium" })}
                        </div>
                      </div>
                      <p className="mt-2 text-sm leading-7 text-foreground/85 whitespace-pre-wrap">{c.content}</p>
                      {(canDelete || isAdmin) && (
                        <div className="mt-2 flex gap-2">
                          {canDelete && (
                            <button
                              onClick={() => deleteComment(c.id)}
                              className="text-xs text-destructive hover:underline inline-flex items-center gap-1"
                            >
                              <Trash2 className="h-3 w-3" /> حذف
                            </button>
                          )}
                          {isAdmin && c.user_id !== user?.id && (
                            <button
                              onClick={() => blockUser(c.user_id)}
                              className="text-xs text-amber-700 hover:underline inline-flex items-center gap-1"
                            >
                              <ShieldOff className="h-3 w-3" /> حظر المستخدم
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function StarRow({
  value,
  size = 18,
  interactive = false,
  onChange,
}: {
  value: number;
  size?: number;
  interactive?: boolean;
  onChange?: (v: number) => void;
}) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center gap-0.5" dir="ltr">
      {[1, 2, 3, 4, 5].map((n) => {
        const filled = (hover || value) >= n;
        return (
          <button
            key={n}
            type="button"
            disabled={!interactive}
            onMouseEnter={() => interactive && setHover(n)}
            onMouseLeave={() => interactive && setHover(0)}
            onClick={() => interactive && onChange?.(n)}
            className={interactive ? "transition-transform hover:scale-110" : "cursor-default"}
            aria-label={`${n} نجوم`}
          >
            <Star
              style={{ width: size, height: size }}
              className={filled ? "fill-gold text-gold" : "text-muted-foreground/40"}
            />
          </button>
        );
      })}
    </div>
  );
}
