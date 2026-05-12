
-- 1) Lock down SECURITY DEFINER functions
REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 2) set_updated_at: ensure search_path
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- 3) Tighten bookings INSERT policy (require non-empty fields, and if user is logged in, must match)
DROP POLICY IF EXISTS "Anyone can create booking" ON public.bookings;
CREATE POLICY "Create booking with valid data"
ON public.bookings FOR INSERT
WITH CHECK (
  length(full_name) > 1
  AND length(phone) >= 6
  AND length(email) >= 5
  AND persons >= 1 AND persons <= 50
  AND (auth.uid() IS NULL OR user_id IS NULL OR user_id = auth.uid())
);
