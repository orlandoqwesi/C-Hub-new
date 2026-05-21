import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { clearAll, clearByType, getDB, persistStorage } from "@/lib/db";
import { Database, Download, Trash2, ShieldCheck, HardDrive } from "lucide-react";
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

export const Route = createFileRoute("/app/teacherDataPage")({ component: DataPage });

function DataPage() {
  const [stats, setStats] = useState<{ count: number; bytes: number; persistent: boolean }>({ count: 0, bytes: 0, persistent: false });

  const refresh = async () => {
    try {
      const db = await getDB();
      const files = await db.getAll("imported_files");
      const bytes = new Blob([JSON.stringify(files)]).size;
      const persistent = (await navigator.storage?.persisted?.()) ?? false;
      setStats({ count: files.length, bytes, persistent });
    } catch {}
  };
  useEffect(() => { refresh(); }, []);

  const backup = async (type?: "scores" | "records") => {
    try {
      const db = await getDB();
      const all = await db.getAll("imported_files");
      const files = type ? all.filter((f) => f.type === type) : all;
      const blob = new Blob([JSON.stringify({ exportedAt: Date.now(), files }, null, 2)], { type: "application/json" });
      const name = `C-Hub_${type ?? "All"}_${new Date().toISOString().slice(0, 10)}.json`;
      await shareOrDownload(new File([blob], name, { type: "application/json" }));
      toast.success("Backup ready");
    } catch (e: any) {
      toast.error(e.message || "Failed");
    }
  };

  const clear = async (type?: "scores" | "records") => {
    if (!confirm(type ? `Delete all ${type} data? This cannot be undone.` : "Delete ALL imported files and data? This cannot be undone.")) return;
    if (type) await clearByType(type); else await clearAll();
    toast("Cleared");
    refresh();
  };

  return (
    <div className="p-5 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">Data Management</h1>
        <p className="text-sm text-muted-foreground">Backups, exports and storage controls.</p>
      </div>

      <section className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-2 mb-3 text-sm font-semibold"><HardDrive className="h-4 w-4" /> Storage</div>
        <div className="grid grid-cols-3 gap-3 text-center">
          <Stat label="Files" value={String(stats.count)} />
          <Stat label="Used" value={formatBytes(stats.bytes)} />
          <Stat label="Persistent" value={stats.persistent ? "Yes ✓" : "No"} />
        </div>
        {!stats.persistent && (
          <button onClick={async () => { await persistStorage(); refresh(); }} className="mt-3 w-full text-sm rounded-lg border border-border py-2 hover:bg-accent">
            Request persistent storage
          </button>
        )}
      </section>

      <Section icon={Database} title="Backup">
        <Action onClick={() => backup()}>Backup all data</Action>
        <Action onClick={() => backup("scores")}>Backup scores only</Action>
        <Action onClick={() => backup("records")}>Backup records only</Action>
      </Section>

      <Section icon={Download} title="Share">
        <p className="text-xs text-muted-foreground mb-2">Per-file sharing is on each score/record page via the share button.</p>
      </Section>

      <Section icon={Trash2} title="Clear data" tone="destructive">
        <Action danger onClick={() => clear()}>Clear all data</Action>
        <Action danger onClick={() => clear("scores")}>Clear scores only</Action>
        <Action danger onClick={() => clear("records")}>Clear records only</Action>
      </Section>

      <div className="flex items-center gap-2 justify-center text-xs text-muted-foreground pt-4">
        <ShieldCheck className="h-3.5 w-3.5" /> All data stays on your device.
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted p-3">
      <p className="font-display font-bold text-lg">{value}</p>
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
    </div>
  );
}
function Section({ icon: Icon, title, children, tone }: any) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4">
      <div className={`flex items-center gap-2 mb-3 text-sm font-semibold ${tone === "destructive" ? "text-destructive" : ""}`}><Icon className="h-4 w-4" /> {title}</div>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}
function Action({ children, onClick, danger }: any) {
  return (
    <button onClick={onClick} className={`text-left rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${danger ? "border-destructive/30 text-destructive hover:bg-destructive/10" : "border-border hover:bg-accent"}`}>
      {children}
    </button>
  );
}
function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}
