const PROBE_MS = 1500;

/**
 * Some networks silently drop a connection while someone is typing. The browser then waits
 * about 10 seconds before it notices, and a retry would reuse the same dead connection.
 * So check it with a tiny request first. Browsers keep separate connections for requests
 * without credentials, which gives us a fresh one if the check gets no answer.
 * The real request is only ever sent once, so it never uses up two drafts.
 */
export async function send(url: string, init: RequestInit, request: typeof fetch = fetch, probeMs = PROBE_MS): Promise<Response> {
  let credentials: RequestCredentials = "same-origin";
  try {
    await request("/icon.svg", { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(probeMs) });
  } catch {
    credentials = "omit"; // The API doesn't use cookies
  }
  return request(url, { ...init, credentials });
}
