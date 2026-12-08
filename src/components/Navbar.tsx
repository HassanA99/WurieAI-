import * as React from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, Moon, Sun, X } from "lucide-react";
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
    <header className="sticky top-0 z-40 border-b border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB]/90 dark:bg-[#090A0E]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          aria-label="WurieAI Home"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2836D8]/60 rounded-md whitespace-nowrap shrink-0"
        >
          <WurieLogo />
        </Link>

        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-8"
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
                    ? "text-[#0F1420] dark:text-[#F4F6FA]"
                    : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                )}
              >
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[#2836D8] dark:bg-[#5B76FF]"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
            }
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] hover:bg-[#F1F3F8] dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {user ? (
            <button
              type="button"
              onClick={logout}
              title={`Signed in as ${user.email || "user"} — click to sign out`}
              className="inline-flex h-9 items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] hover:bg-[#F1F3F8] dark:hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span className="max-w-[96px] truncate text-[#0F1420] dark:text-[#F4F6FA]">
                {user.displayName?.split(" ")[0] || user.email?.split("@")[0]}
              </span>
              <span aria-hidden="true">·</span>
              <span>Sign out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={signingIn}
              className="inline-flex h-9 items-center px-2.5 text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-60"
            >
              {signingIn ? "Signing in..." : "Sign in"}
            </button>
          )}

          <Button
            size="sm"
            variant="accent"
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#CDD3E0] dark:border-white/10 text-[#0F1420] dark:text-[#F4F6FA]"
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
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#CDD3E0] dark:border-white/10 text-[#0F1420] dark:text-[#F4F6FA]"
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
            className="md:hidden border-t border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-4 py-4 shadow-lg"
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
                      "rounded-xl px-3 py-3 text-sm font-medium transition-colors",
                      isActive
                        ? "bg-[#F1F3F8] dark:bg-white/10 text-[#2836D8] dark:text-[#5B76FF] font-semibold"
                        : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <Link
                to="/about"
                className={cn(
                  "rounded-xl px-3 py-3 text-sm font-medium transition-colors",
                  pathname === "/about"
                    ? "bg-[#F1F3F8] dark:bg-white/10 text-[#2836D8] dark:text-[#5B76FF] font-semibold"
                    : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                )}
              >
                Company &amp; Story
              </Link>
            </nav>
            <div className="mt-4 flex flex-col gap-2.5 border-t border-[#E3E6EE] dark:border-white/10 pt-4">
              {user ? (
                <div className="flex items-center justify-between rounded-xl border border-[#E3E6EE] dark:border-white/10 px-3 py-2.5 text-xs">
                  <span className="truncate font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                    {user.displayName || user.email}
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    className="font-medium text-[#2836D8] dark:text-[#5B76FF] cursor-pointer"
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
                  {signingIn ? "Signing in..." : "Sign in with Google"}
                </Button>
              )}
              <Link
                to="/platform#api-docs"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-[#CDD3E0] dark:border-white/10 px-4 text-sm font-medium text-[#0F1420] dark:text-[#F4F6FA]"
              >
                Developer Docs
              </Link>
              <PWAInstallButton variant="full" />
              <Button
                variant="accent"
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
