
-- 1. Add pdf_url to places
ALTER TABLE public.places ADD COLUMN IF NOT EXISTS pdf_url text;

-- 2. Comments table
CREATE TABLE IF NOT EXISTS public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  place_id uuid NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  content text NOT NULL CHECK (length(content) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_comments_place ON public.comments(place_id);

CREATE POLICY "Comments are public readable" ON public.comments
  FOR SELECT USING (true);
CREATE POLICY "Users insert own comments" ON public.comments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own comments" ON public.comments
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users delete own or admin" ON public.comments
  FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- 3. Ratings table
CREATE TABLE IF NOT EXISTS public.ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  place_id uuid NOT NULL REFERENCES public.places(id) ON DELETE CASCADE,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, place_id)
);
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_ratings_place ON public.ratings(place_id);

CREATE POLICY "Ratings public readable" ON public.ratings
  FOR SELECT USING (true);
CREATE POLICY "Users insert own rating" ON public.ratings
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own rating" ON public.ratings
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admin or owner delete rating" ON public.ratings
  FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- 4. User blocks (for chat ban)
CREATE TABLE IF NOT EXISTS public.user_blocks (
  user_id uuid PRIMARY KEY,
  reason text DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Blocks readable by all" ON public.user_blocks FOR SELECT USING (true);
CREATE POLICY "Admins manage blocks" ON public.user_blocks
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 5. Chat messages
CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content text NOT NULL CHECK (length(content) BETWEEN 1 AND 1000),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS idx_messages_created ON public.messages(created_at DESC);

CREATE POLICY "Messages public readable" ON public.messages
  FOR SELECT USING (true);
CREATE POLICY "Authenticated non-blocked send" ON public.messages
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND NOT EXISTS (SELECT 1 FROM public.user_blocks WHERE user_id = auth.uid()));
CREATE POLICY "Owner or admin delete" ON public.messages
  FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;

-- 6. Subscription requests
CREATE TABLE IF NOT EXISTS public.subscription_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  package_id uuid REFERENCES public.packages(id) ON DELETE SET NULL,
  full_name text NOT NULL,
  phone text NOT NULL,
  notes text DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.subscription_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own requests or admin" ON public.subscription_requests
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users create own request" ON public.subscription_requests
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins manage requests" ON public.subscription_requests
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete requests" ON public.subscription_requests
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_subreq_updated BEFORE UPDATE ON public.subscription_requests
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Update handle_new_user to grant admin to specific email
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  user_count integer;
  assigned_role public.app_role;
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    NEW.raw_user_meta_data->>'avatar_url'
  );

  IF lower(NEW.email) = 'elhadjmiroouralious31@gmail.com' THEN
    assigned_role := 'admin';
  ELSE
    SELECT COUNT(*) INTO user_count FROM public.user_roles;
    IF user_count = 0 THEN
      assigned_role := 'admin';
    ELSE
      assigned_role := 'user';
    END IF;
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, assigned_role);
  RETURN NEW;
END;
$function$;

-- Grant admin to existing user with that email if exists
DO $$
DECLARE u uuid;
BEGIN
  SELECT id INTO u FROM auth.users WHERE lower(email) = 'elhadjmiroouralious31@gmail.com' LIMIT 1;
  IF u IS NOT NULL THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (u, 'admin')
    ON CONFLICT (user_id, role) DO NOTHING;
  END IF;
END $$;

-- 8. Storage policies for place PDFs in 'documents' bucket (already exists, public)
-- Admin upload policies are likely already there from earlier migrations. Add if missing:
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Admins manage place pdfs') THEN
    CREATE POLICY "Admins manage place pdfs" ON storage.objects
      FOR ALL TO authenticated
      USING (bucket_id = 'documents' AND public.has_role(auth.uid(), 'admin'))
      WITH CHECK (bucket_id = 'documents' AND public.has_role(auth.uid(), 'admin'));
  END IF;
END $$;
