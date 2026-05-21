import { openDB, type DBSchema, type IDBPDatabase } from "idb";

export type FileType = "scores" | "records" | "pdfs";

export interface ImportedFile {
  id: string;
  name: string;
  type: FileType;
  originalFormat: "json" | "csv" | "xlsx" | "pdf";
  importedAt: number;
  className?: string;
  term?: number | string;
  academicYear?: string;
  data: any;
  pdfData?: string; // base64 encoded PDF
}

export interface AppSettings {
  key: "settings";
  role?: "teacher" | "hos";
  theme?: "light" | "dark" | "system";
  fontScale?: number;
  installDismissed?: boolean;
  currentFileId?: string;
}

interface CHubDB extends DBSchema {
  imported_files: { key: string; value: ImportedFile; indexes: { "by-type": FileType } };
  app_settings: { key: string; value: AppSettings };
}

let dbPromise: Promise<IDBPDatabase<CHubDB>> | null = null;

export function getDB() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("DB only in browser"));
  }
  if (!dbPromise) {
    dbPromise = openDB<CHubDB>("chub", 1, {
      upgrade(db) {
        const files = db.createObjectStore("imported_files", { keyPath: "id" });
        files.createIndex("by-type", "type");
        db.createObjectStore("app_settings", { keyPath: "key" });
      },
    });
  }
  return dbPromise;
}

export async function listFiles(type: FileType): Promise<ImportedFile[]> {
  const db = await getDB();
  const all = await db.getAllFromIndex("imported_files", "by-type", type);
  return all.sort((a, b) => b.importedAt - a.importedAt);
}

export async function getFile(id: string) {
  const db = await getDB();
  return db.get("imported_files", id);
}

export async function saveFile(f: ImportedFile) {
  const db = await getDB();
  await db.put("imported_files", f);
}

export async function deleteFile(id: string) {
  const db = await getDB();
  await db.delete("imported_files", id);
}

export async function clearByType(type: FileType) {
  const db = await getDB();
  const all = await db.getAllFromIndex("imported_files", "by-type", type);
  await Promise.all(all.map((f) => db.delete("imported_files", f.id)));
}

export async function clearAll() {
  const db = await getDB();
  await db.clear("imported_files");
}

export async function getSettings(): Promise<AppSettings> {
  const db = await getDB();
  const s = await db.get("app_settings", "settings");
  return s ?? { key: "settings", theme: "system", fontScale: 1 };
}

export async function saveSettings(s: AppSettings) {
  const db = await getDB();
  await db.put("app_settings", { ...s, key: "settings" });
}

export async function persistStorage() {
  if (typeof navigator !== "undefined" && navigator.storage?.persist) {
    try { return await navigator.storage.persist(); } catch { return false; }
  }
  return false;
}
