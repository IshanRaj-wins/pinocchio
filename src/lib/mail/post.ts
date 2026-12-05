// Sends an .eml to /api/mail from the browser. Right after some deploys, requests to the live route
// have gone unanswered while the same bytes answered at once on a later try (cause not found, see
// PROGRESS 5 Dec). So a silent request is cut off and sent once more. Safe to repeat: nothing is stored.

const TIMEOUT_MS = 35_000; // above the route's own 30 s limit

export async function postMail(
  file: Blob,
  options: {
    fetch?: (url: string, init?: RequestInit) => Promise<Response>;
    timeoutMs?: number;
  } = {},
): Promise<Response> {
  const send = options.fetch ?? ((url, init) => fetch(url, init));
  const once = () =>
    send("/api/mail", {
      method: "POST",
      headers: { "content-type": "message/rfc822" },
      body: file,
      signal: AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS),
    });
  try {
    return await once();
  } catch (e) {
    if ((e as { name?: unknown } | null)?.name !== "TimeoutError") throw e;
    return once();
  }
}
