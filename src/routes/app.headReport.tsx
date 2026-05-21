import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { deleteFile, listFiles, saveFile, persistStorage, type ImportedFile } from "@/lib/db";
import { FileList } from "@/components/file-list";
import { FabImport } from "@/components/fab-import";
import { toast } from "sonner";

export const Route = createFileRoute("/app/headReport")({ component: ReportList });

function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function ReportList() {
  const [files, setFiles] = useState<ImportedFile[]>([]);
  const refresh = () => listFiles("pdfs").then(setFiles).catch(() => {});
  useEffect(() => { refresh(); }, []);

  const handleFile = async (f: File) => {
    try {
      const ext = f.name.split(".").pop()?.toLowerCase();
      if (ext !== "pdf") {
        throw new Error("Only PDF files allowed!");
      }
      const pdfData = await fileToBase64(f);
      const parsed: ImportedFile = {
        id: uid(),
        name: f.name,
        type: "pdfs",
        originalFormat: "pdf",
        importedAt: Date.now(),
        data: {},
        pdfData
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
        <h1 className="font-display text-xl font-bold">Report Files</h1>
        <p className="text-[10px] uppercase font-bold tracking-widest text-muted-foreground opacity-60">Tap a file to open. Tap + to import PDF.</p>
      </div>
      <FileList files={files} basePath="/app/headReportView" onDelete={handleDelete} emptyHint="No report files yet. Tap + to import PDF." />
      <FabImport accept=".pdf" onFile={handleFile} label="Import report file" />
    </div>
  );
}
