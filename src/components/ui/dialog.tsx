import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/src/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: ModalProps) {
  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = originalOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="fixed inset-0 bg-[#090A0E]/65 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className={cn(
          "relative z-10 w-full max-w-lg rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] p-6 shadow-2xl transition-all",
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-4">
          <div>
            <h2
              id="modal-title"
              className="font-display text-lg font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA]"
            >
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4E5668] hover:bg-[#F1F3F8] hover:text-[#0F1420] dark:text-[#9CA5B8] dark:hover:bg-white/5 dark:hover:text-[#F4F6FA] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-5">{children}</div>
      </div>
    </div>
  );
}

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

export function Sheet({ open, onClose, title, subtitle, children }: SheetProps) {
  React.useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = originalOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-title"
    >
      <div
        className="fixed inset-0 bg-[#090A0E]/65 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] shadow-2xl overflow-y-auto">
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF]/95 dark:bg-[#11131A]/95 backdrop-blur-sm px-6 py-5">
          <div>
            {subtitle && (
              <p className="text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]">
                {subtitle}
              </p>
            )}
            <h2
              id="sheet-title"
              className="mt-1 font-display text-xl font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA]"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#4E5668] hover:bg-[#F1F3F8] hover:text-[#0F1420] dark:text-[#9CA5B8] dark:hover:bg-white/5 dark:hover:text-[#F4F6FA] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 p-6">{children}</div>
      </div>
    </div>
  );
}
