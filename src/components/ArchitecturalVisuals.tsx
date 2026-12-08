import * as React from "react";
import { motion } from "motion/react";
import { cn } from "@/src/lib/utils";

/**
 * Architectural gateway arch frame in crisp Sovereign Royal Blue and Slate.
 */
export function GatewayPortalAura({
  variant = "cobalt",
  className,
}: {
  variant?: "cobalt" | "steel" | "balanced";
  className?: string;
}) {
  const gradientStyle =
    variant === "steel"
      ? "radial-gradient(ellipse at 50% 22%, rgba(71, 85, 105, 0.14), rgba(40, 54, 216, 0.06) 52%, transparent 84%)"
      : variant === "balanced"
      ? "radial-gradient(ellipse at 50% 24%, rgba(40, 54, 216, 0.14), rgba(59, 130, 246, 0.08) 48%, transparent 82%)"
      : "radial-gradient(ellipse at 50% 20%, rgba(40, 54, 216, 0.16), rgba(91, 118, 255, 0.06) 50%, transparent 84%)";

  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      <motion.div
        animate={{ scale: [1, 1.025, 1], opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
        style={{ background: gradientStyle }}
        className="absolute inset-0"
      />
      <svg
        viewBox="0 0 420 340"
        fill="none"
        className="absolute inset-x-0 bottom-0 h-full w-full opacity-[0.16] dark:opacity-[0.14]"
      >
        <path
          d="M50 340V170C50 81.6344 121.634 10 210 10C298.366 10 370 81.6344 370 170V340"
          stroke="currentColor"
          strokeWidth="1"
          className="text-[#2836D8] dark:text-[#5B76FF]"
        />
        <path
          d="M90 340V176C90 109.726 143.726 56 210 56C276.274 56 330 109.726 330 176V340"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeDasharray="3 5"
          className="text-[#4E5668] dark:text-[#9CA5B8]"
        />
        <path
          d="M134 340V184C134 142.026 168.026 108 210 108C251.974 108 286 142.026 286 184V340"
          stroke="currentColor"
          strokeWidth="0.8"
          className="text-[#0F1420]/35 dark:text-[#F4F6FA]/25"
        />
      </svg>
    </div>
  );
}

/**
 * Minimal architectural motif mark replacing generic icons on model and app rows.
 */
export function ArchitecturalMark({
  index,
  tone = "cobalt",
}: {
  index: number;
  tone?: "cobalt" | "steel" | "ink";
}) {
  const strokeClass =
    tone === "steel"
      ? "text-[#4E5668] dark:text-[#9CA5B8]"
      : tone === "ink"
      ? "text-[#0F1420] dark:text-[#F4F6FA]"
      : "text-[#2836D8] dark:text-[#5B76FF]";

  const variant = index % 4;

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-7 shrink-0", strokeClass)}
    >
      {variant === 0 && (
        <>
          <path
            d="M6 27V16C6 10.4772 10.4772 6 16 6C21.5228 6 26 10.4772 26 16V27"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M11 27V17C11 14.2386 13.2386 12 16 12C18.7614 12 21 14.2386 21 17V27"
            stroke="currentColor"
            strokeWidth="1.25"
            opacity="0.55"
          />
        </>
      )}
      {variant === 1 && (
        <>
          <rect
            x="6"
            y="6"
            width="20"
            height="20"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <line
            x1="10"
            y1="12"
            x2="22"
            y2="12"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <line
            x1="10"
            y1="17"
            x2="19"
            y2="17"
            stroke="currentColor"
            strokeWidth="1.4"
            opacity="0.6"
          />
          <line
            x1="10"
            y1="22"
            x2="15"
            y2="22"
            stroke="currentColor"
            strokeWidth="1.4"
            opacity="0.35"
          />
        </>
      )}
      {variant === 2 && (
        <>
          <circle
            cx="16"
            cy="16"
            r="10"
            stroke="currentColor"
            strokeWidth="1.4"
          />
          <circle
            cx="16"
            cy="16"
            r="5"
            stroke="currentColor"
            strokeWidth="1.25"
            opacity="0.6"
          />
          <line
            x1="16"
            y1="6"
            x2="16"
            y2="11"
            stroke="currentColor"
            strokeWidth="1.3"
          />
        </>
      )}
      {variant === 3 && (
        <>
          <path
            d="M6 22C9.5 14 12.5 14 16 20C19.5 26 22.5 10 26 10"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <line
            x1="6"
            y1="26"
            x2="26"
            y2="26"
            stroke="currentColor"
            strokeWidth="1.2"
            opacity="0.4"
          />
        </>
      )}
    </svg>
  );
}
