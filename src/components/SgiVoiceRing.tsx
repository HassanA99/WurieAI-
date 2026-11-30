import * as React from "react";
import { motion } from "motion/react";

interface SgiVoiceRingProps {
  phase: "idle" | "listening" | "thinking" | "speaking";
  level: number; // normalized 0..1 from Web Audio AnalyserNode
  size?: number;
}

export function SgiVoiceRing({
  phase,
  level,
  size = 44,
}: SgiVoiceRingProps) {
  const clamped = Math.max(0, Math.min(1, level));
  const outerScale =
    phase === "listening"
      ? 1 + clamped * 0.34
      : phase === "speaking"
      ? 1.12
      : 1;
  const coreScale =
    phase === "listening"
      ? 0.92 + clamped * 0.38
      : phase === "thinking"
      ? 1.04
      : 1;

  return (
    <div
      style={{ width: size, height: size }}
      className="relative inline-flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      {/* Reactive outer resonance halo (compositor transform + opacity only) */}
      <motion.div
        animate={{
          scale:
            phase === "speaking"
              ? [1, 1.24, 1]
              : phase === "thinking"
              ? [0.96, 1.08, 0.96]
              : outerScale,
          opacity:
            phase === "listening"
              ? 0.28 + clamped * 0.48
              : phase === "speaking"
              ? [0.25, 0.55, 0.25]
              : 0.25,
        }}
        transition={
          phase === "listening"
            ? { duration: 0.08, ease: "linear" }
            : { duration: 1.4, repeat: Infinity, ease: "easeInOut" }
        }
        className="absolute inset-0 rounded-full border border-[#45148E]/60 dark:border-violet-400/60 bg-[#45148E]/10 dark:bg-violet-500/15"
      />

      {/* Concentric harmonic SVG orbit */}
      <motion.svg
        viewBox="0 0 40 40"
        className="h-full w-full"
        animate={{ rotate: phase === "thinking" ? 360 : 0 }}
        transition={
          phase === "thinking"
            ? { duration: 2.2, repeat: Infinity, ease: "linear" }
            : { duration: 0.4 }
        }
      >
        <circle
          cx="20"
          cy="20"
          r="15"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray={phase === "thinking" ? "16 8" : "none"}
          className="text-[#45148E]/45 dark:text-violet-400/45"
        />
        <motion.circle
          cx="20"
          cy="20"
          r="7.5"
          animate={{ scale: coreScale }}
          transition={
            phase === "listening"
              ? { duration: 0.07, ease: "linear" }
              : { duration: 0.6, ease: "easeInOut" }
          }
          style={{ transformOrigin: "20px 20px" }}
          className="fill-[#45148E] dark:fill-violet-400"
        />
        <circle cx="20" cy="20" r="2.2" className="fill-white dark:fill-[#09090D]" />
      </motion.svg>
    </div>
  );
}
