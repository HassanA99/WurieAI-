import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { LogIn, LogOut, Menu, Moon, Sun, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { WurieLogo } from "@/src/components/WurieLogo";
import { PWAInstallButton } from "@/src/components/PWAInstallButton";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface NavbarProps {
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onOpenPilot: (presetApp?: string) => void;
}

const NAV_LINKS = [
  { label: "Wuuri", to: "/wuuri" },
  { label: "Models", to: "/models" },
  { label: "Platform", to: "/platform" },
  { label: "Solutions", to: "/apps" },
  { label: "Research", to: "/research" },
];

export function Navbar({ theme, onToggleTheme, onOpenPilot }: NavbarProps) {
  const { pathname } = useLocation();
  const { user, signingIn, signInWithGoogle, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200 dark:border-white/10 bg-white/90 dark:bg-[#050507]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          aria-label="WurieAI Home"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/70 rounded-md whitespace-nowrap shrink-0"
        >
          <WurieLogo />
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_LINKS.map((item) => {
            const isActive =
              pathname === item.to ||
              (item.to === "/wuuri" &&
                (pathname === "/chat" || pathname === "/playground"));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "relative py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150",
                  isActive
                    ? "text-zinc-950 dark:text-[#FAFAFA]"
                    : "text-zinc-600 dark:text-[#A1A1AA] hover:text-zinc-950 dark:hover:text-[#FAFAFA]"
                )}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-[#45148E] dark:bg-violet-500"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-[#A1A1AA] hover:text-zinc-950 dark:hover:text-[#FAFAFA] hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-1.5 rounded-md border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#0D0D10] pl-2 pr-1.5 h-9">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || "Account"}
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded-full object-cover"
                />
              ) : (
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-violet-600 text-[10px] font-semibold text-white">
                  {(user.displayName || user.email || "U")[0]?.toUpperCase()}
                </span>
              )}
              <span className="max-w-[110px] truncate text-xs font-medium text-zinc-900 dark:text-zinc-100">
                {user.displayName?.split(" ")[0] || user.email?.split("@")[0]}
              </span>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex h-6 w-6 items-center justify-center rounded text-zinc-500 hover:bg-zinc-200/70 dark:hover:bg-white/10 hover:text-zinc-950 dark:hover:text-white cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-zinc-200 dark:border-white/10 px-3 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/5 whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
            >
              <LogIn className="h-3.5 w-3.5 text-violet-500" />
              <span>{signingIn ? "Signing in..." : "Sign in"}</span>
            </button>
          )}

          <Button
            size="sm"
            onClick={() => onOpenPilot()}
            className="h-9 px-4 text-xs"
          >
            Request Pilot
          </Button>
        </div>

        <div className="flex md:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-300"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="md:hidden border-t border-zinc-200 dark:border-white/10 bg-white dark:bg-[#09090B] px-4 py-4 shadow-lg"
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col gap-1">
              {NAV_LINKS.map((item) => {
                const isActive =
                  pathname === item.to ||
                  (item.to === "/wuuri" &&
                    (pathname === "/chat" || pathname === "/playground"));
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={cn(
                      "rounded-lg px-3 py-3 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-[#45148E]/10 dark:bg-violet-500/15 text-[#45148E] dark:text-violet-300 font-semibold"
                        : "text-zinc-600 dark:text-[#A1A1AA] hover:text-zinc-950 dark:hover:text-[#FAFAFA]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                to="/about"
                className={cn(
                  "rounded-lg px-3 py-3 text-sm font-medium transition-colors",
                  pathname === "/about"
                    ? "bg-[#45148E]/10 dark:bg-violet-500/15 text-[#45148E] dark:text-violet-300 font-semibold"
                    : "text-zinc-600 dark:text-[#A1A1AA] hover:text-zinc-950 dark:hover:text-[#FAFAFA]"
                )}
              >
                Company & Pilots
              </Link>
            </nav>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-zinc-200 dark:border-white/10 pt-4">
              {user ? (
                <div className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-white/10 px-3 py-2.5 text-xs">
                  <span className="truncate font-medium text-zinc-900 dark:text-zinc-100">
                    {user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    className="font-mono text-rose-500 cursor-pointer"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  onClick={signInWithGoogle}
                  disabled={signingIn}
                  className="h-11 w-full"
                >
                  <LogIn className="h-4 w-4 text-[#45148E] dark:text-violet-400" />
                  <span>{signingIn ? "Signing in..." : "Sign in with Google"}</span>
                </Button>
              )}
              <Link
                to="/platform#api-docs"
                className="inline-flex h-11 items-center justify-center rounded-md border border-zinc-200 dark:border-white/10 px-4 text-sm font-medium text-zinc-900 dark:text-zinc-100"
              >
                API Quickstart
              </Link>
              <PWAInstallButton variant="full" />
              <Button
                onClick={() => {
                  setMobileOpen(false);
                  onOpenPilot();
                }}
                className="h-11 w-full"
              >
                Request Pilot
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
