
-- Documents table for PDFs (books, articles, memoires)
CREATE TABLE IF NOT EXISTS public.documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  file_url text NOT NULL,
  file_type text NOT NULL DEFAULT 'local' CHECK (file_type IN ('local','url')),
  category text NOT NULL DEFAULT 'article' CHECK (category IN ('book','article','memoire')),
  cover_url text,
  size_bytes bigint NOT NULL DEFAULT 0,
  downloads_count integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Documents are public" ON public.documents
  FOR SELECT USING (published = true OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "Admins manage documents" ON public.documents
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Public RPC to increment download counter
CREATE OR REPLACE FUNCTION public.increment_document_downloads(_id uuid)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.documents SET downloads_count = downloads_count + 1 WHERE id = _id;
$$;

GRANT EXECUTE ON FUNCTION public.increment_document_downloads(uuid) TO anon, authenticated;

CREATE TRIGGER documents_updated_at
  BEFORE UPDATE ON public.documents
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Storage bucket for PDFs
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents','documents', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Documents bucket public read" ON storage.objects
  FOR SELECT USING (bucket_id = 'documents');

CREATE POLICY "Admins upload documents" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'documents' AND public.has_role(auth.uid(),'admin'));

CREATE POLICY "Admins update documents files" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'documents' AND public.has_role(auth.uid(),'admin'));

CREATE POLICY "Admins delete documents files" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'documents' AND public.has_role(auth.uid(),'admin'));
