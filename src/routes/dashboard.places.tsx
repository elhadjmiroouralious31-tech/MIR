import { createFileRoute } from "@tanstack/react-router";
import { PlacesTab } from "@/components/admin/AdminTabs";

export const Route = createFileRoute("/dashboard/places")({
  component: () => <PlacesTab />,
});
