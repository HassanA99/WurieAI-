import {
  claimDueAgentSchedules,
  getWhatsappLinkByUserUid,
  markAgentScheduleResult,
  upsertUserChatExchange,
} from "../src/db/repository.ts";
import { runWuuriMultiAgent } from "./agents.ts";

export interface ScheduleExecutionResult {
  scheduleId: string;
  runId: string;
  status: string;
  webhookStatus: string;
  syncedToWhatsapp: boolean;
  totalLatencyMs: number;
  reportTitle: string;
  fullText: string;
}

export async function executeAgentSchedule(schedule: {
  id: string;
  userUid: string;
  name: string;
  goal: string;
  language: string;
  deliverWhatsapp: boolean;
  useWebSearch: boolean;
}): Promise<ScheduleExecutionResult> {
  try {
    const result = await runWuuriMultiAgent({
      goal: schedule.goal,
      languageHint: schedule.language || "Auto",
      channel: schedule.deliverWhatsapp ? "whatsapp" : "web",
      userUid: schedule.userUid,
      useWebSearch: schedule.useWebSearch,
    });

    let syncedToWhatsapp = false;
    if (schedule.deliverWhatsapp) {
      const waLink = await getWhatsappLinkByUserUid(schedule.userUid);
      if (waLink && waLink.activeSessionId) {
        await upsertUserChatExchange({
          sessionId: waLink.activeSessionId,
          userUid: schedule.userUid,
          language: result.detectedLanguage || schedule.language || "Auto",
          modelId: "wuuri-multi-agent",
          channel: "whatsapp",
          userPrompt: `[Scheduled Briefing: ${schedule.name}] ${schedule.goal}`,
          assistantReply: result.fullText,
          model: "wuuri-multi-agent",
          latencyMs: result.totalLatencyMs,
          tokensUsed: result.promptTokens + result.completionTokens,
        });
        syncedToWhatsapp = true;
      }
    }

    const finalStatus =
      result.webhookStatus === "delivered"
        ? "delivered"
        : syncedToWhatsapp
        ? "synced_wa"
        : "completed";

    await markAgentScheduleResult(schedule.id, finalStatus);

    return {
      scheduleId: schedule.id,
      runId: result.runId,
      status: finalStatus,
      webhookStatus: result.webhookStatus,
      syncedToWhatsapp,
      totalLatencyMs: result.totalLatencyMs,
      reportTitle: result.reportTitle,
      fullText: result.fullText,
    };
  } catch (err) {
    await markAgentScheduleResult(schedule.id, "failed").catch(() => {});
    throw err;
  }
}

let schedulerTimer: NodeJS.Timeout | null = null;
let schedulerBusy = false;

export function startAgentScheduler() {
  if (schedulerTimer) return;

  const tick = async () => {
    if (schedulerBusy) return;
    schedulerBusy = true;
    try {
      const due = await claimDueAgentSchedules(3);
      for (const sched of due) {
        try {
          await executeAgentSchedule(sched);
        } catch (err) {
          console.error(
            `[AgentScheduler] Schedule ${sched.id} failed:`,
            err instanceof Error ? err.message : String(err)
          );
        }
      }
    } catch (err) {
      console.warn(
        "[AgentScheduler] Poll skipped:",
        err instanceof Error ? err.message : String(err)
      );
    } finally {
      schedulerBusy = false;
    }
  };

  schedulerTimer = setInterval(() => {
    void tick();
  }, 60_000);
  if (typeof schedulerTimer.unref === "function") {
    schedulerTimer.unref();
  }
}
