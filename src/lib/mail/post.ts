// Sends an .eml to /api/mail from the browser. On 5 Dec the live site was at times unreachable from
// one network (connection timeouts on every route), and some requests went unanswered (see PROGRESS).
// So a silent or unconnected request is sent once more. Safe to repeat: nothing is stored.

const TIMEOUT_MS = 35_000; // above the route's own 30 s limit
const PAUSE_MS = 1_500; // before trying a failed connection again

export async function postMail(
  file: Blob,
  options: {
    fetch?: (url: string, init?: RequestInit) => Promise<Response>;
    timeoutMs?: number;
    pauseMs?: number;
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
    const name = (e as { name?: unknown } | null)?.name;
    // fetch reports a connection that could not be made, or was dropped, as a TypeError.
    if (name === "TypeError")
      await new Promise((r) => setTimeout(r, options.pauseMs ?? PAUSE_MS));
    else if (name !== "TimeoutError") throw e;
    return once();
  }
}
