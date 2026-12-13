import * as React from "react";
import { motion } from "motion/react";
import { WhatsappChannelPanel } from "@/src/components/WhatsappChannelPanel";
import { KnowledgeBasePanel } from "@/src/components/KnowledgeBasePanel";
import { cn } from "@/src/lib/utils";
import {
  PLATFORM_TABS,
  type PlatformPageProps,
} from "@/src/features/platform/platformTypes";
import { usePlatformConsole } from "@/src/features/platform/usePlatformConsole";
import { QuickstartTab } from "@/src/features/platform/QuickstartTab";
import { KeysAndUsageTab } from "@/src/features/platform/KeysAndUsageTab";
import { PricingAndInfraTab } from "@/src/features/platform/PricingAndInfraTab";
import { WorkAgentsTab } from "@/src/features/platform/WorkAgentsTab";
import { OrganizationsTab } from "@/src/features/platform/OrganizationsTab";

export function PlatformPage({ onOpenPilot }: PlatformPageProps) {
  const c = usePlatformConsole(onOpenPilot);

  return (
    <div>
      <section className="border-b border-[#CDD3E0] dark:border-white/10">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <p className="text-xs font-semibold text-[#2836D8] dark:text-[#5B76FF]">
            Developer Platform · Wurie Token Factory
          </p>
          <h1 className="mt-3 max-w-3xl text-balance font-display text-3xl font-medium tracking-tight text-[#0F1420] dark:text-[#F4F6FA] sm:text-5xl leading-[1.08]">
            One workspace API for speech, scripts, document parsing, and private clusters
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4E5668] dark:text-[#9CA5B8]">
            Point your existing SDK to{" "}
            <code className="font-mono text-sm text-[#0F1420] dark:text-[#F4F6FA]">
              https://api.wurieai.com/v1
            </code>{" "}
            for zero-retention inference, script transliteration, and document
            extraction, or deploy air-gapped containers on-site.
          </p>

          <div
            role="tablist"
            aria-label="Developer Platform Sections"
            className="mt-8 inline-flex flex-wrap gap-1 rounded-2xl border border-[#CDD3E0] dark:border-white/10 bg-[#F3F4F8]/70 dark:bg-[#11131A] p-1"
          >
            {PLATFORM_TABS.map((tab) => {
              const isActive = c.activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => c.setActiveTab(tab.id)}
                  className={cn(
                    "relative rounded-xl px-4 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer",
                    isActive
                      ? "text-[#0F1420] dark:text-[#F4F6FA] font-semibold"
                      : "text-[#4E5668] dark:text-[#9CA5B8] hover:text-[#0F1420] dark:hover:text-[#F4F6FA]"
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="platform-tab-active"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 rounded-xl bg-white dark:bg-[#1A1E2B] shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {c.activeTab === "quickstart" && (
        <QuickstartTab
          endpoint={c.endpoint}
          onSelectEndpoint={c.setEndpoint}
          lang={c.lang}
          onSelectLang={c.setLang}
          code={c.code}
          copied={c.copied}
          onCopy={() => void c.handleCopy()}
          newlyMintedSecret={c.newlyMintedSecret}
          onOpenKeysTab={() => c.setActiveTab("keys")}
        />
      )}

      {c.activeTab === "knowledge" && (
        <section
          id="knowledge-bases"
          className="border-b border-[#CDD3E0] dark:border-white/10"
        >
          <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <KnowledgeBasePanel />
          </div>
        </section>
      )}

      {c.activeTab === "keys" && (
        <KeysAndUsageTab
          user={c.user}
          signingIn={c.signingIn}
          onSignIn={c.signInWithGoogle}
          keys={c.keys}
          usage={c.usage}
          workersHealth={c.workersHealth}
          loadingConsole={c.loadingConsole}
          onRefresh={() => void c.loadDeveloperConsole()}
          newKeyLabel={c.newKeyLabel}
          onNewKeyLabelChange={c.setNewKeyLabel}
          newKeyScopes={c.newKeyScopes}
          onToggleScope={c.handleToggleKeyScope}
          creatingKey={c.creatingKey}
          onCreateKey={c.handleCreateKey}
          newlyMintedSecret={c.newlyMintedSecret}
          testingGateway={c.testingGateway}
          onRunGatewayTest={() => void c.handleRunGatewayTest()}
          gatewayTestOutput={c.gatewayTestOutput}
          onRevokeKey={(id) => void c.handleRevokeKey(id)}
        />
      )}

      {c.activeTab === "whatsapp" && <WhatsappChannelPanel />}

      {c.activeTab === "pricing" && (
        <PricingAndInfraTab
          usage={c.usage}
          switchingPlan={c.switchingPlan}
          onSelectPlan={(tierId) => void c.handleSelectPlan(tierId)}
          onCredited={() => void c.loadDeveloperConsole()}
          onOpenPilot={onOpenPilot}
        />
      )}

      {c.activeTab === "agents" && (
        <WorkAgentsTab
          user={c.user}
          signingIn={c.signingIn}
          onSignIn={c.signInWithGoogle}
          loadingConsole={c.loadingConsole}
          onRefresh={() => void c.loadDeveloperConsole()}
          workflows={c.workflows}
          agentRuns={c.agentRuns}
          wfName={c.wfName}
          onWfNameChange={c.setWfName}
          wfChannel={c.wfChannel}
          onWfChannelChange={c.setWfChannel}
          wfWebhookUrl={c.wfWebhookUrl}
          onWfWebhookUrlChange={c.setWfWebhookUrl}
          creatingWf={c.creatingWf}
          onCreateWorkflow={c.handleCreateWorkflow}
          newSigningSecret={c.newSigningSecret}
          onToggleWorkflow={(wf) => void c.handleToggleWorkflow(wf)}
          onDeleteWorkflow={(id) => void c.handleDeleteWorkflow(id)}
          agentTestGoal={c.agentTestGoal}
          onAgentTestGoalChange={c.setAgentTestGoal}
          runningAgentTest={c.runningAgentTest}
          onRunAgentTest={c.handleRunAgentTest}
          agentTestOutput={c.agentTestOutput}
          schedules={c.schedules}
          orgs={c.orgs}
          schedName={c.schedName}
          onSchedNameChange={c.setSchedName}
          schedCadence={c.schedCadence}
          onSchedCadenceChange={c.setSchedCadence}
          schedHourUtc={c.schedHourUtc}
          onSchedHourUtcChange={c.setSchedHourUtc}
          schedLang={c.schedLang}
          onSchedLangChange={c.setSchedLang}
          schedOrgId={c.schedOrgId}
          onSchedOrgIdChange={c.setSchedOrgId}
          schedGoal={c.schedGoal}
          onSchedGoalChange={c.setSchedGoal}
          schedWhatsapp={c.schedWhatsapp}
          onSchedWhatsappChange={c.setSchedWhatsapp}
          schedWebSearch={c.schedWebSearch}
          onSchedWebSearchChange={c.setSchedWebSearch}
          creatingSchedule={c.creatingSchedule}
          onCreateSchedule={c.handleCreateSchedule}
          runningScheduleId={c.runningScheduleId}
          onRunScheduleNow={(s) => void c.handleRunScheduleNow(s)}
          onToggleSchedule={(s) => void c.handleToggleSchedule(s)}
          onDeleteSchedule={(id) => void c.handleDeleteSchedule(id)}
        />
      )}

      {c.activeTab === "orgs" && (
        <OrganizationsTab
          user={c.user}
          signingIn={c.signingIn}
          onSignIn={c.signInWithGoogle}
          loadingConsole={c.loadingConsole}
          onRefresh={() => void c.loadDeveloperConsole()}
          newOrgName={c.newOrgName}
          onNewOrgNameChange={c.setNewOrgName}
          creatingOrg={c.creatingOrg}
          onCreateOrganization={c.handleCreateOrganization}
          orgs={c.orgs}
          inviteEmails={c.inviteEmails}
          onInviteEmailChange={(orgId, val) =>
            c.setInviteEmails((prev) => ({ ...prev, [orgId]: val }))
          }
          inviteRoles={c.inviteRoles}
          onInviteRoleChange={(orgId, role) =>
            c.setInviteRoles((prev) => ({ ...prev, [orgId]: role }))
          }
          invitingOrgId={c.invitingOrgId}
          onInviteMember={(orgId, e) => void c.handleInviteMember(orgId, e)}
          onChangeMemberRole={(orgId, memberId, role) =>
            void c.handleChangeMemberRole(orgId, memberId, role)
          }
          onRemoveMember={(orgId, memberId) =>
            void c.handleRemoveMember(orgId, memberId)
          }
        />
      )}
    </div>
  );
}
