import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useUI } from "@/lib/store";
import { AppHeader } from "@/components/app-header";
import { BottomTabs } from "@/components/bottom-tabs";

export const Route = createFileRoute("/app")({ component: AppLayout });

function AppLayout() {
  const hydrated = useUI((s) => s.hydrated);
  const role = useUI((s) => s.role);
  const navigate = useNavigate();

  useEffect(() => {
    if (hydrated && !role) navigate({ to: "/userPage" });
  }, [hydrated, role, navigate]);

  if (!hydrated || !role) {
    return <div className="min-h-screen bg-background" />;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <BottomTabs />
      <div className="flex-1 flex flex-col min-w-0 pb-20 md:pb-0 md:pl-60">
        <AppHeader />
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
