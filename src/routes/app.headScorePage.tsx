import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { deleteFile, listFiles, saveFile, persistStorage, type ImportedFile } from "@/lib/db";
import { FileList } from "@/components/file-list";
import { FabImport } from "@/components/fab-import";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export const Route = createFileRoute("/app/headScorePage")({ component: HeadScoresList });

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
  const scores: { [studentId: string]: any } = {};
  students.forEach((student, i) => {
    scores[student.id] = {};
    finalColumns.forEach(col => { scores[student.id][col] = (rows[i] as any)?.[col] ?? null; });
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

function HeadScoresList() {
  const [files, setFiles] = useState<ImportedFile[]>([]);
  const refresh = () => listFiles("scores").then(setFiles).catch(() => {});
  useEffect(() => { refresh(); }, []);

  const handleFile = async (f: File) => {
    try {
      const ext = f.name.split(".").pop()?.toLowerCase();
      let data: any;
      if (ext === "json") {
        data = JSON.parse(await f.text());
      } else if (ext === "csv") {
        data = parseCsv(await f.text());
      } else if (ext === "xlsx" || ext === "xls") {
        const ab = await f.arrayBuffer();
        const wb = XLSX.read(ab, { type: "array" });
        const firstSheet = wb.Sheets[wb.SheetNames[0]];
        const csvText = XLSX.utils.sheet_to_csv(firstSheet);
        data = parseCsv(csvText);
      } else {
        throw new Error("Unsupported format");
      }

      const parsed: ImportedFile = {
        id: uid(),
        name: f.name,
        type: "scores",
        originalFormat: ext === "xlsx" || ext === "xls" ? "xlsx" : (ext as any),
        importedAt: Date.now(),
        className: data.className,
        term: data.termTitle,
        data,
      };

      await saveFile(parsed);
      await persistStorage();
      toast.success("Imported " + parsed.name);
      refresh();
    } catch (e: any) {
      toast.error("Couldn't import: " + (e.message || "invalid file"));
    }
  };

  const handleDelete = async (id: string) => {
    await deleteFile(id);
    refresh();
    toast("File deleted");
  };

  return (
    <div className="relative">
      <div className="px-4 py-3 bg-card/30 backdrop-blur-md sticky top-0 z-10 border-b border-border/40">
        <h1 className="font-display text-xl font-bold">Score Files</h1>
        <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground opacity-60">Tap a file to open. Tap + to import.</p>
      </div>
      <FileList files={files} basePath="/app/headScoreView" onDelete={handleDelete} emptyHint="No score files yet. Tap + to import .json, .csv or .xlsx." />
      <FabImport accept=".json,.csv,.xlsx,.xls" onFile={handleFile} label="Import score file" />
    </div>
  );
}
