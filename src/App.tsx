import * as React from "react";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { MotionConfig } from "motion/react";
import { Toaster } from "sonner";
import { Navbar } from "@/src/components/Navbar";
import { Footer } from "@/src/components/Footer";
import { PilotModal } from "@/src/components/PilotModal";
import { OfflineIndicator } from "@/src/components/OfflineIndicator";
import { AuthProvider } from "@/src/contexts/AuthContext";
import { HomePage } from "@/src/pages/HomePage";
import { ModelsPage } from "@/src/pages/ModelsPage";
import { PlatformPage } from "@/src/pages/PlatformPage";
import { AppsPage } from "@/src/pages/AppsPage";
import { PlaygroundPage } from "@/src/pages/PlaygroundPage";
import { ResearchPage } from "@/src/pages/ResearchPage";
import { AboutPage } from "@/src/pages/AboutPage";
import { AdminPage } from "@/src/pages/AdminPage";

function ScrollHandler() {
  const { pathname, hash } = useLocation();

  React.useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.replace("#", ""));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [pathname, hash]);

  return null;
}

function AppShell() {
  const { pathname } = useLocation();
  const isPlayground =
    pathname === "/playground" || pathname === "/wuuri" || pathname === "/chat";

  const [theme, setTheme] = React.useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("wurie-theme");
      if (saved === "light" || saved === "dark") return saved;
    }
    return "light";
  });

  const [pilotOpen, setPilotOpen] = React.useState(false);
  const [presetApp, setPresetApp] = React.useState<string | undefined>(
    undefined
  );

  React.useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    window.localStorage.setItem("wurie-theme", theme);
  }, [theme]);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  const handleOpenPilot = (appName?: string) => {
    setPresetApp(appName);
    setPilotOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-zinc-950 dark:bg-[#050507] dark:text-[#FAFAFA] transition-colors duration-150">
      <ScrollHandler />
      <Navbar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenPilot={handleOpenPilot}
      />

      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage onOpenPilot={handleOpenPilot} />} />
          <Route
            path="/models"
            element={<ModelsPage onOpenPilot={handleOpenPilot} />}
          />
          <Route
            path="/platform"
            element={<PlatformPage onOpenPilot={handleOpenPilot} />}
          />
          <Route
            path="/apps"
            element={<AppsPage onOpenPilot={handleOpenPilot} />}
          />
          <Route path="/research" element={<ResearchPage />} />
          <Route path="/wuuri" element={<PlaygroundPage />} />
          <Route path="/chat" element={<PlaygroundPage />} />
          <Route path="/playground" element={<PlaygroundPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<HomePage onOpenPilot={handleOpenPilot} />} />
        </Routes>
      </main>

      {!isPlayground && <Footer onOpenPilot={() => handleOpenPilot()} />}

      <PilotModal
        open={pilotOpen}
        onClose={() => setPilotOpen(false)}
        presetApp={presetApp}
      />

      <OfflineIndicator />

      <Toaster
        theme={theme}
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast:
              "border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111114] text-zinc-950 dark:text-[#FAFAFA]",
          },
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </MotionConfig>
  );
}
