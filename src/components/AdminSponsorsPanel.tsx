import * as React from "react";
import { ArrowUpRight, Pause, Play, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/src/components/ui/button";
import { useAuth } from "@/src/contexts/AuthContext";
import { cn } from "@/src/lib/utils";

interface MonetizationConfigDTO {
  directSponsorsEnabled: boolean;
  adsenseEnabled: boolean;
  adsenseClientId: string;
  adsenseSlotId: string;
}

interface SponsorCampaignDTO {
  id: string;
  sponsorName: string;
  headline: string;
  bodyText: string;
  ctaLabel: string;
  targetUrl: string;
  categoryTag: string;
  languageTag: string;
  active: boolean;
  priority: number;
  impressionsCount: number;
  clicksCount: number;
  createdAt: string;
}

const SPONSOR_CATEGORIES = [
  "general",
  "developer",
  "fintech",
  "telecom",
  "agritech",
  "logistics",
  "education",
] as const;

const SPONSOR_LANGUAGES = [
  "all",
  "English",
  "French",
  "Pular",
  "Susu",
  "Maninka",
] as const;

export function AdminSponsorsPanel() {
  const { getFreshToken } = useAuth();
  const [loading, setLoading] = React.useState(true);
  const [config, setConfig] = React.useState<MonetizationConfigDTO>({
    directSponsorsEnabled: true,
    adsenseEnabled: false,
    adsenseClientId: "",
    adsenseSlotId: "",
  });
  const [campaigns, setCampaigns] = React.useState<SponsorCampaignDTO[]>([]);
  const [savingConfig, setSavingConfig] = React.useState(false);

  // Create sponsor form state
  const [sponsorName, setSponsorName] = React.useState("");
  const [headline, setHeadline] = React.useState("");
  const [bodyText, setBodyText] = React.useState("");
  const [ctaLabel, setCtaLabel] = React.useState("Learn more");
  const [targetUrl, setTargetUrl] = React.useState("https://");
  const [categoryTag, setCategoryTag] = React.useState<string>("general");
  const [languageTag, setLanguageTag] = React.useState<string>("all");
  const [priority, setPriority] = React.useState<number>(10);
  const [creating, setCreating] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const loadSponsors = React.useCallback(async () => {
    setLoading(true);
    try {
      const token = await getFreshToken();
      if (!token) return;
      const res = await fetch("/api/admin/sponsors", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.config) setConfig(data.config);
      if (Array.isArray(data.campaigns)) setCampaigns(data.campaigns);
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
    }
  }, [getFreshToken]);

  React.useEffect(() => {
    void loadSponsors();
  }, [loadSponsors]);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/admin/sponsors/config", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(config),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to save ad configuration.");
      }
      setConfig(data.config);
      toast.success("Sponsored tier & AdSense settings updated");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save ad settings."
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch("/api/admin/sponsors", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          sponsorName,
          headline,
          bodyText,
          ctaLabel,
          targetUrl,
          categoryTag,
          languageTag,
          priority,
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to create partner campaign.");
      }
      setCampaigns((prev) => [data.campaign, ...prev]);
      setSponsorName("");
      setHeadline("");
      setBodyText("");
      setCtaLabel("Learn more");
      setTargetUrl("https://");
      toast.success(`Sponsor campaign "${data.campaign.sponsorName}" added`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to create sponsor."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (campaign: SponsorCampaignDTO) => {
    setBusyId(campaign.id);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/admin/sponsors/${campaign.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ active: !campaign.active }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to update campaign.");
      }
      setCampaigns((prev) =>
        prev.map((c) => (c.id === campaign.id ? data.campaign : c))
      );
      toast.success(
        `${campaign.sponsorName} ${data.campaign.active ? "activated" : "paused"}`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update campaign."
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteCampaign = async (id: string) => {
    setBusyId(id);
    try {
      const token = await getFreshToken();
      if (!token) throw new Error("Please sign in again.");
      const res = await fetch(`/api/admin/sponsors/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Unable to delete campaign.");
      }
      setCampaigns((prev) => prev.filter((c) => c.id !== id));
      toast.success("Sponsor campaign deleted");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete campaign."
      );
    } finally {
      setBusyId(null);
    }
  };

  const totalImpressions = campaigns.reduce(
    (sum, c) => sum + c.impressionsCount,
    0
  );
  const totalClicks = campaigns.reduce((sum, c) => sum + c.clicksCount, 0);

  return (
    <div className="rounded-3xl border border-[#CDD3E0] dark:border-white/10 bg-white dark:bg-[#11131A] p-6 sm:p-8 space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E3E6EE] dark:border-white/10 pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-[#2836D8] dark:text-[#5B76FF]">
            Free Tier Monetization
          </p>
          <h2 className="mt-1 font-display text-xl font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
            Partner Sponsors &amp; Google AdSense
          </h2>
          <p className="mt-1 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
            Serves text-only sponsored cards on Free Wuuri sessions only. Paid Growth &amp; Enterprise zero-retention tiers stay 100% ad-free.
          </p>
        </div>

        <div className="flex items-center gap-5 text-right font-mono text-xs tabular-nums">
          <div>
            <p className="text-[#6B7280] dark:text-[#7B8498]">Impressions</p>
            <p className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
              {totalImpressions.toLocaleString()}
            </p>
          </div>
          <div>
            <p className="text-[#6B7280] dark:text-[#7B8498]">Clicks</p>
            <p className="font-semibold text-[#2836D8] dark:text-[#5B76FF]">
              {totalClicks.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Global Ad Settings + AdSense Fallback */}
      <form
        onSubmit={handleSaveConfig}
        className="rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#0D0F16] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] cursor-pointer">
              <input
                type="checkbox"
                checked={config.directSponsorsEnabled}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    directSponsorsEnabled: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-[#2836D8] dark:accent-[#5B76FF]"
              />
              <span>Enable Direct Partner Sponsors</span>
            </label>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#0F1420] dark:text-[#F4F6FA] cursor-pointer">
              <input
                type="checkbox"
                checked={config.adsenseEnabled}
                onChange={(e) =>
                  setConfig({ ...config, adsenseEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-[#2836D8] dark:accent-[#5B76FF]"
              />
              <span>Enable Google AdSense Fallback</span>
            </label>
          </div>

          <Button
            type="submit"
            size="sm"
            variant="accent"
            disabled={savingConfig || loading}
          >
            {savingConfig ? "Saving..." : "Save Settings"}
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="adsense-client"
              className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
            >
              Google AdSense Client ID
            </label>
            <input
              id="adsense-client"
              type="text"
              value={config.adsenseClientId}
              onChange={(e) =>
                setConfig({ ...config, adsenseClientId: e.target.value })
              }
              placeholder="ca-pub-1234567890123456"
              className="mt-1.5 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="adsense-slot"
              className="block text-xs font-medium text-[#4E5668] dark:text-[#9CA5B8]"
            >
              Google AdSense Slot ID
            </label>
            <input
              id="adsense-slot"
              type="text"
              value={config.adsenseSlotId}
              onChange={(e) =>
                setConfig({ ...config, adsenseSlotId: e.target.value })
              }
              placeholder="9876543210"
              className="mt-1.5 w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
            />
          </div>
        </div>
      </form>

      {/* Add Direct Partner Sponsor */}
      <form
        onSubmit={handleCreateCampaign}
        className="rounded-2xl border border-[#E3E6EE] dark:border-white/10 bg-[#FAFAFB] dark:bg-[#0D0F16] p-5 space-y-4"
      >
        <h3 className="font-display text-sm font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
          New Direct Partner Campaign
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <input
            type="text"
            required
            value={sponsorName}
            onChange={(e) => setSponsorName(e.target.value)}
            placeholder="Sponsor name (2–60 chars)"
            className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
          />
          <input
            type="text"
            required
            value={headline}
            onChange={(e) => setHeadline(e.target.value)}
            placeholder="Headline (5–120 chars)"
            className="sm:col-span-2 rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
          />
        </div>

        <textarea
          rows={2}
          required
          value={bodyText}
          onChange={(e) => setBodyText(e.target.value)}
          placeholder="Concise description (10–280 chars)"
          className="w-full rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <input
            type="url"
            required
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://partner.example"
            className="sm:col-span-2 rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
          />
          <input
            type="text"
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="CTA Label"
            className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-3 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:border-[#2836D8] focus:outline-none"
          />
          <select
            aria-label="Sponsor category"
            value={categoryTag}
            onChange={(e) => setCategoryTag(e.target.value)}
            className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:outline-none"
          >
            {SPONSOR_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            aria-label="Sponsor language"
            value={languageTag}
            onChange={(e) => setLanguageTag(e.target.value)}
            className="rounded-xl border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2.5 py-2 text-xs text-[#0F1420] dark:text-[#F4F6FA] focus:outline-none"
          >
            {SPONSOR_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang === "all" ? "All languages" : lang}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#4E5668] dark:text-[#9CA5B8]">
            <span>Priority (lower renders first):</span>
            <input
              type="number"
              min={1}
              max={1000}
              value={priority}
              onChange={(e) => setPriority(Number(e.target.value) || 10)}
              className="w-20 rounded-lg border border-[#CDD3E0] dark:border-white/15 bg-white dark:bg-[#090A0E] px-2 py-1 font-mono text-xs text-[#0F1420] dark:text-[#F4F6FA]"
            />
          </div>

          <Button type="submit" size="sm" disabled={creating}>
            <Plus className="h-3.5 w-3.5" />
            <span>{creating ? "Adding..." : "Add Sponsor"}</span>
          </Button>
        </div>
      </form>

      {/* Campaign List */}
      <div className="divide-y divide-[#E3E6EE] dark:divide-white/10">
        {campaigns.map((c) => {
          const ctr =
            c.impressionsCount > 0
              ? ((c.clicksCount / c.impressionsCount) * 100).toFixed(2)
              : "0.00";
          return (
            <div
              key={c.id}
              className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-[#0F1420] dark:text-[#F4F6FA]">
                    {c.sponsorName}
                  </span>
                  <span className="text-[#7B8498]">·</span>
                  <span
                    className={cn(
                      "font-mono text-[11px]",
                      c.active
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-[#6B7280] dark:text-[#7B8498]"
                    )}
                  >
                    {c.active ? "Active" : "Paused"}
                  </span>
                  <span className="text-[#7B8498]">·</span>
                  <span className="font-mono text-[11px] text-[#6B7280] dark:text-[#7B8498]">
                    {c.categoryTag} / {c.languageTag} · P{c.priority}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#1E2538] dark:text-[#E5E7EB]">
                  {c.headline}
                </p>
                <a
                  href={c.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-0.5 inline-flex items-center gap-1 font-mono text-[11px] text-[#2836D8] dark:text-[#5B76FF] hover:underline"
                >
                  <span className="truncate max-w-xs">{c.targetUrl}</span>
                  <ArrowUpRight className="h-3 w-3 shrink-0" />
                </a>
              </div>

              <div className="flex flex-wrap items-center gap-4 shrink-0">
                <div className="font-mono text-[11px] text-[#4E5668] dark:text-[#9CA5B8] tabular-nums">
                  {c.impressionsCount.toLocaleString()} imp ·{" "}
                  {c.clicksCount.toLocaleString()} clicks · {ctr}% CTR
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busyId === c.id}
                    onClick={() => void handleToggleActive(c)}
                  >
                    {c.active ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>Activate</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busyId === c.id}
                    onClick={() => void handleDeleteCampaign(c.id)}
                    aria-label={`Delete ${c.sponsorName}`}
                    className="text-rose-600 dark:text-rose-400 hover:border-rose-500/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
