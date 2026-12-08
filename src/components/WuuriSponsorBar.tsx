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
  plan: string;
  config: {
    directSponsorsEnabled: boolean;
    adsenseEnabled: boolean;
    adsenseClientId: string;
    adsenseSlotId: string;
  };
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
  onPlanResolved?: (plan: string, isPaidAdFree: boolean) => void;
}

const ADSENSE_CLIENT_RE = /^ca-pub-\d{10,20}$/;
const ADSENSE_SLOT_RE = /^\d{6,16}$/;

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

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

export function WuuriSponsorBar({
  category = "general",
  language = "all",
  hidden = false,
  className,
  onPlanResolved,
}: WuuriSponsorBarProps) {
  const { user, getFreshToken } = useAuth();
  const [match, setMatch] = React.useState<MonetizationMatchResponse | null>(
    null
  );
  const trackedImpressionsRef = React.useRef<Set<string>>(new Set());
  const adsenseContainerRef = React.useRef<HTMLDivElement | null>(null);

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
        if (onPlanResolved) {
          onPlanResolved(data.plan, data.isPaidAdFree);
        }
      } catch {
        // fail quietly so ad/sponsor outages never block workspace chat
      }
    };

    void loadMatch();
    return () => {
      cancelled = true;
    };
  }, [category, language, hidden, user, getFreshToken, onPlanResolved]);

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

  const shouldRenderAdsense = Boolean(
    !hidden &&
      match &&
      !match.isPaidAdFree &&
      !match.sponsor &&
      match.config.adsenseEnabled &&
      ADSENSE_CLIENT_RE.test(match.config.adsenseClientId) &&
      ADSENSE_SLOT_RE.test(match.config.adsenseSlotId)
  );

  React.useEffect(() => {
    if (!shouldRenderAdsense || !match) return;
    const clientId = match.config.adsenseClientId;
    if (!ADSENSE_CLIENT_RE.test(clientId)) return;

    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[data-wurie-adsense="true"]`
    );

    const pushAdSlot = () => {
      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch {
        // ignore AdSense slot push errors in local/blocked environments
      }
    };

    if (!existingScript) {
      const script = document.createElement("script");
      script.async = true;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        clientId
      )}`;
      script.crossOrigin = "anonymous";
      script.dataset.wurieAdsense = "true";
      script.onload = pushAdSlot;
      document.head.appendChild(script);
    } else {
      pushAdSlot();
    }
  }, [shouldRenderAdsense, match]);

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
          "rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-4 py-3 transition-colors",
          className
        )}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-mono font-medium text-[#6B7280] dark:text-[#7B8498]">
                Sponsored
              </span>
              <span className="text-[#CDD3E0] dark:text-white/15">·</span>
              <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                {match.sponsor.sponsorName}
              </span>
              <span className="text-[#CDD3E0] dark:text-white/15">·</span>
              <span className="text-[#6B7280] dark:text-[#7B8498]">
                Funds free Wuuri access
              </span>
            </div>
            <p className="mt-1 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] leading-snug">
              {match.sponsor.headline}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#4E5668] dark:text-[#9CA5B8] line-clamp-2">
              {match.sponsor.bodyText}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-3 pt-1 sm:pt-0">
            <Link
              to="/platform?tab=pricing#orange-money"
              className="text-[11px] font-medium text-[#6B7280] dark:text-[#7B8498] hover:text-[#0F1420] dark:hover:text-[#F4F6FA] whitespace-nowrap"
            >
              Go ad-free
            </Link>
            <a
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={handleTrackClick}
              className="inline-flex items-center gap-1 rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-[#FAFAFB] dark:bg-[#090A0E] px-3 py-1.5 text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF] hover:border-[#2836D8]/45 dark:hover:border-[#5B76FF]/45 transition-colors whitespace-nowrap"
            >
              <span>{match.sponsor.ctaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (shouldRenderAdsense) {
    return (
      <div
        ref={adsenseContainerRef}
        className={cn(
          "rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FFFFFF] dark:bg-[#11131A] px-4 py-3",
          className
        )}
      >
        <div className="mb-2 flex items-center justify-between text-[11px] text-[#6B7280] dark:text-[#7B8498]">
          <span className="font-mono">Sponsored · Supports Free Wuuri</span>
          <Link
            to="/platform?tab=pricing#orange-money"
            className="font-medium hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
          >
            Go ad-free
          </Link>
        </div>
        <ins
          className="adsbygoogle block min-h-[60px] w-full overflow-hidden"
          style={{ display: "block" }}
          data-ad-client={match.config.adsenseClientId}
          data-ad-slot={match.config.adsenseSlotId}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    );
  }

  return null;
}
