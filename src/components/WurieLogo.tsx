import * as React from "react";
import { cn } from "@/src/lib/utils";

interface WurieLogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
}

export function WurieLogo({
  className,
  showWordmark = true,
  size = "md",
}: WurieLogoProps) {
  const iconDimensions =
    size === "xl"
      ? "h-16 w-16 rounded-2xl"
      : size === "lg"
      ? "h-12 w-12 rounded-xl"
      : size === "sm"
      ? "h-7 w-7 rounded-md"
      : "h-8 w-8 rounded-lg";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 whitespace-nowrap shrink-0",
        className
      )}
    >
      <span
        className={cn(
          "relative inline-flex shrink-0 overflow-hidden bg-white ring-1 ring-[#CDD3E0] dark:ring-white/20 shadow-xs",
          iconDimensions
        )}
      >
        <img
          src="/assets/aistudio/FB_IMG_1795201146067__1__ea8bfb31.jpg"
          alt="WurieAI Crest"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center origin-[50%_59%] scale-[1.34]"
        />
      </span>
      {showWordmark && (
        <span className="font-display text-lg font-semibold tracking-tight text-[#0F1420] dark:text-[#F4F6FA]">
          wurie<span className="text-[#2836D8] dark:text-[#5B76FF]">.ai</span>
        </span>
      )}
    </span>
  );
}
