import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { MoreVertical, Sun, Moon, UserCog, Download, Type, ArrowLeft } from "lucide-react";
import { useState } from "react";
import { useUI } from "@/lib/store";
import { getDB } from "@/lib/db";
import { toast } from "sonner";

async function shareOrDownload(file: File): Promise<string> {
  const nav = navigator as any;
  if (nav.canShare && nav.canShare({ files: [file] })) {
    try { await nav.share({ files: [file], title: file.name }); return "shared"; } catch { }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a"); a.href = url; a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}

export function AppHeader() {
  const theme = useUI((s) => s.theme);
  const setTheme = useUI((s) => s.setTheme);
  const setRole = useUI((s) => s.setRole);
  const role = useUI((s) => s.role);
  const fontScale = useUI((s) => s.fontScale);
  const setFontScale = useUI((s) => s.setFontScale);
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [open, setOpen] = useState(false);
  const isSubPage = ["/app/teacherScoreEdit", "/app/teacherRecordEdit", "/app/teacherRecordEditSingle", "/app/headScoreView", "/app/headRecordView"].includes(path);

  const backup = async () => {
    try {
      const db = await getDB();
      const files = await db.getAll("imported_files");
      const blob = new Blob([JSON.stringify({ exportedAt: Date.now(), files }, null, 2)], { type: "application/json" });
      const f = new File([blob], `C-Hub_Backup_${new Date().toISOString().slice(0, 10)}.json`, { type: "application/json" });
      await shareOrDownload(f);
      toast.success("Backup ready");
    } catch (e: any) {
      toast.error(e.message || "Backup failed");
    }
    setOpen(false);
  };

  return (
    <header className="sticky top-0 z-[90] bg-background/85 backdrop-blur border-b border-border safe-top">
      <div className="flex items-center justify-between px-4 h-14">
        <div className="flex items-center gap-2">
          {isSubPage && (
            <button onClick={() => {
              const isScore = path.startsWith("/app/teacherScoreEdit") || path.startsWith("/app/headScoreView");
              const backPath = isScore
                ? (role === "teacher" ? "/app/teacherScorePage" : "/app/headScorePage")
                : (role === "teacher" ? "/app/teacherRecordPage" : "/app/headRecordPage");
              navigate({ to: backPath as any });
            }} aria-label="Back" className="-ml-1 p-1.5 rounded-md hover:bg-accent">
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <Link to={role === "teacher" ? "/app/teacherScorePage" : "/app/headScorePage"} className="font-display font-extrabold text-xl tracking-tight">
            <span className="text-primary">C</span>-Hub
          </Link>
        </div>
        <div className="relative">
          <button onClick={() => setOpen((v) => !v)} aria-label="Menu" className="p-2 rounded-md hover:bg-accent">
            <MoreVertical className="h-5 w-5" />
          </button>
          {open && (
            <>
              <div className="fixed inset-0 z-[95]" onClick={() => setOpen(false)} />
              <div className="absolute right-0 top-full mt-1 w-64 z-[100] rounded-xl border border-border bg-popover text-popover-foreground shadow-xl p-1">
                <button onClick={() => { setOpen(false); setRole(null); navigate({ to: "/userPage" }); }} className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-accent text-sm">
                  <UserCog className="h-4 w-4" /> Switch user
                </button>
                <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-accent text-sm">
                  {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  {theme === "dark" ? "Light mode" : "Dark mode"}
                </button>
                <button onClick={backup} className="flex w-full items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-accent text-sm">
                  <Download className="h-4 w-4" /> Backup all data
                </button>
                {isSubPage && (
                  <div className="border-t border-border mt-1 pt-2 px-3 pb-2">
                    <div className="flex items-center gap-2 text-sm font-medium mb-2"><Type className="h-4 w-4" /> Text size</div>
                    <input type="range" min={0.75} max={1.5} step={0.05} value={fontScale} onChange={(e) => setFontScale(parseFloat(e.target.value))} className="w-full accent-[var(--gold)]" />
                    <p className="text-xs text-muted-foreground mt-1 text-right">{Math.round(fontScale * 100)}%</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
