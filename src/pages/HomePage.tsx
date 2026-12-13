import * as React from "react";
import { BenchmarkSection } from "@/src/components/BenchmarkSection";
import { BentoShowcaseSection } from "@/src/features/home/BentoShowcaseSection";
import { FaqSection } from "@/src/features/home/FaqSection";
import { FounderAndSuiteSection } from "@/src/features/home/FounderAndSuiteSection";
import { HeroSection } from "@/src/features/home/HeroSection";

export function HomePage() {
  return (
    <div className="min-h-screen bg-[#FAFAFB] text-[#0F1420] dark:bg-[#090A0E] dark:text-[#F4F6FA]">
      <HeroSection />
      <BentoShowcaseSection />
      <BenchmarkSection />
      <FounderAndSuiteSection />
      <FaqSection />
    </div>
  );
}
