import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { getFile, type ImportedFile } from "@/lib/db";
import { useUI } from "@/lib/store";
import { ArrowLeft, FileText, Download } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/headReportView")({ component: ReportView });

async function downloadPdf(pdf: ImportedFile) {
  if (!pdf.pdfData) {
    toast.error("PDF data not available!");
    return;
  }
  const blob = await fetch(pdf.pdfData).then(res => res.blob());
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = pdf.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function ReportView() {
  const currentFileId = useUI((s) => s.currentFileId);
  const navigate = useNavigate();
  const fontScale = useUI((s) => s.fontScale);
  const [pdf, setPdf] = useState<ImportedFile | null>(null);

  useEffect(() => {
    if (!currentFileId) {
      navigate({ to: "/app/headReport" });
      return;
    }
    getFile(currentFileId).then(f => {
      if (!f || f.type !== "pdfs") navigate({ to: "/app/headReport" });
      else setPdf(f);
    });
  }, [currentFileId, navigate]);

  if (!pdf) return <div className="min-h-screen bg-background flex items-center justify-center"><p className="text-muted-foreground">Loading report…</p></div>;

  return (
    <div className="min-h-screen bg-background flex flex-col" style={{ fontSize: `calc(${fontScale} * 1rem)` }}>
      <header className="sticky top-0 z-10 bg-background/90 backdrop-blur border-b border-border px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => navigate({ to: "/app/headReport" })} className="p-1.5 rounded-lg hover:bg-accent transition-colors">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <p className="font-bold text-lg truncate">{pdf.name}</p>
            <p className="text-xs text-muted-foreground">{new Date(pdf.importedAt).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => downloadPdf(pdf)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-primary-foreground font-bold hover:bg-primary/90 transition-colors"
          >
            <Download className="h-4 w-4" />
            Download
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-x-auto overflow-y-auto bg-muted/30 p-4">
        {pdf.pdfData ? (
          <div className="mx-auto" style={{ minWidth: '595px', width: '100%', maxWidth: '1200px', height: '842px' }}>
            <iframe
              src={pdf.pdfData}
              className="w-full h-full border-0 bg-white shadow-2xl"
              title={pdf.name}
            />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <FileText className="h-16 w-16 text-muted-foreground" />
            <p className="text-lg font-bold text-muted-foreground">Unable to load PDF</p>
          </div>
        )}
      </main>
    </div>
  );
}
