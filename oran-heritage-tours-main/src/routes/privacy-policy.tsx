import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { title: "سياسة الخصوصية — السياحة الدينية في وهران" },
      { name: "description", content: "سياسة الخصوصية وحماية البيانات على منصة السياحة الدينية في وهران." },
    ],
  }),
  component: PrivacyPolicyPage,
});

function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
      <div className="flex items-center gap-3 mb-6">
        <div className="h-12 w-12 rounded-full bg-gradient-emerald flex items-center justify-center">
          <ShieldCheck className="h-6 w-6 text-gold" />
        </div>
        <h1 className="font-display text-3xl md:text-4xl font-bold text-primary">سياسة الخصوصية</h1>
      </div>

      <div className="prose prose-emerald max-w-none text-foreground/85 leading-8 space-y-6">
        <section>
          <h2 className="font-display text-xl font-bold text-primary mt-6 mb-2">1. البيانات التي نجمعها</h2>
          <p>
            نقوم بجمع الحد الأدنى من البيانات اللازمة لتقديم خدماتنا: الاسم، البريد الإلكتروني،
            رقم الهاتف (اختياري)، الصورة الشخصية، إضافة إلى تعليقاتك وتقييماتك ورسائلك في الدردشة.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-primary mt-6 mb-2">2. تسجيل الدخول عبر Google</h2>
          <p>
            عند تسجيل الدخول باستخدام حساب Google، نستلم فقط: الاسم، البريد الإلكتروني، والصورة الشخصية
            من حسابك. لا نطّلع على كلمة مرورك أو أي بيانات حساسة أخرى.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-primary mt-6 mb-2">3. حماية البيانات</h2>
          <p>
            نستخدم تشفيراً معيارياً (HTTPS) لجميع الاتصالات، ونعتمد على Row-Level Security
            لحماية البيانات على مستوى قاعدة البيانات. لا نشارك بياناتك مع أطراف ثالثة لأغراض تسويقية.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-primary mt-6 mb-2">4. ملفات تعريف الارتباط (Cookies)</h2>
          <p>
            نستخدم ملفات تعريف ضرورية لإبقاء جلستك مفتوحة وتذكير تفضيلاتك (مثل الوضع الداكن).
            لا نستخدم Cookies للتتبع الإعلاني.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-primary mt-6 mb-2">5. حقوقك</h2>
          <ul className="list-disc pr-6 space-y-1">
            <li>الاطلاع على بياناتك وتعديلها من صفحة "حسابي".</li>
            <li>حذف حسابك بالتواصل معنا.</li>
            <li>طلب نسخة من بياناتك.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl font-bold text-primary mt-6 mb-2">6. التواصل</h2>
          <p>
            لأي استفسار يخص الخصوصية، يمكنك التواصل معنا عبر صفحة <a href="/contact" className="text-gold hover:underline">اتصل بنا</a>.
          </p>
        </section>

        <p className="text-xs text-muted-foreground mt-8">
          آخر تحديث: {new Date().toLocaleDateString("ar-DZ", { year: "numeric", month: "long", day: "numeric" })}
        </p>
      </div>
    </div>
  );
}
