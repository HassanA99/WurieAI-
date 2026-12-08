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
            "inline-flex items-center gap-1.5 rounded-xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] px-3 py-1.5 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] hover:border-[#2836D8]/50 dark:hover:border-[#5B76FF]/50 transition-colors cursor-pointer",
            className
          )}
        >
          <Download className="h-3.5 w-3.5 text-[#2836D8] dark:text-[#5B76FF]" />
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
            ? "inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#2836D8]/30 bg-[#2836D8]/10 dark:bg-[#5B76FF]/15 px-4 text-sm font-medium text-[#2836D8] dark:text-[#5B76FF] hover:bg-[#2836D8]/15 transition-colors cursor-pointer"
            : "inline-flex items-center gap-1.5 rounded-xl border border-[#2836D8]/30 bg-[#2836D8]/10 dark:bg-[#5B76FF]/15 px-3 py-1.5 text-xs font-medium text-[#2836D8] dark:text-[#5B76FF] hover:bg-[#2836D8]/15 transition-colors cursor-pointer",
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
        className="w-full max-w-sm rounded-2xl border border-[#CDD3E0] dark:border-white/12 bg-[#FFFFFF] dark:bg-[#11131A] p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] text-[#2836D8] dark:text-[#5B76FF]">
              <Smartphone className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-display text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                Install Wuuri Offline App
              </h3>
              <p className="text-xs text-[#4E5668] dark:text-[#9CA5B8]">
                Works offline in the field and syncs automatically
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close install instructions"
            className="rounded-lg p-1 text-[#6B7280] hover:text-[#0F1420] dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ol className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#4E5668] dark:text-[#D5D0C5]">
          {isIOS ? (
            <>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  01
                </span>
                <span>
                  Tap the{" "}
                  <span className="inline-flex items-center gap-1 font-semibold text-[#0F1420] dark:text-white">
                    <Share className="h-3 w-3" /> Share
                  </span>{" "}
                  button in Safari.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  02
                </span>
                <span>
                  Scroll down and tap <strong className="text-[#0F1420] dark:text-white">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  03
                </span>
                <span>Launch Wuuri from your home screen like a native app.</span>
              </li>
            </>
          ) : (
            <>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  01
                </span>
                <span>
                  Open your browser menu (⋮ or address bar install icon).
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  02
                </span>
                <span>
                  Select <strong className="text-[#0F1420] dark:text-white">Install app</strong> or{" "}
                  <strong className="text-[#0F1420] dark:text-white">Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-semibold text-[#2836D8] dark:text-[#5B76FF]">
                  03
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
          className="mt-5 w-full rounded-xl bg-[#2836D8] py-2.5 text-xs font-semibold text-white hover:bg-[#1F2BB8] dark:bg-[#4F68F6] dark:hover:bg-[#25449A] cursor-pointer"
        >
          Got it
        </button>
      </div>
    </div>
  );
}
