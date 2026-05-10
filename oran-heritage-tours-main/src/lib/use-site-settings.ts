import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Settings = Record<string, any>;

export function useSiteSettings() {
  const [settings, setSettings] = useState<Settings>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    supabase
      .from("site_settings")
      .select("key, value")
      .then(({ data }) => {
        if (!mounted) return;
        const obj: Settings = {};
        (data ?? []).forEach((row) => {
          obj[row.key] = row.value;
        });
        setSettings(obj);
        setLoading(false);
      });

    const channel = supabase
      .channel(`site_settings_changes_${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "site_settings" },
        (payload: any) => {
          const row = payload.new ?? payload.old;
          if (!row) return;
          setSettings((prev) => ({ ...prev, [row.key]: payload.new?.value ?? prev[row.key] }));
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return { settings, loading };
}
