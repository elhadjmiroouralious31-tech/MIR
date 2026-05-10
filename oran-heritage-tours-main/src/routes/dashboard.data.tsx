import { createFileRoute } from "@tanstack/react-router";
import { ExportTab } from "@/components/admin/AdminTabs";

export const Route = createFileRoute("/dashboard/data")({
  component: () => <ExportTab />,
});
