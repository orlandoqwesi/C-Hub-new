import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { deleteFile, listFiles, saveFile, persistStorage, type ImportedFile } from "@/lib/db";
import { FileList } from "@/components/file-list";
import { FabImport } from "@/components/fab-import";
import { toast } from "sonner";
import * as XLSX from "xlsx";

export const Route = createFileRoute("/app/teacherRecordPage")({ component: RecordsList });

function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

function parseCsv(text: string): any {
   // Yield to prevent blocking on large CSV processing
   return new Promise<any>((resolve) => {
     setTimeout(() => {
       try {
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
         
         resolve({
           version: "2.0",
           classInfo: { id: "class-1", name: metadata["Class"] || "" },
           students: rows.map((r: any, i) => ({
             id: r.idNumber || r.studentId || r.StudentID || `student-${i}`,
             name: r["Student Name"] || r.name || r.Name || "Student " + (i + 1),
             sex: r.sex || r.gender || r.Gender || "",
             idNumber: r.idNumber || r["ID Number"] || "",
             className: r.className || r["Class Name"] || r.class || metadata["Class"] || "",
             attendance: r.attendance || r.Attendance || "",
             conduct: r.conduct || r.Conduct || "",
             interests: r.interests || r.Interests || "",
             attitude: r.attitude || r.Attitude || "",
           })),
           behavioralRecords: [],
           behavioralLibrary: { conducts: [], interests: [], attitudes: [] },
           academicConfig: {
             currentTerm: 1,
             academicYear: metadata["Academic Year"] || "",
             termTitle: metadata["Term"] || "",
             className: metadata["Class"] || "",
             startDate: metadata["Term Start Date"] || "",
             endDate: metadata["Term End Date"] || "",
             nextTermStartDate: metadata["Next Term Start Date"] || "",
             manualTermLabel: metadata["Manual Term Label"] || "",
             defaultReportSheetType: metadata["Default Report Sheet Type"] || "",
             holidayDays: metadata["Holiday Days"] || "",
           },
           customReportSheetTypes: [],
         });
       } catch (error) {
         resolve({
           version: "2.0",
           classInfo: { id: "class-1", name: "" },
           students: [],
           behavioralRecords: [],
           behavioralLibrary: { conducts: [], interests: [], attitudes: [] },
           academicConfig: {
             currentTerm: 1,
             academicYear: "",
             termTitle: "",
             className: "",
             startDate: "",
             endDate: "",
             nextTermStartDate: "",
             manualTermLabel: "",
             defaultReportSheetType: "",
             holidayDays: "",
           },
           customReportSheetTypes: [],
         });
       }
     }, 0);
   });
 }

function RecordsList() {
  const [files, setFiles] = useState<ImportedFile[]>([]);
  const refresh = () => listFiles("records").then(setFiles).catch(() => {});
  useEffect(() => { refresh(); }, []);

   const handleFile = async (f: File) => {
     // Show loading state immediately
     toast.loading("Importing file...", { id: "file-import" });
     
     try {
       // Use setTimeout to yield to browser and prevent blocking UI
       await new Promise(resolve => setTimeout(resolve, 0));
       
       const ext = f.name.split(".").pop()?.toLowerCase();
       let data: any;
       
       // Process file based on extension
       if (ext === "json") {
         const text = await f.text();
         // Yield again to prevent blocking
         await new Promise(resolve => setTimeout(resolve, 0));
         data = JSON.parse(text);
       } else if (ext === "csv") {
         const text = await f.text();
         await new Promise(resolve => setTimeout(resolve, 0));
         data = await parseCsv(text);
       } else if (ext === "xlsx" || ext === "xls") {
         // For Excel files, process in chunks to avoid blocking
         const ab = await f.arrayBuffer();
         await new Promise(resolve => setTimeout(resolve, 0));
         
         // Use web worker-like approach by yielding control
         const wb = await new Promise<any>((resolve) => {
           setTimeout(() => {
             try {
               resolve(XLSX.read(ab, { type: "array" }));
             } catch (error) {
               resolve(null);
             }
           }, 0);
         });
         
         if (!wb) {
           throw new Error("Failed to read Excel file");
         }
         
         await new Promise(resolve => setTimeout(resolve, 0));
         const firstSheet = wb.Sheets[wb.SheetNames[0]];
         await new Promise(resolve => setTimeout(resolve, 0));
         const csvText = await new Promise<string>((resolve) => {
           setTimeout(() => {
             try {
               resolve(XLSX.utils.sheet_to_csv(firstSheet));
             } catch (error) {
               resolve("");
             }
           }, 0);
         });
         
         await new Promise(resolve => setTimeout(resolve, 0));
         data = await parseCsv(csvText);
       } else {
         throw new Error("Unsupported format");
       }

       const parsed: ImportedFile = {
         id: uid(),
         name: f.name,
         type: "records",
         originalFormat: ext === "xlsx" || ext === "xls" ? "xlsx" : (ext as any),
         importedAt: Date.now(),
         className: data.className || data.classInfo?.name,
         term: data.termTitle || data.academicConfig?.termTitle,
         data,
       };

       await saveFile(parsed);
       await new Promise(resolve => setTimeout(resolve, 0)); // Yield before persistence
       await persistStorage();
       await new Promise(resolve => setTimeout(resolve, 0)); // Yield before refresh
       
       // Update toast with success message
       toast.dismiss("file-import");
       toast.success("Imported " + parsed.name);
       refresh();
     } catch (e: any) {
       toast.dismiss("file-import");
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
        <h1 className="font-display text-xl font-bold">Record Files</h1>
        <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground opacity-60">Tap a file to open. Tap + to import.</p>
      </div>
      <FileList files={files} basePath="/app/teacherRecordEdit" onDelete={handleDelete} emptyHint="No record files yet. Tap + to import .json, .csv or .xlsx." />
      <FabImport accept=".json,.csv,.xlsx,.xls" onFile={handleFile} label="Import record file" />
    </div>
  );
}
