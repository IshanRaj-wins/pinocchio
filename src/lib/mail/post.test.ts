import { describe, expect, it } from "vitest";
import { postMail } from "./post";

const FILE = new Blob(["From: a@b.example\r\n\r\nhi\r\n"]);

/** A server that never answers: settles only when the request is aborted. */
const silent = (init?: RequestInit) =>
  new Promise<Response>((_, reject) => {
    init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason));
  });

describe("postMail", () => {
  it("returns the first reply without asking again", async () => {
    let calls = 0;
    const res = await postMail(FILE, {
      fetch: async () => {
        calls++;
        return new Response("ok");
      },
      timeoutMs: 1_000,
    });
    expect(await res.text()).toBe("ok");
    expect(calls).toBe(1);
  });

  it("asks once more when the first request gets no answer", async () => {
    let calls = 0;
    const res = await postMail(FILE, {
      fetch: (_url, init) =>
        ++calls === 1 ? silent(init) : Promise.resolve(new Response("late")),
      timeoutMs: 20,
    });
    expect(await res.text()).toBe("late");
    expect(calls).toBe(2);
  });

  it("gives up after the second silence with a TimeoutError", async () => {
    let calls = 0;
    await expect(
      postMail(FILE, {
        fetch: (_url, init) => {
          calls++;
          return silent(init);
        },
        timeoutMs: 20,
      }),
    ).rejects.toMatchObject({ name: "TimeoutError" });
    expect(calls).toBe(2);
  });

  it("asks once more when the connection fails", async () => {
    let calls = 0;
    const res = await postMail(FILE, {
      fetch: async () => {
        if (++calls === 1) throw new TypeError("Failed to fetch");
        return new Response("second try");
      },
      timeoutMs: 1_000,
      pauseMs: 1,
    });
    expect(await res.text()).toBe("second try");
    expect(calls).toBe(2);
  });

  it("gives up after the second failed connection", async () => {
    let calls = 0;
    await expect(
      postMail(FILE, {
        fetch: async () => {
          calls++;
          throw new TypeError("Failed to fetch");
        },
        pauseMs: 1,
      }),
    ).rejects.toThrow("Failed to fetch");
    expect(calls).toBe(2);
  });

  it("does not repeat a request that was cancelled", async () => {
    let calls = 0;
    await expect(
      postMail(FILE, {
        fetch: async () => {
          calls++;
          throw new DOMException("cancelled", "AbortError");
        },
        pauseMs: 1,
      }),
    ).rejects.toMatchObject({ name: "AbortError" });
    expect(calls).toBe(1);
  });
});
