import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { getFile, saveFile, type ImportedFile } from "@/lib/db";
import { useUI } from "@/lib/store";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Share2, Download, Send, Wand2, UploadCloud } from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "sonner";

export const Route = createFileRoute("/app/teacherScoreEdit")({
  component: ScoreEdit,
});

// ==== Functions matching score_entry_tool.html exactly! ====
function normalizeStudentName(name: string): string {
  return name.toLowerCase().trim().replace(/\s+/g, ' ');
}

function getStudentKey(student: { name: string }): string {
  return normalizeStudentName(student.name);
}

function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

function parseCsv(text: string): any {
  const lines = text.split(/\r?\n/);
  const metadata: { [key: string]: string } = {};
  let dataStartIndex = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) { dataStartIndex = i + 1; continue; }
    const colonIndex = line.indexOf(":");
    if (colonIndex > 0) {
      metadata[line.substring(0, colonIndex).trim()] = line.substring(colonIndex + 1).trim();
    } else { dataStartIndex = i; break; }
  }
  const csvDataLines = lines.slice(dataStartIndex).join("\n");
  const wb = XLSX.read(csvDataLines, { type: "string" });
  const sheet = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json(sheet);
  const allRows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });
  const headerRow = allRows[0] || [];
  const columnNames = headerRow.filter((k: any) => typeof k === "string" && !["student name", "studentid", "name", "id", "no"].includes(k.toLowerCase())) as string[];
  
  const students = rows.map((r: any, i) => ({
    id: r.StudentID || r.studentId || r.id || r.ID || `student-${i}`,
    name: r["Student Name"] || r.name || r.Name || r.Student || "Student " + (i + 1),
  }));

  const finalColumns = columnNames.length === 0 ? ["Classwork", "Homework", "Midterm", "Exams"] : columnNames;
  const scores: { [studentKey: string]: any } = {}; // <-- keyed by normalized student name
  students.forEach((student, i) => {
    const studentKey = getStudentKey(student);
    scores[studentKey] = {};
    finalColumns.forEach(col => { scores[studentKey][col] = (rows[i] as any)?.[col] ?? null; });
  });
  
  return {
    className: metadata["Class"] || "",
    scoreSheetType: metadata["Type"] || "regular",
    academicYear: metadata["Year"] || "",
    termTitle: metadata["Term"] || "",
    students,
    subjects: [{
      subjectId: (metadata["Subject"] || "scores").toLowerCase().replace(/\s+/g, "-"),
      subjectName: metadata["Subject"] || "Scores",
      scores,
    }]
  };
}

