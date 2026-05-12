import { createFileRoute } from "@tanstack/react-router";
import { DocumentsTab } from "@/components/admin/DocumentsTab";

export const Route = createFileRoute("/dashboard/documents")({
  component: () => <DocumentsTab />,
});
