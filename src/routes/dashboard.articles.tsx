import { createFileRoute } from "@tanstack/react-router";
import { ArticlesTab } from "@/components/admin/AdminTabs";

export const Route = createFileRoute("/dashboard/articles")({
  component: () => <ArticlesTab />,
});
