import * as React from "react";
import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface MatchedSponsor {
  id: string;
  sponsorName: string;
  headline: string;
  bodyText: string;
  ctaLabel: string;
  targetUrl: string;
  categoryTag: string;
  languageTag: string;
}

interface MonetizationMatchResponse {
  isPaidAdFree: boolean;
  sponsor: MatchedSponsor | null;
}

interface WuuriSponsorBarProps {
  category?:
    | "general"
    | "developer"
    | "fintech"
    | "telecom"
    | "agritech"
    | "logistics"
    | "education";
  language?: string;
  hidden?: boolean;
  className?: string;
  onEntitlementResolved?: (isPaidAdFree: boolean) => void;
}

function safeExternalHref(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function PixelMascot({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("w-7 h-7", className)}
      aria-hidden="true"
    >
      {/* 8-bit retro pixel mascot inspired by Freebuff */}
      {/* Antennae */}
      <rect x="7" y="2" width="2" height="3" fill="#22C55E" rx="0.5" />
      <rect x="15" y="2" width="2" height="3" fill="#22C55E" rx="0.5" />
      {/* Head */}
      <rect x="4" y="5" width="16" height="13" rx="3" fill="#22C55E" />
      {/* Face screen inset */}
      <rect x="6" y="7" width="12" height="9" rx="1.5" fill="#16A34A" />
      {/* Eyes */}
      <rect x="7.5" y="8.5" width="2.5" height="3" rx="0.5" fill="#FFFFFF" />
      <rect x="14" y="8.5" width="2.5" height="3" rx="0.5" fill="#FFFFFF" />
      <rect x="8.5" y="9.5" width="1.5" height="1.5" fill="#0F172A" />
      <rect x="14.5" y="9.5" width="1.5" height="1.5" fill="#0F172A" />
      {/* Cute expression mouth */}
      <rect x="10" y="13" width="4" height="1" rx="0.5" fill="#0F172A" />
      {/* Cheeks */}
      <rect x="6.5" y="12" width="1.5" height="1" fill="#86EFAC" />
      <rect x="16" y="12" width="1.5" height="1" fill="#86EFAC" />
      {/* Feet */}
      <rect x="7" y="18" width="3" height="2" rx="0.5" fill="#15803D" />
      <rect x="14" y="18" width="3" height="2" rx="0.5" fill="#15803D" />
    </svg>
  );
}

export function WuuriSponsorBar({
  category = "general",
  language = "all",
  hidden = false,
  className,
  onEntitlementResolved,
}: WuuriSponsorBarProps) {
  const { user, getFreshToken } = useAuth();
  const [match, setMatch] = React.useState<MonetizationMatchResponse | null>(null);
  const trackedImpressionsRef = React.useRef<Set<string>>(new Set());

  React.useEffect(() => {
    if (hidden) return;
    let cancelled = false;

    const loadMatch = async () => {
      try {
        const headers: Record<string, string> = {};
        if (user) {
          const token = await getFreshToken();
          if (token) headers.Authorization = `Bearer ${token}`;
        }
        const params = new URLSearchParams({
          category,
          language: language || "all",
        });
        const res = await fetch(`/api/sponsors/match?${params.toString()}`, {
          headers,
        });
        if (!res.ok || cancelled) return;
        const data = (await res.json()) as MonetizationMatchResponse;
        if (cancelled) return;
        setMatch(data);
        if (onEntitlementResolved) {
          onEntitlementResolved(data.isPaidAdFree);
        }
      } catch {
        // fail quietly so ad/sponsor outages never block workspace chat
      }
    };

    void loadMatch();
    return () => {
      cancelled = true;
    };
  }, [category, language, hidden, user, getFreshToken, onEntitlementResolved]);

  React.useEffect(() => {
    if (hidden || !match || match.isPaidAdFree || !match.sponsor) return;
    const campaignId = match.sponsor.id;
    if (trackedImpressionsRef.current.has(campaignId)) return;
    trackedImpressionsRef.current.add(campaignId);

    void fetch("/api/sponsors/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ campaignId, event: "impression" }),
    }).catch(() => {});
  }, [match, hidden]);

  if (hidden || !match || match.isPaidAdFree) {
    return null;
  }

  if (match.sponsor) {
    const safeUrl = safeExternalHref(match.sponsor.targetUrl);
    if (!safeUrl) return null;

    const handleTrackClick = () => {
      void fetch("/api/sponsors/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaignId: match.sponsor!.id,
          event: "click",
        }),
        keepalive: true,
      }).catch(() => {});
    };

    return (
      <div
        className={cn(
          "relative rounded-2xl border border-[#D8DCE6] dark:border-[#272B38] bg-[#FFFFFF] dark:bg-[#14161F] pt-4 pb-3.5 px-4 shadow-xs transition-colors",
          className
        )}
      >
        {/* Cute retro pixel mascot peeking over the top border like Freebuff */}
        <div className="absolute -top-3.5 left-4 flex items-center justify-center">
          <div className="rounded-lg bg-[#F3F5F9] dark:bg-[#0E1017] p-1 border border-[#D8DCE6] dark:border-[#272B38] shadow-xs">
            <PixelMascot />
          </div>
        </div>

        {/* Freebuff-style inline sponsor card body */}
        <div className="mt-1 flex flex-col gap-1.5 text-xs">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              {match.sponsor.headline}
            </span>
            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#E8ECF4] text-[#4E5668] dark:bg-white/10 dark:text-[#9CA5B8]">
              Ad
            </span>
          </div>

          <p className="text-[#4E5668] dark:text-[#9CA5B8] leading-relaxed">
            {match.sponsor.bodyText}{" "}
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={handleTrackClick}
              className="inline-flex items-center gap-0.5 font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:underline underline-offset-2 ml-1 cursor-pointer"
            >
              <span>{match.sponsor.ctaLabel}</span>
              <ArrowUpRight className="h-3 w-3 inline-block shrink-0" />
            </a>
          </p>
        </div>

        {/* Quiet unboxed footer */}
        <div className="mt-2.5 flex items-center justify-between border-t border-[#EEF1F6] dark:border-white/5 pt-2 text-[10px] text-[#7B8498]">
          <span className="truncate max-w-[240px]">
            {match.sponsor.sponsorName} · Keeps Wuuri free
          </span>
          <Link
            to="/upgrade"
            className="font-medium text-[#2836D8] dark:text-[#5B76FF] hover:underline shrink-0"
          >
            Go sponsor-free
          </Link>
        </div>
      </div>
    );
  }

  return null;
}
