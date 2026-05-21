import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

export function OfflineBanner() {
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if (typeof window === "undefined") return;
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, []);
  if (online) return null;
  return (
    <div className="fixed top-0 inset-x-0 z-40 bg-secondary text-secondary-foreground text-xs py-1.5 text-center font-medium safe-top flex items-center justify-center gap-2">
      <WifiOff className="h-3.5 w-3.5" /> Offline — your work is saved locally
    </div>
  );
}
