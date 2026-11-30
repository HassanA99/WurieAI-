import * as React from "react";
import { CloudOff, RefreshCw, Wifi } from "lucide-react";
import { useOnlineStatus } from "@/src/hooks/usePWA";
import { listOfflineTurns, OFFLINE_QUEUE_EVENT } from "@/src/lib/offlineQueue";

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();
  const [queuedCount, setQueuedCount] = React.useState(0);

  React.useEffect(() => {
    listOfflineTurns().then((items) => setQueuedCount(items.length));
    const handleQueueUpdate = (ev: Event) => {
      const detail = (ev as CustomEvent<{ count?: number }>).detail;
      if (typeof detail?.count === "number") {
        setQueuedCount(detail.count);
      } else {
        listOfflineTurns().then((items) => setQueuedCount(items.length));
      }
    };
    window.addEventListener(OFFLINE_QUEUE_EVENT, handleQueueUpdate);
    return () => {
      window.removeEventListener(OFFLINE_QUEUE_EVENT, handleQueueUpdate);
    };
  }, []);

  if (isOnline && queuedCount === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2.5 rounded-xl border border-zinc-200 dark:border-white/15 bg-white/95 dark:bg-[#16161D]/95 px-3.5 py-2 text-xs shadow-lg backdrop-blur-md"
    >
      {!isOnline ? (
        <>
          <CloudOff className="h-4 w-4 shrink-0 text-amber-500" />
          <div>
            <p className="font-medium text-zinc-950 dark:text-white">
              Offline Field Mode
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {queuedCount > 0
                ? `${queuedCount} item${queuedCount > 1 ? "s" : ""} queued for sync`
                : "Prompts & voice notes will queue automatically"}
            </p>
          </div>
        </>
      ) : (
        <>
          <Wifi className="h-4 w-4 shrink-0 text-emerald-500" />
          <div className="flex items-center gap-2">
            <span className="font-medium text-zinc-900 dark:text-zinc-100">
              Back online · {queuedCount} queued
            </span>
            <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#45148E] dark:text-violet-400" />
          </div>
        </>
      )}
    </div>
  );
}
