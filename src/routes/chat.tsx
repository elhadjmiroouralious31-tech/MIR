import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Trash2, ShieldOff, MessageCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";

type Msg = {
  id: string;
  user_id: string;
  content: string;
  created_at: string;
  author?: { full_name: string | null; avatar_url: string | null } | null;
};

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "الدردشة العامة — السياحة الدينية في وهران" },
      { name: "description", content: "ساحة نقاش بين زوّار المنصة لتبادل تجارب الزيارات والاستفسارات." },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  const { user, isAdmin, loading } = useAuth();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  async function loadProfiles(ids: string[]) {
    const missing = ids.filter((id) => !profiles[id]);
    if (missing.length === 0) return;
    const { data } = await supabase.from("profiles").select("id, full_name, avatar_url").in("id", missing);
    if (data) {
      setProfiles((p) => {
        const next = { ...p };
        data.forEach((d: any) => (next[d.id] = d));
        return next;
      });
    }
  }

  useEffect(() => {
    supabase
      .from("messages")
      .select("id, user_id, content, created_at")
      .order("created_at", { ascending: true })
      .limit(200)
      .then(({ data }) => {
        const list = (data ?? []) as Msg[];
        setMessages(list);
        loadProfiles([...new Set(list.map((m) => m.user_id))]);
      });

    const channel = supabase
      .channel("chat-room")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const m = payload.new as Msg;
        setMessages((prev) => [...prev, m]);
        loadProfiles([m.user_id]);
      })
      .on("postgres_changes", { event: "DELETE", schema: "public", table: "messages" }, (payload) => {
        setMessages((prev) => prev.filter((m) => m.id !== (payload.old as Msg).id));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!user) return;
    supabase.from("user_blocks").select("user_id").eq("user_id", user.id).maybeSingle().then(({ data }) => {
      setBlocked(!!data);
    });
  }, [user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    const content = text.trim();
    if (!content) return;
    setSending(true);
    const { error } = await supabase.from("messages").insert({ user_id: user.id, content });
    setSending(false);
    if (error) return toast.error(error.message);
    setText("");
  }

  async function deleteMsg(id: string) {
    const { error } = await supabase.from("messages").delete().eq("id", id);
    if (error) return toast.error(error.message);
  }

  async function block(uid: string) {
    if (!confirm("حظر هذا المستخدم من الدردشة؟")) return;
    const { error } = await supabase.from("user_blocks").upsert({ user_id: uid, reason: "chat" });
    if (error) return toast.error(error.message);
    toast.success("تم الحظر");
  }

  if (loading) {
    return (
      <div className="container mx-auto flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8 md:px-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="h-11 w-11 rounded-full bg-gradient-emerald flex items-center justify-center">
          <MessageCircle className="h-5 w-5 text-gold" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-primary">الدردشة العامة</h1>
          <p className="text-xs text-muted-foreground">شارك تجربتك مع باقي الزوّار — كن لطيفاً ومحترماً.</p>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-soft flex flex-col h-[65vh]">
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="text-center text-sm text-muted-foreground py-10">لا توجد رسائل بعد.</div>
          ) : (
            messages.map((m) => {
              const p = profiles[m.user_id];
              const name = p?.full_name?.trim() || "زائر";
              const mine = m.user_id === user?.id;
              return (
                <div key={m.id} className={`flex gap-2 ${mine ? "flex-row-reverse" : ""}`}>
                  {p?.avatar_url ? (
                    <img src={p.avatar_url} alt={name} className="h-8 w-8 rounded-full object-cover" />
                  ) : (
                    <div className="h-8 w-8 rounded-full bg-gradient-emerald text-gold flex items-center justify-center text-xs font-display">
                      {name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className={`max-w-[75%] ${mine ? "items-end" : "items-start"} flex flex-col`}>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-medium text-foreground/80">{name}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(m.created_at).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                    <div
                      className={`mt-1 rounded-2xl px-3 py-2 text-sm leading-6 whitespace-pre-wrap ${
                        mine ? "bg-gradient-emerald text-primary-foreground" : "bg-muted text-foreground"
                      }`}
                    >
                      {m.content}
                    </div>
                    {(mine || isAdmin) && (
                      <div className="mt-1 flex gap-2 text-[11px]">
                        {(mine || isAdmin) && (
                          <button onClick={() => deleteMsg(m.id)} className="text-destructive hover:underline inline-flex items-center gap-1">
                            <Trash2 className="h-3 w-3" /> حذف
                          </button>
                        )}
                        {isAdmin && !mine && (
                          <button onClick={() => block(m.user_id)} className="text-amber-700 hover:underline inline-flex items-center gap-1">
                            <ShieldOff className="h-3 w-3" /> حظر
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-border p-3">
          {!user ? (
            <div className="text-center text-sm text-muted-foreground py-2">
              <Link to="/auth" className="text-gold hover:underline">سجّل الدخول</Link> للمشاركة في الدردشة.
            </div>
          ) : blocked ? (
            <div className="text-center text-sm text-destructive py-2">تم حظرك من الدردشة.</div>
          ) : (
            <form onSubmit={send} className="flex gap-2">
              <Input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="اكتب رسالتك…"
                maxLength={1000}
              />
              <Button type="submit" disabled={sending || !text.trim()} className="bg-gradient-emerald text-primary-foreground">
                {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
