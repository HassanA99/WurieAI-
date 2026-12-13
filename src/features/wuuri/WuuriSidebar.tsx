import * as React from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  CloudOff,
  FolderOpen,
  Home,
  Languages,
  LogIn,
  MessageCircle,
  MessageSquareText,
  PanelLeftClose,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { PWAInstallButton } from "@/src/components/PWAInstallButton";
import { useLanguage } from "@/src/contexts/LanguageContext";
import { cn } from "@/src/lib/utils";
import type { ChatSession, RightDrawerTab } from "./wuuriTypes";

interface WuuriSidebarProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onCloseSidebar: () => void;
  onNewChat: () => void;
  historySearch: string;
  onHistorySearchChange: (val: string) => void;
  user: { email?: string | null; displayName?: string | null } | null;
  signingIn: boolean;
  onSignIn: () => void;
  filteredSessions: ChatSession[];
  activeSessionId: string;
  onLoadSession: (session: ChatSession) => void;
  onDeleteSession: (e: React.MouseEvent, sessionId: string) => void;
  isPaidAdFree: boolean;
  rightDrawerOpen: boolean;
  rightDrawerTab: RightDrawerTab;
  onToggleFilesDrawer: () => void;
  onOpenDrawerTab: (tab: RightDrawerTab) => void;
  onOpenStudio: () => void;
  sessionFilesCount: number;
  offlineQueueCount: number;
  onSyncOffline: () => void;
}

