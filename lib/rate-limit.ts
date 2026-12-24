export const MAX_PER_WINDOW = 5;
export const WINDOW_MS = 10 * 60 * 1000;
/** Response header that tells the page how many drafts the visitor has left. */
export const LEFT_HEADER = "X-Drafts-Left";
const MAX_TRACKED = 5000;

type Result = { ok: true; left: number; refund: () => void } | { ok: false; minutes: number };

/**
 * Counts requests per visitor in this server's memory. Vercel can run several servers
 * or restart them, so this stops casual overuse but is not an exact global limit.
 */
export function createLimiter(max = MAX_PER_WINDOW, windowMs = WINDOW_MS) {
  const visits = new Map<string, number[]>();

  return function take(visitor: string, now = Date.now()): Result {
    const recent = (visits.get(visitor) ?? []).filter((time) => now - time < windowMs);
    if (recent.length >= max) {
      visits.set(visitor, recent);
      return { ok: false, minutes: Math.max(1, Math.ceil((recent[0] + windowMs - now) / 60_000)) };
    }

    if (visits.size >= MAX_TRACKED) {
      for (const [key, times] of visits) if (times.every((time) => now - time >= windowMs)) visits.delete(key);
      // Still full: forget the oldest visitor rather than grow without end
      if (visits.size >= MAX_TRACKED) visits.delete(visits.keys().next().value!);
    }
    visits.set(visitor, [...recent, now]);

    return {
      ok: true,
      left: max - recent.length - 1,
      refund: () => {
        const times = visits.get(visitor);
        const index = times?.indexOf(now) ?? -1;
        if (index >= 0) times!.splice(index, 1);
      },
    };
  };
}

/** Vercel sets x-forwarded-for itself, so visitors can't fake it there. */
export function visitorId(headers: Headers): string {
  const ip = headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  // One IPv6 connection owns a whole /64 block, so count the block as one visitor
  return ip.includes(":") && !ip.includes(".") ? ip.split(":").slice(0, 4).join(":") : ip;
}

export const waitText = (minutes: number) => `Try again in ${minutes} ${minutes === 1 ? "minute" : "minutes"}.`;
