import * as React from "react";
import { Download, Share, Smartphone, X } from "lucide-react";
import { usePWAInstall } from "@/src/hooks/usePWA";
import { cn } from "@/src/lib/utils";

interface PWAInstallButtonProps {
  variant?: "compact" | "full";
  className?: string;
}

export function PWAInstallButton({
  variant = "compact",
  className,
}: PWAInstallButtonProps) {
  const { canInstall, hasNativePrompt, isInstalled, isIOS, promptInstall } =
    usePWAInstall();
  const [showInstructions, setShowInstructions] = React.useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (hasNativePrompt) {
      await promptInstall();
      return;
    }
    setShowInstructions(true);
  };

  // Even if browser hasn't fired beforeinstallprompt yet (e.g., first visit/iOS),
  // expose lightweight install helper in footer/sidebar; hide only if already installed.
  if (!canInstall && variant === "compact") {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#191920] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:border-[#45148E]/40 dark:hover:border-violet-400/40 transition-colors cursor-pointer",
            className
          )}
        >
          <Download className="h-3.5 w-3.5 text-[#45148E] dark:text-violet-400" />
          <span>Install Wuuri App</span>
        </button>
        {showInstructions && (
          <InstallHelpModal
            isIOS={isIOS}
            onClose={() => setShowInstructions(false)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={cn(
          variant === "full"
            ? "inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-[#45148E]/30 bg-[#45148E]/10 dark:bg-violet-500/15 px-4 text-sm font-medium text-[#45148E] dark:text-violet-300 hover:bg-[#45148E]/15 transition-colors cursor-pointer"
            : "inline-flex items-center gap-1.5 rounded-lg border border-[#45148E]/30 bg-[#45148E]/10 dark:bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-[#45148E] dark:text-violet-300 hover:bg-[#45148E]/15 transition-colors cursor-pointer",
          className
        )}
      >
        <Download className="h-3.5 w-3.5 shrink-0" />
        <span>Install Wuuri App</span>
      </button>

      {showInstructions && (
        <InstallHelpModal
          isIOS={isIOS}
          onClose={() => setShowInstructions(false)}
        />
      )}
    </>
  );
}

function InstallHelpModal({
  isIOS,
  onClose,
}: {
  isIOS: boolean;
  onClose: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Install Wuuri Field App"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-2xl border border-zinc-200 dark:border-white/12 bg-white dark:bg-[#14141A] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#45148E]/10 text-[#45148E] dark:bg-violet-500/15 dark:text-violet-400">
              <Smartphone className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-950 dark:text-white">
                Install Wuuri Offline App
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Works offline in the field & syncs automatically
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="rounded-lg p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
          {isIOS ? (
            <>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#45148E] dark:text-violet-400">
                  1.
                </span>
                <span>
                  Tap the{" "}
                  <span className="inline-flex items-center gap-1 font-semibold">
                    <Share className="h-3 w-3" /> Share
                  </span>{" "}
                  button in Safari.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#45148E] dark:text-violet-400">
                  2.
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#45148E] dark:text-violet-400">
                  3.
                </span>
                <span>Launch Wuuri from your home screen like a native app.</span>
              </li>
            </>
          ) : (
            <>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#45148E] dark:text-violet-400">
                  1.
                </span>
                <span>
                  Open your browser menu (⋮ or address bar install icon).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#45148E] dark:text-violet-400">
                  2.
                </span>
                <span>
                  Select <strong>Install app</strong> or{" "}
                  <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#45148E] dark:text-violet-400">
                  3.
                </span>
                <span>
                  Record voice notes and queue prompts offline; Wuuri syncs when
                  signal returns.
                </span>
              </li>
            </>
          )}
        </ol>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full rounded-lg bg-[#45148E] py-2 text-xs font-medium text-white hover:bg-[#381075] cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
