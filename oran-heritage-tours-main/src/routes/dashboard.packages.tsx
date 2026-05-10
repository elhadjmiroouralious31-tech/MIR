import { createFileRoute } from "@tanstack/react-router";
import { PackagesTab } from "@/components/admin/AdminTabs";

export const Route = createFileRoute("/dashboard/packages")({
  component: () => <PackagesTab />,
});
