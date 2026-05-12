import { createFileRoute } from "@tanstack/react-router";
import { BookingsTab } from "@/components/admin/AdminTabs";

export const Route = createFileRoute("/dashboard/bookings")({
  component: () => <BookingsTab />,
});