function exportFile(f: ImportedFile, format: "json" | "csv" | "xlsx" | "original"): Blob {
  const fmt = format === "original" ? f.originalFormat : format;
  if (fmt === "json") {
    // Make sure we export in the EXACT format score_entry_tool.html uses!
    const dataToExport = structuredClone(f.data);
    return new Blob([JSON.stringify(dataToExport, null, 2)], { type: "application/json" });
  }

  const rows = (f.data.students || []).map((student: any) => {
    const row: any = { "Student Name": student.name };
    const subjs = (f.data.subjects && Array.isArray(f.data.subjects) && f.data.subjects.length > 0) 
      ? f.data.subjects 
      : [{ subjectName: f.data.subjectName || "Scores", scores: f.data.scores || {} }];
      
    subjs.forEach((subj: any) => {
      const studentKey = getStudentKey(student);
      const studentScore = subj.scores?.[studentKey];
      if (typeof studentScore === "object" && studentScore !== null) {
        Object.keys(studentScore).forEach(k => { row[k] = studentScore[k]; });
      } else { 
        row[subj.subjectName] = studentScore ?? ""; 
      }
    });
    return row;
  });

  if (fmt === "csv") {
    let csvContent = `Class: ${f.data.className || ""}\nYear: ${f.data.academicYear || ""}\nTerm: ${f.data.termTitle || ""}\nType: ${f.data.scoreSheetType || "basic1"}\n\n`;
    const ws = XLSX.utils.json_to_sheet(rows);
    csvContent += XLSX.utils.sheet_to_csv(ws);
    return new Blob([csvContent], { type: "text/csv" });
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
  const ab = XLSX.write(wb, { type: "array", bookType: "xlsx" });
  return new Blob([ab], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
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

const fieldMap: any = {
  basic: [
    { id: "classwork", label: "Classwork", max: 30 },
    { id: "homework", label: "Homework", max: 30 },
    { id: "midtermTest", label: "Midterm", max: 40 },
    { id: "examScore", label: "Exams", max: 100 }
  ],
  regular: [
    { id: "sbaTest1", label: "SBA Test 1", max: 30 },
    { id: "groupWork", label: "Group Work", max: 20 },
    { id: "sbaTest2", label: "SBA Test 2", max: 30 },
    { id: "projectWork", label: "Project Work", max: 20 },
    { id: "examScore", label: "Exams", max: 100 }
  ],
  mock: [
    { id: "mockExamScore", label: "Mock Exam", max: 100 }
  ]
};

function ScoreEdit() {
  const currentFileId = useUI((s) => s.currentFileId);
  const navigate = useNavigate();
  const fontScale = useUI((s) => s.fontScale);
  const [file, setFile] = useState<ImportedFile | null>(null);
  const [subjectIdx, setSubjectIdx] = useState(0);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!currentFileId) {
      navigate({ to: "/app/teacherScorePage" });
      return;
    }
    getFile(currentFileId).then((f) => {
      if (!f) navigate({ to: "/app/teacherScorePage" });
      else setFile(f);
    });
  }, [currentFileId, navigate]);

  useEffect(() => {
    const el = document.getElementById(`subject-${subjectIdx}`);
    if (el) el.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [subjectIdx]);

  const subjects = useMemo(() => {
    if (!file?.data) return [];
    if (file.data.subjects && Array.isArray(file.data.subjects) && file.data.subjects.length > 0) {
      return file.data.subjects;
    }
    return [{
      subjectName: file.data.subjectName || "Scores",
      scores: file.data.scores || {}
    }];
  }, [file]);

  const subject = subjects[subjectIdx];
  const students = useMemo(() => {
    if (!file) return [];
    const term = q.trim().toLowerCase();
    if (!term) return file.data.students || [];

    const pool = (file.data.students || []).map((s: any) => ({
      ...s,
      lowerName: s.name.toLowerCase()
    }));

    const tokens = term.split(/\s+/);
    const filtered = pool.filter(s =>tokens.every(token => s.lowerName.includes(token)));

    return filtered.sort((a, b) => {
      const aStarts = a.lowerName.startsWith(term);
      const bStarts = b.lowerName.startsWith(term);
      if (aStarts && !bStarts) return -1;
      if (!aStarts && bStarts) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [file, q]);

  const scoreType = String(file?.data?.scoreSheetType || "basic1");
  const fields = useMemo(() => {
    if (!file?.data) return fieldMap.basic;
    if (file.data.definitions && Array.isArray(file.data.definitions)) return file.data.definitions;

    const legacyType = scoreType.startsWith("basic") ? "basic" : scoreType.startsWith("regular") ? "regular" : scoreType;
    return fieldMap[legacyType] || fieldMap.basic;
  }, [file, scoreType]);

  const updateScore = async (student: any, fieldId: string, value: string) => {
    if (!file || !subject) return;
    const studentKey = getStudentKey(student);
    const next = structuredClone(file);
    
    // Ensure we handle both nested subjects and root scores
    let subj = next.data.subjects ? next.data.subjects[subjectIdx] : next.data;
    if (!subj.scores) subj.scores = {};
    if (!subj.scores[studentKey]) subj.scores[studentKey] = {};
    
    let val: any = value === "" ? null : parseFloat(value);
    const max = fields.find((f:any) => f.id === fieldId)?.max || 100;
    
    if (val !== null) {
      if (val > max) { val = max; toast.error(`Max: ${max}`); }
      if (val < 0) val = 0;
      val = Math.round(val * 10) / 10;
    }
    
    if (typeof subj.scores[studentKey] === "object") {
      subj.scores[studentKey][fieldId] = val;
    } else {
      subj.scores[studentKey] = val;
    }
    
    setFile(next);
    await saveFile(next);
  };

  const autoDistribute = async (student: any) => {
    const valStr = prompt("Total CA score (0-100):", "");
    if (valStr === null || valStr.trim() === "") return;
    const total = parseFloat(valStr);
    if (isNaN(total) || total < 0 || total > 100) { toast.error("Invalid number"); return; }

    const studentKey = getStudentKey(student);
    const next = structuredClone(file!);
    let subj = next.data.subjects ? next.data.subjects[subjectIdx] : next.data;
    if (!subj.scores) subj.scores = {};
    if (!subj.scores[studentKey]) subj.scores[studentKey] = {};
    
    const type = String(file?.data?.scoreSheetType || "basic1");
    if (type.startsWith("basic")) {
      const sba3 = type === "basic3";
      const cwHwPct = sba3 ? 0.2 : 0.3;
      const cw = Math.round(total * cwHwPct);
      const hw = Math.round(total * cwHwPct);
      subj.scores[studentKey].classwork = cw;
      subj.scores[studentKey].homework = hw;
      subj.scores[studentKey].midtermTest = Math.round((total - cw - hw) * 10) / 10;
    } else if (type.startsWith("regular")) {
      const s1 = Math.round(total * 0.3);
      const g = Math.round(total * 0.2);
      const s2 = Math.round(total * 0.3);
      subj.scores[studentKey].sbaTest1 = s1;
      subj.scores[studentKey].groupWork = g;
      subj.scores[studentKey].sbaTest2 = s2;
      subj.scores[studentKey].projectWork = Math.round((total - s1 - g - s2) * 10) / 10;
    }
    
    setFile(next);
    await saveFile(next);
    toast.success("Distributed!");
  };

  if (!file) return <div className="min-h-screen bg-background flex items-center justify-center p-10"><motion.div initial={{opacity:0}} animate={{opacity:1}} className="text-primary font-bold tracking-widest uppercase flex flex-col items-center gap-4"><UploadCloud className="h-10 w-10 animate-pulse" /> Loading Sheet...</motion.div></div>;

  return (
    <div className="min-h-screen bg-background text-foreground pb-20 select-none transition-colors duration-300 overflow-x-hidden w-full relative" style={{ fontSize: `calc(${fontScale} * 1rem)` }}>
      <header className="sticky top-0 z-20 bg-background/85 backdrop-blur-xl border-b border-border px-4 py-3 flex flex-col gap-3 shadow-sm w-full">
        {/* Telegram-style Subject Bar with Border and Margins */}
        <div className="mx-2 px-1 py-1 bg-muted/30 border border-border/40 rounded-2xl overflow-hidden shadow-inner transition-colors">
          <div className="overflow-x-auto no-scrollbar scroll-smooth flex items-center gap-1">
            <div className="flex gap-1 min-w-max relative py-1 px-2">
              {subjects.map((s: any, i: number) => {
                const active = i === subjectIdx;
                return (
                  <button
                    key={i}
                    id={`subject-${i}`}
                    onClick={() => setSubjectIdx(i)}
                    className={`relative px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 whitespace-nowrap
                      ${active ? "text-primary-foreground" : "text-muted-foreground hover:text-foreground"}
                    `}
                  >
                    {s.subjectName}
                    {active && (
                      <motion.div
                        layoutId="activeTab"
                        className="absolute inset-0 bg-primary border border-primary/20 rounded-xl shadow-[0_5px_15px_-5px_var(--primary)] z-[-1]"
                        transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                      />
                    )}
                    {active && (
                      <motion.div
                        layoutId="liquidUnderline"
                        className="absolute bottom-0 left-1/3 right-1/3 h-0.5 bg-primary-foreground rounded-full opacity-60 shadow-[0_0_8px_white]"
                        transition={{ type: "spring", bounce: 0.3, duration: 0.8 }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex gap-2 items-center px-1">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground opacity-50" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search student..."
              className="w-full bg-muted/40 border border-border/50 rounded-xl pl-9 pr-3 py-2 text-[11px] font-bold focus:outline-none focus:ring-1 focus:ring-primary transition-all placeholder:text-muted-foreground/40" />
          </div>
          <div className="flex gap-1.5 items-center">
            <button 
              onClick={async () => {
                if (!file) return;
                const blob = exportFile(file, "json");
                const filename = file.name.replace(/\.[^.]+$/, "") + "_saved.json";
                const f = new File([blob], filename, { type: "application/json" });
                const res = await shareOrDownload(f);
                toast.success(res === "shared" ? "Scores shared" : "Scores saved to JSON");
              }}
              className="flex items-center justify-center gap-2 bg-emerald-500/10 text-emerald-500 px-4 py-2 rounded-xl text-[10px] font-black uppercase shadow-sm active:scale-95 transition-all whitespace-nowrap border border-emerald-500/20"
            >
              <Send className="h-4 w-4" /> Save
            </button>
            <button onClick={() => navigate({ to: "/app/teacherScorePage" })} className="flex items-center justify-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-xl text-[10px] font-black uppercase shadow-sm active:scale-95 transition-all whitespace-nowrap border border-border/20">
              <Download className="h-4 w-4" /> Import
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-4 sm:p-6 transition-all overflow-x-hidden">
        <div className="bg-card border border-border rounded-[2.5rem] p-6 sm:p-8 mb-10 flex flex-wrap gap-4 sm:gap-10 justify-between items-center shadow-lg transition-colors">
          <div className="flex flex-col gap-1.5 min-w-[120px]">
            <span className="text-[10px] uppercase font-black tracking-[0.2em] text-muted-foreground">Class</span>
            <span className="text-xl font-black tracking-tighter text-foreground">{file.data.className||"-"}</span>
          </div>
          <div className="flex flex-col gap-1.5 min-w-[120px]">
            <span className="text-[10px] uppercase font-black tracking-[0.2em] text-muted-foreground">Subject</span>
            <span className="text-2xl font-black text-primary uppercase tracking-tighter">{subject?.subjectName}</span>
          </div>
          <div className="flex flex-col gap-1.5 min-w-[120px]">
            <span className="text-[10px] uppercase font-black tracking-[0.2em] text-muted-foreground">Sheet Type</span>
            <span className="text-xl font-black capitalize text-teal uppercase tracking-tighter">{scoreType} Mode</span>
          </div>
          <div className="flex flex-col gap-1.5 min-w-[100px]">
            <span className="text-[10px] uppercase font-black tracking-[0.2em] text-muted-foreground">Students</span>
            <span className="text-3xl font-black text-foreground">{students.length}</span>
          </div>
        </div>

        {students.length === 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center py-20 text-center px-10">
            <div className="h-20 w-20 bg-muted/40 rounded-full flex items-center justify-center mb-6 border border-border/40"><Search className="h-10 w-10 text-muted-foreground opacity-30" /></div>
            <h3 className="font-black text-xl mb-2">No Students Found</h3>
            <p className="text-sm text-muted-foreground max-w-xs">We couldn't find any student matching "<b>{q}</b>". Try a different name or spelling.</p>
          </motion.div>
        )}

        {/* Mobile View */}
        <div className="md:hidden space-y-6">
          <AnimatePresence>
            {students.map((student, idx) => (
              <motion.div key={student.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="bg-card border border-border rounded-[2.5rem] p-7 shadow-md relative overflow-hidden transition-colors">
                <div className="absolute top-0 right-0 p-5 opacity-[0.05] pointer-events-none font-black text-7xl select-none text-foreground">#{idx + 1}</div>
                <div className="flex items-center justify-between mb-6 pb-4 border-b border-border/30">
                  <div className="min-w-0">
                    <p className="font-black text-2xl text-foreground tracking-tighter truncate">{student.name}</p>
                  </div>
                  {scoreType !== "mock" && (
                    <button onClick={() => autoDistribute(student)} className="h-12 w-12 flex items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 active:scale-90 transition-all shadow-sm">
                      <Wand2 className="h-6 w-6" />
                    </button>
                  )}
                </div>
                <div className="overflow-x-auto no-scrollbar pb-2 touch-pan-x">
                  <div className="flex gap-6 min-w-max pr-4">
                    {fields.map((f:any) => {
                      const studentKey = getStudentKey(student);
                      return (
                        <div key={f.id} className="flex flex-col gap-2.5 w-28">
                          <label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] opacity-80 truncate">{f.label} <span className="text-primary">/ {f.max}</span></label>
                          <input type="number" step="0.1" inputMode="decimal" value={subject?.scores?.[studentKey]?.[f.id] ?? ""} 
                            onChange={(e) => updateScore(student, f.id, e.target.value)}
                            className="w-full bg-background border border-border rounded-[1.25rem] p-4 text-center font-black text-xl text-primary focus:ring-1 focus:ring-primary outline-none transition-all shadow-inner" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Desktop View */}
        <div className="hidden md:block overflow-x-auto rounded-[3rem] border border-border bg-card shadow-2xl transition-colors">
          <table className="w-full text-center border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-muted/50 backdrop-blur-md">
                <th className="sticky left-0 z-10 bg-muted/90 backdrop-blur-md text-left px-12 py-7 text-[11px] uppercase font-black tracking-[0.2em] text-muted-foreground border-r border-border/30">Student Name</th>
                {scoreType !== "mock" && <th className="w-28 border-r border-border/30 text-muted-foreground uppercase font-black text-[11px]">Help</th>}
                {fields.map((f:any) => (
                  <th key={f.id} className="px-6 py-7 font-black text-[11px] uppercase tracking-[0.2em] border-r border-border/30 last:border-r-0 text-muted-foreground">
                    {f.label} <br/><span className="text-primary text-[10px] font-black opacity-80 mt-1 block">/ {f.max}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {students.map((student) => (
                <tr key={student.id} className="hover:bg-primary/5 transition-all group">
                  <td className="sticky left-0 z-10 bg-card group-hover:bg-muted text-left px-12 py-6 border-r border-border/20 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]">
                    <p className="font-black text-foreground group-hover:text-primary transition-colors tracking-tight text-lg">{student.name}</p>
                  </td>
                  {scoreType !== "mock" && (
                    <td className="py-6 border-r border-border/20">
                      <button onClick={() => autoDistribute(student)} className="h-10 w-10 flex items-center justify-center mx-auto rounded-2xl bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-primary-foreground transition-all active:scale-90 shadow-sm leading-none">
                        <Wand2 className="h-5 w-5" />
                      </button>
                    </td>
                  )}
                  {fields.map((f:any) => {
                    const studentKey = getStudentKey(student);
                    return (
                      <td key={f.id} className="py-6 px-4 border-r border-border/20 last:border-r-0">
                         <input type="number" step="0.1" value={subject?.scores?.[studentKey]?.[f.id] ?? ""} 
                          onChange={(e) => updateScore(student, f.id, e.target.value)}
                          className="w-28 bg-background border border-border/60 rounded-2xl p-3.5 text-center font-black text-xl text-primary focus:ring-1 focus:ring-primary outline-none transition-all shadow-inner group-hover:border-primary/40" />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {file && <LocalExportFab file={file} />}
    </div>
  );
}

function LocalExportFab({ file }: { file: ImportedFile }) {
  const [open, setOpen] = useState(false);
  const doExport = async (kind: "original" | "head") => {
    try {
      const format = kind === "head" ? "csv" : "original";
      const suffix = kind === "head" ? "_forHOS" : "_edited";
      const ext = kind === "head" ? "csv" : file.originalFormat;
      const blob = exportFile(file, format);
      const filename = file.name.replace(/\.[^.]+$/, "") + suffix + "." + ext;
      const f = new File([blob], filename, { type: blob.type });
      const res = await shareOrDownload(f);
      toast.success(res === "shared" ? "Shared successfully" : "Downloaded successfully");
    } catch (e: any) {
      toast.error(e.message || "Export failed");
    } finally {
      setOpen(false);
    }
  };

  return (
    <>
      <motion.button onClick={() => setOpen(true)} className="fab-export fixed bottom-8 right-8 z-[60] h-16 w-16 rounded-[2rem] bg-primary text-primary-foreground shadow-[0_15px_40px_-10px_var(--primary)] flex items-center justify-center active:scale-95 transition-all group overflow-hidden border border-primary/20">
        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
        <Share2 className="h-7 w-7" />
      </motion.button>
      <AnimatePresence>
        {open && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} className="fixed inset-0 z-[70] bg-background/95 backdrop-blur-2xl" />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="fixed inset-x-0 bottom-0 z-[80] bg-card p-10 pb-16 rounded-t-[4rem] shadow-2xl max-w-md mx-auto border-t border-border transition-colors">
              <div className="mx-auto mb-10 h-2 w-20 rounded-full bg-muted" />
              <h3 className="font-black text-4xl mb-10 text-center tracking-tighter">EXPORT CENTRE</h3>
              <div className="flex flex-col gap-6">
                <button onClick={() => doExport("original")} className="flex items-center gap-7 p-7 rounded-[3rem] border border-border bg-muted/40 hover:bg-primary hover:text-primary-foreground transition-all text-left group">
                  <div className="h-16 w-16 rounded-[1.5rem] bg-primary/20 text-primary flex items-center justify-center group-hover:bg-primary-foreground group-hover:text-primary transition-all shadow-inner"><Download className="h-8 w-8" /></div>
                  <div><p className="font-black text-2xl leading-tight transition-colors">Download Sheet</p><p className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em] mt-2 group-hover:text-primary-foreground/70">Original {file.originalFormat.toUpperCase()}</p></div>
                </button>
                <button onClick={() => doExport("head")} className="flex items-center gap-7 p-7 rounded-[3rem] border border-border bg-muted/40 hover:bg-secondary hover:text-secondary-foreground transition-all text-left group">
                  <div className="h-16 w-16 rounded-[1.5rem] bg-secondary/20 text-secondary flex items-center justify-center group-hover:bg-secondary-foreground group-hover:text-secondary transition-all shadow-inner"><Send className="h-8 w-8" /></div>
                  <div><p className="font-black text-2xl leading-tight transition-colors">Submit to Head</p><p className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em] mt-2 group-hover:text-secondary-foreground/70">Internal CSV Processing</p></div>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
