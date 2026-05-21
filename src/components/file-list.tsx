import { Link } from "@tanstack/react-router";
import { FileSpreadsheet, FileText, Trash2 } from "lucide-react";
import type { ImportedFile } from "@/lib/db";
import { useUI } from "@/lib/store";

interface Props {
  files: ImportedFile[];
  basePath: "/app/teacherScoreEdit" | "/app/teacherRecordEdit" | "/app/headScoreView" | "/app/headRecordView";
  emptyHint: string;
  onDelete: (id: string) => void;
}

export function FileList({ files, basePath, emptyHint, onDelete }: Props) {
  const setCurrentFileId = useUI((s) => s.setCurrentFileId);

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center text-center py-24 px-6">
        <div className="h-16 w-16 rounded-2xl bg-muted flex items-center justify-center mb-4 text-muted-foreground/40">
          <FileSpreadsheet className="h-7 w-7" />
        </div>
        <p className="text-muted-foreground max-w-xs">{emptyHint}</p>
      </div>
    );
  }
  return (
    <ul className="divide-y divide-border">
      {files.map((f) => (
        <li key={f.id} className="group">
          <Link
            to={basePath as any}
            onClick={() => { setCurrentFileId(f.id); }}
            className="flex items-center gap-3 px-4 py-3 hover:bg-accent/40 active:bg-accent transition-colors"
          >
            <div className="h-11 w-11 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center shrink-0 shadow-sm">
              {f.type === "scores" ? <FileSpreadsheet className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm truncate uppercase tracking-tight">{f.name}</p>
              <p className="text-[10px] text-muted-foreground truncate uppercase font-bold opacity-60">
                Imported {new Date(f.importedAt).toLocaleDateString()}
                {f.className && <span className="ml-2 inline-flex items-center rounded-full bg-primary/10 text-primary px-2 py-0.5">{f.className}</span>}
                {f.term && <span className="ml-1 inline-flex items-center rounded-full bg-secondary/10 text-secondary px-2 py-0.5">{f.term}</span>}
              </p>
            </div>
            <button
              onClick={(e) => { e.preventDefault(); e.stopPropagation(); onDelete(f.id); }}
              aria-label="Delete file"
              className="p-2 rounded-lg opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </Link>
        </li>
      ))}
    </ul>
  );
}
