import * as React from "react";
import { Link } from "react-router-dom";
import { WurieLogo } from "@/src/components/WurieLogo";
import { PWAInstallButton } from "@/src/components/PWAInstallButton";

interface FooterProps {
  onOpenPilot: () => void;
}

export function Footer({ onOpenPilot }: FooterProps) {
  return (
    <footer className="border-t border-[#E3E6EE] dark:border-white/10 bg-[#F3F4F8] dark:bg-[#0D0F16]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <WurieLogo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
              Voice tools, Adlam and N&apos;Ko scripts, and paper-to-JSON software built in Conakry by WurieGroup.
            </p>
            <p className="mt-4 text-xs text-[#6B7280] dark:text-[#7B8498]">
              wurieai.com · lab@wurieai.com
            </p>
            <div className="mt-4">
              <PWAInstallButton variant="compact" />
            </div>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wide text-[#0F1420] dark:text-[#F4F6FA]">
              Products
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
              <li>
                <Link
                  to="/wuuri"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  Wuuri Workspace
                </Link>
              </li>
              <li>
                <Link
                  to="/models"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  Model Families
                </Link>
              </li>
              <li>
                <Link
                  to="/apps"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  Field Tools
                </Link>
              </li>
              <li>
                <Link
                  to="/apps#sandboxes"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  Live Sandboxes
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold tracking-wide text-[#0F1420] dark:text-[#F4F6FA]">
              Developers
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
              <li>
                <Link
                  to="/platform#api-docs"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  API Quickstart
                </Link>
              </li>
              <li>
                <Link
                  to="/platform#keys"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  API Keys &amp; Usage
                </Link>
              </li>
              <li>
                <Link
                  to="/platform#pricing"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  Hosting &amp; GNF Packs
                </Link>
              </li>
              <li>
                <Link
                  to="/platform#work-agents"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  Team Workflows
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-xs font-semibold tracking-wide text-[#0F1420] dark:text-[#F4F6FA]">
              Company
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#4E5668] dark:text-[#9CA5B8]">
              <li>
                <Link
                  to="/research"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  Research Notes
                </Link>
              </li>
              <li>
                <Link
                  to="/about"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  About WurieGroup
                </Link>
              </li>
              <li>
                <Link
                  to="/admin"
                  className="hover:text-[#0F1420] dark:hover:text-[#F4F6FA] transition-colors"
                >
                  Founder Desk
                </Link>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPilot}
                  className="text-left hover:text-[#2836D8] dark:hover:text-[#5B76FF] transition-colors cursor-pointer"
                >
                  Request Pilot
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#CDD3E0] dark:border-white/10 pt-6 text-xs text-[#6B7280] dark:text-[#7B8498] sm:flex-row sm:items-center">
          <p>
            © 2026 WurieAI · Built by{" "}
            <span className="font-medium text-[#0F1420] dark:text-[#F4F6FA]">
              WurieGroup SAS
            </span>{" "}
            in Conakry.
          </p>
          <p>Pular Adlam · Maninka N&apos;Ko · Susu · Krio · French · English</p>
        </div>
      </div>
    </footer>
  );
}
