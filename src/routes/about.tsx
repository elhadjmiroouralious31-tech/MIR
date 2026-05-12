import { createFileRoute } from "@tanstack/react-router";
import { useSiteSettings } from "@/lib/use-site-settings";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "من نحن — السياحة الدينية في وهران" },
      {
        name: "description",
        content:
          "تعرّف على رؤيتنا ورسالتنا في تنظيم الجولات الدينية والثقافية بمدينة وهران.",
      },
    ],
  }),
  component: AboutPage,
});

const DEFAULT_CONTENT = `
نحن منصة متخصصة في تنظيم الجولات الدينية والثقافية في ولاية وهران،
نسعى لإحياء الموروث الروحي والتاريخي من خلال جولات منظمة لأهم المساجد
العثمانية، الأضرحة الصوفية، والكنائس العريقة في المدينة.

رسالتنا: تقديم تجربة سياحية أصيلة، تجمع بين العمق الروحي والقيمة المعرفية،
في إطار من الراحة والاحتراف.
`.trim();

function AboutPage() {
  const { settings, loading } = useSiteSettings();
  const about = (settings.about ?? {}) as {
    title?: string;
    subtitle?: string;
    content?: string;
    image_url?: string;
  };

  if (loading) {
    return (
      <div className="container mx-auto flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const title = about.title?.trim() || "من نحن";
  const subtitle = about.subtitle?.trim() || "رحلات روحانية وتاريخية في قلب وهران";
  const content = about.content?.trim() || DEFAULT_CONTENT;

  return (
    <div className="container mx-auto max-w-4xl px-4 py-12 md:px-6 md:py-16">
      <header className="text-center mb-10">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-primary">
          {title}
        </h1>
        <p className="mt-3 text-muted-foreground leading-7">{subtitle}</p>
      </header>

      {about.image_url && (
        <div className="mb-10 overflow-hidden rounded-2xl shadow-soft">
          <img
            src={about.image_url}
            alt={title}
            loading="lazy"
            className="w-full h-auto object-cover"
          />
        </div>
      )}

      <article className="rounded-2xl border border-border bg-card p-6 md:p-10 shadow-soft">
        <div className="prose prose-emerald max-w-none whitespace-pre-wrap text-foreground/90 leading-8 text-base md:text-lg">
          {content}
        </div>
      </article>
    </div>
  );
}
