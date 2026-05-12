
-- Roles enum + table
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN LANGUAGE SQL STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Admins can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Profiles are viewable by owner" ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid());
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- Auto-create profile + default user role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''));
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- updated_at helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- Places
CREATE TYPE public.place_category AS ENUM ('mosque', 'shrine', 'church');
CREATE TABLE public.places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category place_category NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  history TEXT DEFAULT '',
  image_url TEXT DEFAULT '',
  location TEXT DEFAULT 'وهران',
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.places ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Places are public" ON public.places FOR SELECT USING (true);
CREATE POLICY "Admins manage places" ON public.places FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER places_updated BEFORE UPDATE ON public.places FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Packages
CREATE TYPE public.package_tier AS ENUM ('standard', 'premium', 'luxury');
CREATE TABLE public.packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  tier package_tier NOT NULL,
  price_dzd INT NOT NULL,
  duration TEXT NOT NULL DEFAULT 'يوم واحد',
  transport TEXT NOT NULL DEFAULT '',
  dining TEXT NOT NULL DEFAULT '',
  places_count INT NOT NULL DEFAULT 3,
  features TEXT[] NOT NULL DEFAULT '{}',
  image_url TEXT DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT true,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Packages are public" ON public.packages FOR SELECT USING (true);
CREATE POLICY "Admins manage packages" ON public.packages FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER packages_updated BEFORE UPDATE ON public.packages FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Articles
CREATE TABLE public.articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'مقال',
  author TEXT NOT NULL DEFAULT '',
  image_url TEXT DEFAULT '',
  published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.articles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Published articles public" ON public.articles FOR SELECT USING (published = true OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage articles" ON public.articles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER articles_updated BEFORE UPDATE ON public.articles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Bookings
CREATE TABLE public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  package_id UUID REFERENCES public.packages(id) ON DELETE SET NULL,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  travel_date DATE NOT NULL,
  persons INT NOT NULL DEFAULT 1,
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users view own bookings" ON public.bookings FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Anyone can create booking" ON public.bookings FOR INSERT WITH CHECK (true);
CREATE POLICY "Admins manage bookings" ON public.bookings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete bookings" ON public.bookings FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER bookings_updated BEFORE UPDATE ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Site settings (key-value)
CREATE TABLE public.site_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Settings are public" ON public.site_settings FOR SELECT USING (true);
CREATE POLICY "Admins manage settings" ON public.site_settings FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER settings_updated BEFORE UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Seed default settings
INSERT INTO public.site_settings (key, value) VALUES
  ('hero', '{"title":"السياحة الدينية في ولاية وهران","subtitle":"اكتشف عبق التاريخ بين مساجد عثمانية، أضرحة صوفية، وكنائس عريقة في لؤلؤة الغرب الجزائري","cta":"احجز جولتك الآن"}'::jsonb),
  ('contact', '{"phone":"+213 555 000 000","email":"contact@oran-tourism.dz","address":"وهران، الجزائر","facebook":"#","instagram":"#","youtube":"#","whatsapp":"+213555000000"}'::jsonb),
  ('about', '{"title":"عن الموقع","content":"منصة متخصصة في تنظيم رحلات السياحة الدينية والثقافية في ولاية وهران، نقدم باقات متنوعة لزيارة أهم المعالم الدينية والتاريخية في المنطقة."}'::jsonb),
  ('theme', '{"font":"Cairo","primary":"emerald-gold"}'::jsonb);

