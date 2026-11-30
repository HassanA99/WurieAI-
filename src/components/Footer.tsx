import * as React from "react";
import { Link } from "react-router-dom";
import { WurieLogo } from "@/src/components/WurieLogo";
import { PWAInstallButton } from "@/src/components/PWAInstallButton";

interface FooterProps {
  onOpenPilot: () => void;
}

export function Footer({ onOpenPilot }: FooterProps) {
  return (
    <footer className="border-t border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-[#09090D]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <WurieLogo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-zinc-600 dark:text-[#A1A1AA]">
              Frontier reasoning, software engineering, multimodal voice and
              vision, and autonomous agents—engineered for open capability and
              private infrastructure.
            </p>
            <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
              wurieai.com · lab@wurieai.com
            </p>
            <div className="mt-4">
              <PWAInstallButton variant="compact" />
            </div>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-950 dark:text-[#FAFAFA]">
              Products
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-zinc-600 dark:text-[#A1A1AA]">
              <li>
                <Link
                  to="/wuuri"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  Wuuri Workspace
                </Link>
              </li>
              <li>
                <Link
                  to="/models"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  Models
                </Link>
              </li>
              <li>
                <Link
                  to="/apps"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  Vertical Solutions
                </Link>
              </li>
              <li>
                <Link
                  to="/apps#sandboxes"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  Live Sandboxes
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-950 dark:text-[#FAFAFA]">
              Developers
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-zinc-600 dark:text-[#A1A1AA]">
              <li>
                <Link
                  to="/platform#api-docs"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  API Quickstart
                </Link>
              </li>
              <li>
                <Link
                  to="/platform#keys"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  API Keys & Telemetry
                </Link>
              </li>
              <li>
                <Link
                  to="/platform#pricing"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  Pricing & Quotas
                </Link>
              </li>
              <li>
                <Link
                  to="/platform#work-agents"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  Work Agents
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wide text-zinc-950 dark:text-[#FAFAFA]">
              Company
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-zinc-600 dark:text-[#A1A1AA]">
              <li>
                <Link
                  to="/research"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  System Cards
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  About & Pilots
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="hover:text-zinc-950 dark:hover:text-[#FAFAFA] transition-colors"
                >
                  Founder Console
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPilot}
                  className="text-left hover:text-[#45148E] dark:hover:text-violet-400 transition-colors cursor-pointer"
                >
                  Request Pilot
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-zinc-200 dark:border-white/10 pt-6 text-xs text-zinc-500 dark:text-zinc-400 sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} WurieAI · A{" "}
            <span className="font-medium text-zinc-700 dark:text-zinc-300">
              WurieGroup
            </span>{" "}
            company. All rights reserved.
          </p>
          <p>General Intelligence · Voice · Vision · Agents</p>
        </div>
      </div>
    </footer>
  );
}
