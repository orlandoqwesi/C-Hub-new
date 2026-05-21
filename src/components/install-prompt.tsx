import { useEffect, useState } from "react";
import { useUI } from "@/lib/store";
import { Download, X } from "lucide-react";

export function InstallPrompt() {
  const dismissed = useUI((s) => s.installDismissed);
  const hydrated = useUI((s) => s.hydrated);
  const dismiss = useUI((s) => s.dismissInstall);
  const [evt, setEvt] = useState<any>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const ua = window.navigator.userAgent;
    setIsIOS(/iPhone|iPad|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua));
    setStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true
    );
    const handler = (e: any) => { e.preventDefault(); setEvt(e); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (!hydrated || dismissed || standalone) return null;
  if (!evt && !isIOS) return null;

  const install = async () => {
    if (!evt) return;
    evt.prompt();
    await evt.userChoice;
    setEvt(null);
    dismiss();
  };

  return (
    <div className="fixed inset-x-3 top-3 z-50 mx-auto max-w-md rounded-2xl border border-border bg-card text-card-foreground p-4 shadow-2xl safe-top">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <Download className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <p className="font-display font-bold">Install C-Hub</p>
          <p className="text-sm text-muted-foreground mt-0.5">
            {isIOS && !evt
              ? "Tap the Share icon, then “Add to Home Screen”."
              : "Add to your home screen for instant offline access."}
          </p>
          {evt && (
            <button onClick={install} className="mt-3 rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">
              Install now
            </button>
          )}
        </div>
        <button onClick={dismiss} aria-label="Dismiss" className="text-muted-foreground hover:text-foreground">
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