-- Seed places
INSERT INTO public.places (name, category, description, history, display_order) VALUES
  ('مسجد عبد الحميد بن باديس (الجامع الكبير)', 'mosque', 'أحد أكبر وأحدث المساجد في الجزائر، يمثل رمزاً دينياً حديثاً للمدينة بمئذنة شاهقة وقاعة صلاة ضخمة ذات طابع مغاربي معاصر.', 'يعد من أبرز المعالم الدينية الحديثة في وهران.', 1),
  ('مسجد الباي محمد بن عثمان الكبير', 'mosque', 'من أهم المساجد العثمانية في وهران، بُني بعد استرجاع المدينة من الإسبان.', 'يعكس العمارة الإسلامية التقليدية البسيطة والهادئة.', 2),
  ('مسجد حسن الباشا', 'mosque', 'مسجد عثماني تاريخي يعود للقرن 18، يتميز بزخارفه البسيطة وقيمته التاريخية كأحد أقدم المساجد في المدينة.', 'بُني في الحقبة العثمانية ويعتبر من المعالم النادرة.', 3),
  ('مسجد سيدي الهواري', 'mosque', 'يقع في الحي العتيق، ويرتبط بالولي الصالح سيدي الهواري، ويعتبر مركزاً دينياً وروحياً مهماً في وهران القديمة.', 'مركز روحي قديم في قلب المدينة العتيقة.', 4),
  ('مسجد الإمام الهواري الجديد', 'mosque', 'من المساجد الحديثة التي تم تطويرها لتلبية احتياجات السكان، ويجمع بين الطابع العصري والهوية الإسلامية.', '', 5),
  ('مسجد الإخوة الثلاثة', 'mosque', 'من المساجد المعروفة في الأحياء الشعبية لوهران، ويتميز بنشاطه الديني والاجتماعي.', '', 6),
  ('ضريح سيدي الهواري', 'shrine', 'أشهر ضريح في وهران، يعود للولي الصالح سيدي الهواري، ويعد مركزاً روحانياً مهماً ومزاراً دينياً معروفاً.', 'مزار صوفي تاريخي.', 7),
  ('ضريح سيدي بلعباس الصغير', 'shrine', 'يُعد من الأضرحة الصوفية المرتبطة بالطرق الدينية التقليدية في المنطقة.', '', 8),
  ('زاوية الشيخ العلاوي', 'shrine', 'من الزوايا الصوفية التي تنتشر في الغرب الجزائري ولها امتداد روحي في وهران، وتهتم بالذكر وتعليم القرآن.', '', 9),
  ('الزوايا القادرية والتجانية', 'shrine', 'تنتشر في عدة أحياء من وهران، وتلعب دوراً في التعليم الديني والتصوف.', '', 10),
  ('كنيسة سانتا كروز (Chapelle Santa Cruz)', 'church', 'تقع على جبل مرجاجو، وهي من أشهر المعالم الدينية المسيحية في وهران، بُنيت في القرن 19 خلال الفترة الاستعمارية الفرنسية.', 'توفر إطلالة بانورامية رائعة على المدينة.', 11),
  ('كنيسة القلب المقدس (Sacré-Cœur)', 'church', 'كنيسة تاريخية من الحقبة الفرنسية، تتميز بالعمارة القوطية الأوروبية، وهي اليوم معلم ثقافي أكثر من كونها دينياً نشطاً.', '', 12),
  ('كاتدرائية سان لويس (Cathédrale d''Oran)', 'church', 'كاتدرائية قديمة تحولت لاحقاً إلى مكتبة أو منشأة ثقافية، وتُعتبر من أهم المباني الدينية المسيحية في تاريخ المدينة.', '', 13),
  ('كنيسة سانت أوجين (Saint Eugène)', 'church', 'كانت تخدم الجالية الأوروبية خلال الفترة الاستعمارية، وتُعد جزءاً من التراث الديني المعماري في وهران.', '', 14);

-- Seed packages
INSERT INTO public.packages (name, tier, price_dzd, duration, transport, dining, places_count, features, display_order) VALUES
  ('الباقة الأساسية', 'standard', 4500, 'يوم واحد', 'حافلة سياحية مكيفة', 'مطعم متوسط (وجبة رئيسية)', 3, ARRAY['زيارة 3 أماكن دينية','مرشد سياحي مرافق','وجبة غداء','مياه ومرطبات'], 1),
  ('الباقة المميزة', 'premium', 9500, 'يوم كامل', 'مركبة فان فاخرة (8 أشخاص)', 'مطعم راقٍ مع مأكولات تقليدية', 5, ARRAY['زيارة 5 أماكن دينية وتاريخية','مرشد ديني وتاريخي متخصص','وجبتان (غداء وعشاء)','جلسة شاي تقليدية','تصوير احترافي للذكرى'], 2),
  ('الباقة الفاخرة', 'luxury', 18000, 'يومان', 'سيارة فاخرة خاصة (مرسيدس / SUV)', 'مطاعم فاخرة من فئة 5 نجوم', 8, ARRAY['زيارة 8 أماكن مع تنظيم خاص','مرشد شخصي ثنائي اللغة','إقامة فندق 5 نجوم','جميع الوجبات + ضيافة كاملة','جولات بانورامية حصرية','هدية تذكارية فاخرة'], 3);

-- Seed articles
INSERT INTO public.articles (title, excerpt, content, category, author) VALUES
  ('تاريخ المسجد العثماني في وهران', 'نظرة على البصمة المعمارية العثمانية في مساجد وهران التاريخية وكيف شكلت هوية المدينة الدينية.', 'تتميز وهران بإرث معماري عثماني فريد...', 'مذكرة تاريخية', 'إدارة الموقع'),
  ('سيدي الهواري: ولي وهران ومركز روحانيتها', 'قراءة في سيرة الولي الصالح سيدي الهواري ودوره في نشر العلم والتصوف.', 'يعد سيدي الهواري من أبرز أعلام التصوف...', 'مقال', 'إدارة الموقع'),
  ('سانتا كروز: حكاية كنيسة فوق الجبل', 'كيف بُنيت كنيسة سانتا كروز على جبل مرجاجو وأصبحت رمزاً يطل على وهران؟', 'تعود قصة بناء كنيسة سانتا كروز إلى القرن التاسع عشر...', 'كتاب', 'إدارة الموقع');
