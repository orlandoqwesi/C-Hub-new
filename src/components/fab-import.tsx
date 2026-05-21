import { useRef } from "react";
import { Plus } from "lucide-react";
import { motion } from "framer-motion";

interface Props {
  accept: string;
  onFile: (file: File) => void | Promise<void>;
  label?: string;
}

export function FabImport({ accept, onFile, label = "Import file" }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={accept}
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) await onFile(f);
          if (ref.current) ref.current.value = "";
        }}
      />
      <motion.button
        whileTap={{ scale: 0.92 }}
        onClick={() => ref.current?.click()}
        aria-label={label}
        className="fixed bottom-24 md:bottom-6 right-5 z-20 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-2xl flex items-center justify-center"
      >
        <Plus className="h-6 w-6" />
      </motion.button>
    </>
  );
}
