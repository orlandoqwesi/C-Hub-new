import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef } from "react";
import { getFile, saveFile, type ImportedFile } from "@/lib/db";
import { useUI } from "@/lib/store";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Calendar as CalendarIcon, LayoutGrid, Table as TableIcon, Share2, Download, Camera, ChevronLeft, ChevronRight, ChevronDown } from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { useSwipeable } from "react-swipeable";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/headRecordView")({ component: RecordView });

function exportFile(f: ImportedFile, format: "json" | "csv" | "xlsx" | "original"): Blob {
  const fmt = format === "original" ? f.originalFormat : format;
  if (fmt === "json") return new Blob([JSON.stringify(f.data, null, 2)], { type: "application/json" });
  const rows = (f.data.students || []).map((s: any) => ({
    name: s.name, sex: s.sex, idNumber: s.idNumber, className: s.className ?? "",
    attendance: s.attendance ?? "", conduct: s.conduct ?? "",
    interests: s.interests ?? "", attitude: s.attitude ?? ""
  }));
  if (fmt === "csv") {
    const ws = XLSX.utils.json_to_sheet(rows);
    return new Blob([XLSX.utils.sheet_to_csv(ws)], { type: "text/csv" });
  }
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
  return new Blob([XLSX.write(wb, { type: "array", bookType: "xlsx" })], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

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

function normalizeStudentName(name: string): string {
  return name.toLowerCase().trim().replace(/\s+/g, ' ');
}

function getStudentKey(student: { name: string }): string {
  return normalizeStudentName(student.name);
}

function ConfigField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <input type="text" value={value} onChange={(e) => onChange(e.target.value)} disabled
        className="mt-1 w-full px-4 py-3 rounded-2xl bg-muted/50 font-bold text-sm border border-border/20 focus:outline-none focus:ring-2 focus:ring-primary cursor-not-allowed opacity-80" />
    </label>
  );
}

function ReportSheetTypeSelect({ value, customTypes, onChange }: { value: string; customTypes: string[]; onChange: (v: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);

  const defaultOptions = [
    "END_OF_FIRST_TERM_EXAMS",
    "END_OF_SECOND_TERM_EXAMS",
    "END_OF_THIRD_TERM_EXAMS",
    "END_OF_FIRST_SEMESTER_EXAMS",
    "END_OF_SECOND_SEMESTER_EXAMS",
    "MOCK_1",
    "MOCK_2"
  ];

  const allOptions = [...defaultOptions, ...customTypes];

  return (
    <>
      <label className="block">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Default Report Sheet Type</span>
        <button
          onClick={() => setIsOpen(true)}
          disabled
          className="mt-1 w-full px-4 py-3 rounded-2xl bg-primary/80 text-primary-foreground font-bold text-sm border border-border/20 hover:bg-primary/70 transition-colors flex items-center justify-between cursor-not-allowed opacity-80"
        >
          <span>{value || "Select report sheet type…"}</span>
          <ChevronDown className="h-4 w-4" />
        </button>
      </label>
    </>
  );
}

function ManualTermLabelSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);

  const defaultOptions = [
    "END OF TERM ONE",
    "END OF TERM TWO",
    "END OF TERM THREE",
    "END OF SEMESTER ONE",
    "END OF SEMESTER TWO",
    "MOCK_1",
    "MOCK_2",
    "MID-TERM TEST"
  ];

  return (
    <>
      <label className="block">
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Manual Term Label</span>
        <button
          onClick={() => setIsOpen(true)}
          disabled
          className="mt-1 w-full px-4 py-3 rounded-2xl bg-primary/80 text-primary-foreground font-bold text-sm border border-border/20 hover:bg-primary/70 transition-colors flex items-center justify-between cursor-not-allowed opacity-80"
        >
          <span>{value || "Select term label…"}</span>
          <ChevronDown className="h-4 w-4" />
        </button>
      </label>
    </>
  );
}

