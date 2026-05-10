import { createFileRoute } from "@tanstack/react-router";
import { SettingsTab } from "@/components/admin/AdminTabs";

export const Route = createFileRoute("/dashboard/settings")({
  component: () => <SettingsTab />,
});
