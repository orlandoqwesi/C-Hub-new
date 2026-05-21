import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { GraduationCap, ShieldCheck, Download, X } from "lucide-react";
import { useUI } from "@/lib/store";

export const Route = createFileRoute("/userPage")({ component: RoleSelect });

function RoleSelect() {
  const navigate = useNavigate();
  const hydrated = useUI((s) => s.hydrated);
  const role = useUI((s) => s.role);
  const setRole = useUI((s) => s.setRole);
  const resetInstallDismissed = useUI((s) => s.resetInstallDismissed);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallDialog, setShowInstallDialog] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    if (hydrated && role) navigate({ to: "/app/teacherScorePage" });
  }, [hydrated, role, navigate]);

  useEffect(() => {
    resetInstallDismissed();
  }, [resetInstallDismissed]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const ua = window.navigator.userAgent;
    setIsIOS(/iPhone|iPad|iPod/.test(ua) && !/CriOS|FxiOS/.test(ua));
    setIsInstalled(
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as any).standalone === true
    );
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setShowInstallDialog(false);
      setDeferredPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
      setShowInstallDialog(false);
    }
    setDeferredPrompt(null);
  };

  const pick = (r: "teacher" | "hos") => {
    setRole(r);
    navigate({ to: r === "teacher" ? "/app/teacherScorePage" : "/app/headScorePage" });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-5 pt-6 safe-top">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-display font-extrabold text-2xl tracking-tight">
              <span className="text-primary">C</span>-Hub
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">Celagg Suite</p>
          </div>
          {!isInstalled && (
            <button 
              onClick={() => setShowInstallDialog(true)}
              className="p-2 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
            >
              <Download className="h-6 w-6" />
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 px-5 flex flex-col justify-center max-w-md mx-auto w-full">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="mb-10"
        >
          <div className="relative h-40 rounded-3xl bg-gradient-to-br from-secondary via-secondary to-primary/80 overflow-hidden mb-8">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-primary/30 blur-2xl" />
            <div className="absolute left-6 bottom-5 text-secondary-foreground">
              <p className="font-display font-bold text-lg leading-tight">Clarity for teachers.</p>
              <p className="font-display font-bold text-lg leading-tight">Confidence for parents.</p>
            </div>
          </div>
          <h1 className="font-display text-2xl font-bold">Who's using C-Hub?</h1>
          <p className="text-sm text-muted-foreground mt-1">Choose your role to begin. You can switch anytime.</p>
        </motion.div>

        <div className="grid gap-3">
          {[
            { id: "teacher", label: "Teacher", desc: "Enter scores and student records", Icon: GraduationCap },
            { id: "hos", label: "Head of School", desc: "Review and audit submitted data", Icon: ShieldCheck },
          ].map((opt, i) => (
            <motion.button
              key={opt.id}
              onClick={() => pick(opt.id as any)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.08 }}
              whileTap={{ scale: 0.98 }}
              className="group flex items-center gap-4 rounded-2xl border-2 border-border bg-card p-5 text-left hover:border-primary transition-colors"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary/10 text-secondary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                <opt.Icon className="h-6 w-6" />
              </div>
              <div className="flex-1">
                <p className="font-display font-bold text-lg">{opt.label}</p>
                <p className="text-sm text-muted-foreground">{opt.desc}</p>
              </div>
            </motion.button>
          ))}
        </div>
      </main>

      <footer className="p-5 text-center text-xs text-muted-foreground safe-bottom">
        Works offline. Installs like a native app.
      </footer>

      <AnimatePresence>
        {showInstallDialog && !isInstalled && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} className="fixed inset-x-4 bottom-4 md:inset-y-auto md:top-1/2 md:-translate-y-1/2 md:left-1/2 md:-translate-x-1/2 md:w-full md:max-w-lg z-50 bg-card rounded-3xl shadow-2xl border border-border overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h3 className="font-display font-extrabold text-xl mb-2">Install C-Hub</h3>
                    <p className="text-sm text-muted-foreground">
                      {isIOS && !deferredPrompt
                        ? "Tap the Share icon in your browser, then tap “Add to Home Screen”."
                        : "Install for full offline access and a native app experience without relying on external resources."}
                    </p>
                  </div>
                  <button onClick={() => setShowInstallDialog(false)} className="h-10 w-10 rounded-full bg-muted flex items-center justify-center hover:bg-accent">
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="mt-6 flex gap-3">
                  <button onClick={() => setShowInstallDialog(false)} className="flex-1 px-4 py-3 rounded-2xl border border-border font-bold text-muted-foreground hover:bg-accent transition-colors">
                    Later
                  </button>
                  {deferredPrompt && (
                    <button onClick={handleInstall} className="flex-1 px-4 py-3 rounded-2xl bg-primary text-primary-foreground font-bold shadow-lg transition-transform active:scale-95 flex items-center justify-center gap-2">
                      <Download className="h-5 w-5" /> Install
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
