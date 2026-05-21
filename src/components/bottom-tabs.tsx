import { Link, useRouterState } from "@tanstack/react-router";
import { ClipboardList, Users, Database, FileText } from "lucide-react";
import { useUI } from "@/lib/store";

export function BottomTabs() {
  const role = useUI((s) => s.role);
  const path = useRouterState({ select: (s) => s.location.pathname });
  const isTeacher = role === "teacher";

  const tabs = isTeacher
    ? [
        { to: "/app/teacherScorePage", label: "Enter Scores", Icon: ClipboardList, matches: ["/app/teacherScorePage", "/app/teacherScoreEdit"] },
        { to: "/app/teacherRecordPage", label: "Enter Records", Icon: Users, matches: ["/app/teacherRecordPage", "/app/teacherRecordEdit"] },
        { to: "/app/teacherDataPage", label: "Data", Icon: Database, matches: ["/app/teacherDataPage"] },
      ]
    : [
        { to: "/app/headScorePage", label: "View Scores", Icon: ClipboardList, matches: ["/app/headScorePage", "/app/headScoreView"] },
        { to: "/app/headRecordPage", label: "View Records", Icon: Users, matches: ["/app/headRecordPage", "/app/headRecordView"] },
        { to: "/app/headReport", label: "Reports", Icon: FileText, matches: ["/app/headReport"] },
      ];

  const renderTab = (t: typeof tabs[number]) => {
    const active = t.matches.some((m) => path.startsWith(m));
    return (
      <Link key={t.to} to={t.to} className="flex flex-col items-center justify-center gap-1 relative">
        <t.Icon className={`h-5 w-5 ${active ? "text-primary" : "text-muted-foreground"}`} />
        <span className={`text-[11px] font-medium ${active ? "text-primary" : "text-muted-foreground"}`}>{t.label}</span>
        {active && <span className="absolute top-0 h-0.5 w-10 rounded-b bg-primary" />}
      </Link>
    );
  };

  const renderSidebarTab = (t: typeof tabs[number]) => {
    const active = t.matches.some((m) => path.startsWith(m));
    return (
      <Link key={t.to} to={t.to} className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${active ? "bg-primary/10 text-primary" : "text-foreground hover:bg-accent"}`}>
        <t.Icon className="h-4 w-4" /> {t.label}
      </Link>
    );
  };

  return (
    <>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-card/95 backdrop-blur safe-bottom">
        <div className="grid grid-cols-3 h-16">
          {tabs.map(renderTab)}
        </div>
      </nav>
      <aside className="hidden md:flex fixed top-0 left-0 h-full w-60 border-r border-border bg-card flex-col p-4 z-30">
        <div className="px-2 py-3 mb-4">
          <p className="font-display font-extrabold text-2xl"><span className="text-primary">C</span>-Hub</p>
          <p className="text-xs text-muted-foreground">Celagg Suite</p>
        </div>
        <div className="flex flex-col gap-1">
          {tabs.map(renderSidebarTab)}
        </div>
      </aside>
    </>
  );
}
