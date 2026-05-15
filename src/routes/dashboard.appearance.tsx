import { createFileRoute } from "@tanstack/react-router";
import { AppearanceTab } from "@/components/admin/AppearanceTab";

export const Route = createFileRoute("/dashboard/appearance")({
  component: () => <AppearanceTab />,
});