export function WuuriSidebar({
  sidebarOpen,
  onToggleSidebar,
  onCloseSidebar,
  onNewChat,
  historySearch,
  onHistorySearchChange,
  user,
  signingIn,
  onSignIn,
  filteredSessions,
  activeSessionId,
  onLoadSession,
  onDeleteSession,
  isPaidAdFree,
  rightDrawerOpen,
  rightDrawerTab,
  onToggleFilesDrawer,
  onOpenDrawerTab,
  onOpenStudio,
  sessionFilesCount,
  offlineQueueCount,
  onSyncOffline,
}: WuuriSidebarProps) {
  const { t } = useLanguage();
  const userInitial =
    user?.displayName?.trim().charAt(0).toUpperCase() ||
    user?.email?.trim().charAt(0).toUpperCase() ||
    "W";

  return (
    <div className="flex shrink-0">
      {/* Persistent Freebuff-style slim icon rail */}
      <nav
        aria-label="Workspace rail"
        className="flex w-[52px] shrink-0 flex-col items-center justify-between border-r border-[#E3E6EE] dark:border-white/8 bg-[#FFFFFF] dark:bg-[#0B0D13] py-3 z-30"
      >
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label={sidebarOpen ? "Collapse thread drawer" : "Open thread drawer"}
            aria-expanded={sidebarOpen}
            title={sidebarOpen ? "Collapse threads" : "Threads"}
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors cursor-pointer",
              sidebarOpen
                ? "bg-[#2836D8]/12 text-[#2836D8] dark:bg-[#5B76FF]/18 dark:text-[#5B76FF]"
                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8"
            )}
          >
            <MessageSquareText className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={onNewChat}
            aria-label="New thread"
            title="New thread"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors cursor-pointer"
          >
            <Plus className="h-[18px] w-[18px]" />
          </button>

          <div className="my-1 h-px w-5 bg-[#E3E6EE] dark:bg-white/10" />

          <Link
            to="/"
            aria-label="Home"
            title="Home"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
          >
            <Home className="h-[18px] w-[18px]" />
          </Link>

          <button
            type="button"
            onClick={onToggleFilesDrawer}
            aria-label={t("Files & workspace drawer", "Fichiers et espace")}
            aria-pressed={rightDrawerOpen && rightDrawerTab === "files"}
            title={t("Files, Canvas & Context", "Fichiers, Canevas & Contexte")}
            className={cn(
              "relative inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors cursor-pointer",
              rightDrawerOpen &&
                (rightDrawerTab === "files" ||
                  rightDrawerTab === "canvas" ||
                  rightDrawerTab === "context")
                ? "bg-[#2836D8]/12 text-[#2836D8] dark:bg-[#5B76FF]/18 dark:text-[#5B76FF]"
                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8"
            )}
          >
            <FolderOpen className="h-[18px] w-[18px]" />
            {sessionFilesCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#22C55E] px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                {sessionFilesCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => onOpenDrawerTab("truth")}
            aria-label={t("Verified Local Truth Packs", "Références locales vérifiées")}
            aria-pressed={rightDrawerOpen && rightDrawerTab === "truth"}
            title={t("Local Truth Packs", "Références locales")}
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors cursor-pointer",
              rightDrawerOpen && rightDrawerTab === "truth"
                ? "bg-[#2836D8]/12 text-[#2836D8] dark:bg-[#5B76FF]/18 dark:text-[#5B76FF]"
                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8"
            )}
          >
            <ShieldCheck className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => onOpenDrawerTab("pros")}
            aria-label={t("Vetted Professionals Directory", "Experts vérifiés")}
            aria-pressed={rightDrawerOpen && rightDrawerTab === "pros"}
            title={t("Vetted Professionals", "Experts vérifiés")}
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-xl transition-colors cursor-pointer",
              rightDrawerOpen && rightDrawerTab === "pros"
                ? "bg-[#2836D8]/12 text-[#2836D8] dark:bg-[#5B76FF]/18 dark:text-[#5B76FF]"
                : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8"
            )}
          >
            <Briefcase className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={onOpenStudio}
            aria-label={t("Standard Fula Studio", "Studio Fula standard")}
            title={t("Standard Fula Studio", "Studio Fula standard")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#2836D8] dark:hover:text-[#5B76FF] transition-colors cursor-pointer"
          >
            <Languages className="h-[18px] w-[18px]" />
          </button>

          {offlineQueueCount > 0 && (
            <button
              type="button"
              onClick={onSyncOffline}
              aria-label={`Sync ${offlineQueueCount} queued offline items`}
              title={`Sync ${offlineQueueCount} queued offline items`}
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors cursor-pointer"
            >
              <CloudOff className="h-[18px] w-[18px]" />
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-600 px-1 font-mono text-[9px] font-bold text-white tabular-nums">
                {offlineQueueCount}
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-col items-center gap-2">
          <Link
            to="/settings"
            aria-label={t("Settings", "Paramètres")}
            title={t("Settings", "Paramètres")}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
          >
            <Settings className="h-[18px] w-[18px]" />
          </Link>

          {user ? (
            <button
              type="button"
              onClick={onToggleSidebar}
              title={user.email || "Signed in"}
              aria-label="Account profile"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#2836D8]/12 text-xs font-semibold text-[#2836D8] dark:bg-[#5B76FF]/20 dark:text-[#5B76FF] hover:bg-[#2836D8]/20 transition-colors cursor-pointer"
            >
              {userInitial}
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              aria-label={t("Sign in", "Connexion")}
              title={t("Sign in with Google", "Se connecter avec Google")}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 transition-colors cursor-pointer disabled:opacity-50"
            >
              <LogIn className="h-[18px] w-[18px]" />
            </button>
          )}
        </div>
      </nav>

      {/* Collapsible Thread History Drawer */}
      <aside
        aria-label="Thread history"
        className={cn(
          "border-r border-[#E3E6EE] dark:border-white/8 bg-[#FFFFFF] dark:bg-[#0D0F16] shrink-0 transition-all",
          sidebarOpen
            ? "fixed inset-y-0 top-16 left-[52px] z-40 w-68 shadow-2xl md:static md:inset-auto md:z-auto md:w-64 md:shadow-none"
            : "hidden"
        )}
      >
        <div className="flex h-full flex-col justify-between overflow-y-auto p-3.5">
          <div>
            <div className="flex items-center justify-between px-1 pb-3">
              <span className="font-display text-sm font-medium text-[#0F1420] dark:text-[#F4F6FA]">
                {t("Threads", "Fils")}
              </span>
              <button
                type="button"
                onClick={onCloseSidebar}
                aria-label="Collapse thread drawer"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8] dark:hover:bg-white/8 cursor-pointer"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={onNewChat}
              className="flex min-h-[40px] w-full items-center gap-2 rounded-xl bg-white dark:bg-[#161923] border border-[#CDD3E0] dark:border-white/10 px-3.5 py-2 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:bg-[#F3F4F8]/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4 text-[#2836D8] dark:text-[#5B76FF]" />
              <span>{t("New thread", "Nouvelle discussion")}</span>
            </button>

            <div className="mt-3 relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#6B7280] dark:text-[#7B8498]" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => onHistorySearchChange(e.target.value)}
                placeholder={t("Search threads", "Rechercher")}
                aria-label="Search conversation history"
                className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] py-1.5 pl-8 pr-3 text-xs text-[#0F1420] dark:text-[#F4F6FA] placeholder:text-[#6B7280] focus:border-[#2836D8] dark:focus:border-[#5B76FF] focus:outline-none"
              />
            </div>

            <div className="mt-4">
              <p className="px-2 text-[11px] font-medium text-[#6B7280] dark:text-[#7B8498]">
                {t("Recent", "Récent")}
              </p>
              <div className="mt-1.5 space-y-0.5 max-h-[22rem] overflow-y-auto">
                {!user ? (
                  <div className="mt-2 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-3.5 text-xs">
                    <p className="text-[#4E5668] dark:text-[#9CA5B8] leading-relaxed">
                      {t(
                        "Sign in to save threads across sessions.",
                        "Connectez-vous pour enregistrer vos discussions."
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={onSignIn}
                      disabled={signingIn}
                      className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2836D8] px-3 py-2 text-xs font-medium text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6] cursor-pointer disabled:opacity-60"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      <span>
                        {signingIn
                          ? t("Signing in...", "Connexion...")
                          : t("Sign in", "Connexion")}
                      </span>
                    </button>
                  </div>
                ) : filteredSessions.length === 0 ? (
                  <p className="px-2 py-2 text-xs text-[#6B7280] dark:text-[#7B8498]">
                    {t("No saved threads yet.", "Aucune discussion enregistrée.")}
                  </p>
                ) : (
                  filteredSessions.map((sess) => {
                    const isSelected = sess.id === activeSessionId;
                    return (
                      <div
                        key={sess.id}
                        onClick={() => onLoadSession(sess)}
                        className={cn(
                          "group flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs cursor-pointer transition-colors",
                          isSelected
                            ? "bg-[#2836D8]/10 dark:bg-[#5B76FF]/15 text-[#2836D8] dark:text-[#5B76FF] font-medium"
                            : "text-[#4E5668] dark:text-[#9CA5B8] hover:bg-[#F3F4F8]/70 dark:hover:bg-white/5"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {sess.channel === "whatsapp" && (
                              <MessageCircle
                                aria-label="Synced from WhatsApp"
                                className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400"
                              />
                            )}
                            <span className="truncate">{sess.title}</span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-[#7B8498] truncate">
                            {sess.mode === "work" ? "Work" : "Chat"}
                            {sess.workspaceFiles && sess.workspaceFiles.length > 0
                              ? ` · ${sess.workspaceFiles.length} file${sess.workspaceFiles.length > 1 ? "s" : ""}`
                              : ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => onDeleteSession(e, sess.id)}
                          aria-label={`Delete ${sess.title}`}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-[#6B7280] hover:text-rose-600 transition-opacity cursor-pointer shrink-0 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-3 border-t border-[#E3E6EE] dark:border-white/8 pt-3.5 px-1">
            <PWAInstallButton variant="compact" className="w-full justify-center" />

            <div className="px-0.5">
              <p className="text-xs font-medium text-[#0F1420] dark:text-[#E5E7EB] truncate">
                {user ? user.email : t("Guest Session", "Session invité")}
              </p>
              <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                <span>
                  {isPaidAdFree
                    ? t("Sponsor-free active", "Sans sponsor actif")
                    : t("Free · Text sponsors", "Gratuit · Sponsors texte")}
                </span>
                {!isPaidAdFree && (
                  <Link
                    to="/upgrade"
                    className="font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline whitespace-nowrap"
                  >
                    {t("Upgrade", "Passer Pro")}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