function DatePickerField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [open, setOpen] = useState(false);
  const selectedDate = value ? new Date(value) : undefined;

  return (
    <label className="block">
      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            disabled
            className={cn(
              "mt-1 w-full justify-start text-left font-normal px-4 py-3 rounded-2xl bg-muted/50 border border-border/20 hover:bg-accent cursor-not-allowed opacity-80",
              !value && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {value ? format(new Date(value), "PPP") : <span>Pick a date</span>}
          </Button>
        </PopoverTrigger>
      </Popover>
    </label>
  );
}

function LocalExportFab({ file }: { file: ImportedFile }) {
  const [open, setOpen] = useState(false);
  const doExport = async () => {
    try {
      const blob = exportFile(file, "original");
      const filename = file.name.replace(/\.[^.]+$/, "") + "_viewed." + file.originalFormat;
      const f = new File([blob], filename, { type: blob.type });
      const res = await shareOrDownload(f);
      toast.success(res === "shared" ? "Shared successfully" : "Downloaded successfully");
    } catch (e: any) { toast.error(e.message || "Export failed"); }
    finally { setOpen(false); }
  };
  return (
    <>
      <motion.button onClick={() => setOpen(true)} className="fixed bottom-6 right-5 z-[50] h-14 w-14 rounded-2xl bg-secondary text-secondary-foreground shadow-xl flex items-center justify-center active:scale-90 transition-transform">
        <Share2 className="h-6 w-6" />
      </motion.button>
      <AnimatePresence>
        {open && (
           <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-[55] bg-black/40 backdrop-blur-sm" />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="fixed inset-x-0 bottom-0 z-[58] bg-card p-6 pb-10 rounded-t-[2.5rem] shadow-2xl max-w-md mx-auto">
              <h3 className="font-bold text-xl mb-4">Export & Share</h3>
              <button onClick={doExport} className="w-full flex items-center gap-4 p-5 rounded-[2rem] border border-border bg-muted/20 hover:bg-accent group transition-all">
                <div className="h-14 w-14 rounded-[1.25rem] bg-primary/10 text-primary flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm"><Download className="h-7 w-7" /></div>
                <div className="text-left"><p className="font-bold text-lg leading-tight tracking-tight">Export File</p><p className="text-xs text-muted-foreground font-medium opacity-80 uppercase tracking-wider mt-0.5">Format: {file.originalFormat.toUpperCase()}</p></div>
              </button>
            </motion.div>
           </>
        )}
      </AnimatePresence>
    </>
  );
}

function RecordView() {
  const currentFileId = useUI((s) => s.currentFileId);
  const navigate = useNavigate();
  const fontScale = useUI((s) => s.fontScale);
  const [file, setFile] = useState<ImportedFile | null>(null);
  const [view, setView] = useState<"table" | "card">("table");
  const [q, setQ] = useState("");
  const [showConfig, setShowConfig] = useState(false);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!currentFileId) { navigate({ to: "/app/headRecordPage" }); return; }
    getFile(currentFileId).then((f) => {
      if (!f) navigate({ to: "/app/headRecordPage" });
      else setFile(f);
    });
  }, [currentFileId, navigate]);

  const behavioralLibrary = file?.data?.behavioralLibrary;
  const conducts = behavioralLibrary?.conducts ?? [];
  const interests = behavioralLibrary?.interests ?? [];
  const attitudes = behavioralLibrary?.attitudes ?? [];
  const sexOptions = useMemo(() => {
    if (!file) return ["Male", "Female"];
    const values = new Set<string>();
    (file.data.students ?? []).forEach((s: any) => { if (s.sex) values.add(s.sex); });
    return values.size > 0 ? [...values] : ["Male", "Female"];
  }, [file]);

  const students: any[] = useMemo(() => {
    if (!file) return [];
    const term = q.trim().toLowerCase();
    return (file.data.students ?? []).filter((s: any) => !term || s.name.toLowerCase().includes(term));
  }, [file, q]);

  const swipe = useSwipeable({
    onSwipedLeft: () => setIdx((i) => Math.min(students.length - 1, i + 1)),
    onSwipedRight: () => setIdx((i) => Math.max(0, i - 1)),
    trackMouse: true,
  });

  if (!file) return <div className="p-6 text-muted-foreground text-sm flex items-center justify-center min-h-[50vh]">Loading student records…</div>;
  const current = students[Math.min(idx, students.length - 1)];

  return (
    <div className="relative" style={{ fontSize: `calc(${fontScale} * 1rem)` }}>
      <div className="px-4 pt-2 pb-3 border-b border-border bg-card/50 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
             <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest truncate">{file.name}</p>
             <h2 className="text-sm font-bold truncate mt-0.5">View Records</h2>
          </div>
          <div className="flex rounded-lg border border-border p-1 bg-muted/50">
            <button onClick={() => setView("table")} className={`p-1.5 rounded-md transition-colors ${view === "table" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"}`}><TableIcon className="h-4 w-4" /></button>
            <button onClick={() => setView("card")} className={`p-1.5 rounded-md transition-colors ${view === "card" ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted"}`}><LayoutGrid className="h-4 w-4" /></button>
          </div>
        </div>
        <div className="mt-2 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => { setQ(e.target.value); setIdx(0); }} placeholder="Search student name…"
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-muted/50 text-sm focus:outline-none focus:ring-2 focus:ring-primary border border-border/40" />
        </div>
        <button onClick={() => setShowConfig(true)} className="mt-2 w-full flex items-center justify-center gap-2 rounded-xl border border-border/60 bg-muted/30 px-3 py-2 text-[11px] font-bold uppercase tracking-wider hover:bg-accent transition-colors">
          <CalendarIcon className="h-3.5 w-3.5" /> Academic config
        </button>
      </div>

      <AnimatePresence mode="wait">
        {view === "table" ? (
          <motion.div key="table" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="overflow-auto scrollbar-gold" style={{ maxHeight: "calc(100vh - 200px)" }}>
            <table className="w-full border-separate" style={{ borderSpacing: 0, tableLayout: "fixed" }}>
              <thead className="sticky top-0 z-10">
                <tr>
                  <th className="sticky left-0 z-20 bg-muted/95 backdrop-blur-sm border-b border-border text-left text-[9px] uppercase tracking-wider font-extrabold px-2 py-2 w-32 shadow-[1px_0_0_0_rgba(0,0,0,0.1)]">Student</th>
                  <th className="bg-muted/95 backdrop-blur-sm border-b border-border text-left text-[9px] uppercase tracking-wider font-extrabold px-2 py-2 w-24">ID No.</th>
                  <th className="bg-muted/95 backdrop-blur-sm border-b border-border text-left text-[9px] uppercase tracking-wider font-extrabold px-2 py-2 w-16">Sex</th>
                  <th className="bg-muted/95 backdrop-blur-sm border-b border-border text-left text-[9px] uppercase tracking-wider font-extrabold px-2 py-2 w-20">Class</th>
                  <th className="bg-muted/95 backdrop-blur-sm border-b border-border text-left text-[9px] uppercase tracking-wider font-extrabold px-2 py-2 w-20">Attend.</th>
                  <th className="bg-muted/95 backdrop-blur-sm border-b border-border text-left text-[9px] uppercase tracking-wider font-extrabold px-2 py-2 w-36">Conduct</th>
                  <th className="bg-muted/95 backdrop-blur-sm border-b border-border text-left text-[9px] uppercase tracking-wider font-extrabold px-2 py-2 w-36">Interests</th>
                  <th className="bg-muted/95 backdrop-blur-sm border-b border-border text-left text-[9px] uppercase tracking-wider font-extrabold px-2 py-2 w-36">Attitude</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const nameParts = (s.name || "").trim().split(/\s+/);
                  const firstName = nameParts[0] || "";
                  const lastName = nameParts.slice(1).join(" ") || "";
                  return (
                    <tr key={getStudentKey(s)} className="hover:bg-muted/30 transition-colors">
                      <td className="sticky left-0 z-10 bg-card border-b border-border px-2 py-1.5 font-medium w-32 shadow-[1px_0_0_0_rgba(0,0,0,0.1)]">
                        <div className="flex items-center gap-1.5">
                          {s.photoUrl || s.photo ? (
                            <img src={s.photoUrl || s.photo} className="h-6 w-6 rounded-full object-cover" />
                          ) : (
                            <div className="h-6 w-6 rounded-full bg-secondary flex items-center justify-center font-bold text-[10px] shrink-0">
                              {s.name?.split(" ").map((p:any)=>p[0]).slice(0,2).join("")}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-[11px] leading-tight">
                              <span className="block truncate">{firstName}</span>
                              {lastName && <span className="block truncate text-[9px] text-muted-foreground">{lastName}</span>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="border-b border-border px-1.5 py-1.5 w-24">
                        <input value={s.idNumber ?? ""} disabled
                          className="w-full px-1.5 py-1 rounded-lg bg-muted text-[10px] focus:outline-none focus:ring-1 focus:ring-primary focus:bg-card border-0 cursor-not-allowed opacity-80" />
                      </td>
                      <td className="border-b border-border px-1.5 py-1.5 w-16">
                        <select value={s.sex ?? ""} disabled
                          className="w-full min-h-[2rem] px-1.5 py-1 rounded-lg bg-muted text-[10px] focus:outline-none focus:ring-1 focus:ring-primary focus:bg-card border-0 appearance-none cursor-not-allowed font-medium opacity-80">
                          <option value="">Select…</option>
                          {sexOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                      </td>
                      <td className="border-b border-border px-1.5 py-1.5 w-20">
                        <input value={s.className ?? ""} disabled
                          className="w-full px-1.5 py-1 rounded-lg bg-muted text-[10px] focus:outline-none focus:ring-1 focus:ring-primary focus:bg-card border-0 cursor-not-allowed opacity-80" />
                      </td>
                      <td className="border-b border-border px-1.5 py-1.5 w-20">
                        <input type="number" min={0} value={s.attendance ?? ""} disabled
                          className="w-full px-1.5 py-1 rounded-lg bg-muted text-[10px] focus:outline-none focus:ring-1 focus:ring-primary focus:bg-card border-0 cursor-not-allowed opacity-80" />
                      </td>
                      <td className="border-b border-border px-1.5 py-1.5 w-36">
                        <button
                          disabled
                          className={`w-full min-h-[2rem] px-2 py-1.5 rounded-lg text-left focus:outline-none focus:ring-1 focus:ring-primary border-0 cursor-not-allowed whitespace-pre-wrap break-words text-[10px] leading-relaxed ${s.conduct ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"} font-medium opacity-80`}
                        >
                          {s.conduct || "Select…"}
                        </button>
                      </td>
                      <td className="border-b border-border px-1.5 py-1.5 w-36">
                        <button
                          disabled
                          className={`w-full min-h-[2rem] px-2 py-1.5 rounded-lg text-left focus:outline-none focus:ring-1 focus:ring-primary border-0 cursor-not-allowed whitespace-pre-wrap break-words text-[10px] leading-relaxed ${s.interests ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"} font-medium opacity-80`}
                        >
                          {s.interests || "Select…"}
                        </button>
                      </td>
                      <td className="border-b border-border px-1.5 py-1.5 w-36">
                        <button
                          disabled
                          className={`w-full min-h-[2rem] px-2 py-1.5 rounded-lg text-left focus:outline-none focus:ring-1 focus:ring-primary border-0 cursor-not-allowed whitespace-pre-wrap break-words text-[10px] leading-relaxed ${s.attitude ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"} font-medium opacity-80`}
                        >
                          {s.attitude || "Select…"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </motion.div>
        ) : (
          <motion.div key="card" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="p-4">
             <div className="flex items-center justify-between mb-4">
              <button onClick={() => setIdx((i) => Math.max(0, i - 1))} className="h-10 w-10 rounded-full bg-muted flex items-center justify-center border border-border disabled:opacity-30" disabled={idx === 0}><ChevronLeft className="h-5 w-5" /></button>
              <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">{Math.min(idx + 1, students.length)} / {students.length}</p>
              <button onClick={() => setIdx((i) => Math.min(students.length - 1, i + 1))} className="h-10 w-10 rounded-full bg-muted flex items-center justify-center border border-border disabled:opacity-30" disabled={idx >= students.length - 1}><ChevronRight className="h-5 w-5" /></button>
            </div>
            {current && (
              <motion.div key={getStudentKey(current)} {...swipe} className="rounded-3xl border border-border bg-card p-6 shadow-xl max-w-sm mx-auto">
                <div className="flex flex-col items-center text-center mb-6">
                  <div className="relative">
                    {current.photoUrl || current.photo ? <img src={current.photoUrl || current.photo} className="h-24 w-24 rounded-full object-cover ring-4 ring-primary/20 shadow-md" /> : <div className="h-24 w-24 rounded-full bg-secondary text-secondary-foreground flex items-center justify-center font-bold text-3xl shadow-inner border-4 border-card">{current.name?.split(" ").map((p:any)=>p[0]).slice(0,2).join("")}</div>}
                  </div>
                  <p className="mt-4 font-bold text-xl">{current.name}</p>
                </div>
                <div className="space-y-4">
                   <div className="flex flex-col gap-1">
                     <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">ID Number</span>
                     <input value={current.idNumber ?? ""} disabled className="w-full px-3 py-2 rounded-xl bg-muted/50 font-bold text-sm focus:ring-2 focus:ring-primary outline-none cursor-not-allowed opacity-80" />
                   </div>
                   <div className="grid grid-cols-2 gap-3">
                     <div className="flex flex-col gap-1">
                       <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Sex</span>
                       <select value={current.sex ?? ""} disabled
                         className="w-full min-h-[2rem] px-1.5 py-1 rounded-lg bg-muted text-[10px] focus:outline-none focus:ring-1 focus:ring-primary focus:bg-card border-0 appearance-none cursor-not-allowed font-medium opacity-80">
                         <option value="">Select…</option>
                         {sexOptions.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                       </select>
                     </div>
                     <div className="flex flex-col gap-1">
                       <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Attendance</span>
                       <input type="number" value={current.attendance ?? ""} disabled className="w-full px-3 py-2 rounded-xl bg-muted/50 font-bold text-sm focus:ring-2 focus:ring-primary outline-none cursor-not-allowed opacity-80" />
                     </div>
                   </div>
                   <div className="flex flex-col gap-1">
                     <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Conduct</span>
                     <button
                       disabled
                       className={`w-full min-h-[2rem] px-2 py-1.5 rounded-lg text-left focus:outline-none focus:ring-1 focus:ring-primary border-0 cursor-not-allowed whitespace-pre-wrap break-words text-[10px] leading-relaxed ${current.conduct ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"} font-medium opacity-80`}
                     >
                       {current.conduct || "Select…"}
                     </button>
                   </div>
                   <div className="flex flex-col gap-1">
                     <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Interest</span>
                     <button
                       disabled
                       className={`w-full min-h-[2rem] px-2 py-1.5 rounded-lg text-left focus:outline-none focus:ring-1 focus:ring-primary border-0 cursor-not-allowed whitespace-pre-wrap break-words text-[10px] leading-relaxed ${current.interests ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"} font-medium opacity-80`}
                     >
                       {current.interests || "Select…"}
                     </button>
                   </div>
                   <div className="flex flex-col gap-1">
                     <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Attitude</span>
                     <button
                       disabled
                       className={`w-full min-h-[2rem] px-2 py-1.5 rounded-lg text-left focus:outline-none focus:ring-1 focus:ring-primary border-0 cursor-not-allowed whitespace-pre-wrap break-words text-[10px] leading-relaxed ${current.attitude ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"} font-medium opacity-80`}
                     >
                       {current.attitude || "Select…"}
                     </button>
                   </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showConfig && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowConfig(false)} className="fixed inset-0 z-[60] bg-black/40 backdrop-blur-sm" />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="fixed inset-x-0 bottom-0 z-[70] bg-card p-6 pb-10 rounded-t-[2.5rem] shadow-2xl max-w-md mx-auto">
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-muted" />
              <h3 className="font-bold text-xl mb-4">Academic Configuration</h3>
              <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2">
                <ConfigField label="Academic Year" value={file.data.academicConfig?.academicYear ?? ""} onChange={() => {}} />
                <ConfigField label="Class Name" value={file.data.academicConfig?.className ?? ""} onChange={() => {}} />
                <ManualTermLabelSelect 
                  value={file.data.academicConfig?.manualTermLabel ?? ""} 
                  onChange={() => {}} 
                />
                <ReportSheetTypeSelect 
                  value={file.data.academicConfig?.defaultReportSheetType ?? ""} 
                  customTypes={file.data.customReportSheetTypes ?? []}
                  onChange={() => {}} 
                />
                <ConfigField label="Holiday Days" value={file.data.academicConfig?.holidayDays ?? ""} onChange={() => {}} />
                <DatePickerField label="Term Start Date" value={file.data.academicConfig?.startDate ?? ""} onChange={() => {}} />
                <DatePickerField label="Term End Date" value={file.data.academicConfig?.endDate ?? ""} onChange={() => {}} />
                <DatePickerField label="Next Term Begins" value={file.data.academicConfig?.nextTermStartDate ?? ""} onChange={() => {}} />
              </div>
              <button onClick={() => setShowConfig(false)} className="mt-6 w-full rounded-2xl bg-primary text-primary-foreground py-3.5 font-bold shadow-lg transition-transform active:scale-95">Done</button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <LocalExportFab file={file} />
    </div>
  );
}
