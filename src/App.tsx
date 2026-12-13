import * as React from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Toaster } from "sonner";
import { Navbar } from "@/src/components/Navbar";
import { Footer } from "@/src/components/Footer";
import { OfflineIndicator } from "@/src/components/OfflineIndicator";
import { AuthProvider } from "@/src/contexts/AuthContext";
import { LanguageProvider } from "@/src/contexts/LanguageContext";
import { HomePage } from "@/src/pages/HomePage";
import { PlaygroundPage } from "@/src/pages/PlaygroundPage";
import { AboutPage } from "@/src/pages/AboutPage";
import { AdminPage } from "@/src/pages/AdminPage";
import { UpgradePage } from "@/src/pages/UpgradePage";
import { SettingsPage } from "@/src/pages/SettingsPage";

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
  const location = useLocation();
  const { pathname } = location;
  const isPlayground =
    pathname === "/playground" || pathname === "/wuuri" || pathname === "/chat";
  const routeTransitionKey = isPlayground ? "wuuri" : pathname;

  const [theme, setTheme] = React.useState<"dark" | "light">(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("wurie-theme");
      if (saved === "light" || saved === "dark") return saved;
    }
    return "light";
  });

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

  return (
    <div className="flex min-h-screen flex-col bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA] transition-colors duration-150">
      <ScrollHandler />
      <Navbar theme={theme} onToggleTheme={handleToggleTheme} />

      <main className="flex-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={routeTransitionKey}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            <Routes location={location}>
              <Route path="/" element={<HomePage />} />
              <Route path="/wuuri" element={<PlaygroundPage />} />
              <Route path="/chat" element={<PlaygroundPage />} />
              <Route path="/playground" element={<PlaygroundPage />} />
              <Route path="/upgrade" element={<UpgradePage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/admin" element={<AdminPage />} />

              {/* Graceful redirects for retired legacy paths */}
              <Route path="/models" element={<Navigate to="/wuuri" replace />} />
              <Route path="/apps" element={<Navigate to="/wuuri" replace />} />
              <Route path="/research" element={<Navigate to="/about" replace />} />
              <Route path="/platform" element={<Navigate to="/upgrade" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>
      </main>

      {!isPlayground && <Footer />}

      <OfflineIndicator />

      <Toaster
        theme={theme}
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast:
              "border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] text-[#0F1420] dark:text-[#F4F6FA]",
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
        <LanguageProvider>
          <BrowserRouter>
            <AppShell />
          </BrowserRouter>
        </LanguageProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
