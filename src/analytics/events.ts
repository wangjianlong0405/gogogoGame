export type AnalyticsEventName =
  | "home_view"
  | "practice_clear"
  | "practice_hint_click"
  | "match_finish"
  | "spectate_stay_30s"
  | "onboarding_start"
  | "onboarding_finish"
  | "onboarding_skip"
  | "share_click"
  | "share_copy_success"
  | "share_qr_view";

export type AnalyticsEvent = {
  ts: number;
  event: AnalyticsEventName;
  props?: Record<string, string | number | boolean | null>;
};

const KEY = "gogogo-analytics-queue-v1";
const MAX_QUEUE = 500;

function readQueue(): AnalyticsEvent[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is AnalyticsEvent => {
      return (
        !!item &&
        typeof item === "object" &&
        typeof (item as { ts?: unknown }).ts === "number" &&
        typeof (item as { event?: unknown }).event === "string"
      );
    });
  } catch {
    return [];
  }
}

function writeQueue(queue: AnalyticsEvent[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(queue.slice(-MAX_QUEUE)));
  } catch {
    /* ignore */
  }
}

export function trackEvent(
  event: AnalyticsEventName,
  props?: AnalyticsEvent["props"]
): void {
  const queue = readQueue();
  queue.push({ ts: Date.now(), event, props });
  writeQueue(queue);
}

export function getAnalyticsQueue(): AnalyticsEvent[] {
  return readQueue();
}

export function clearAnalyticsQueue(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
