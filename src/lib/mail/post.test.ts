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

  it("does not repeat a request that failed outright", async () => {
    let calls = 0;
    await expect(
      postMail(FILE, {
        fetch: async () => {
          calls++;
          throw new TypeError("offline");
        },
        timeoutMs: 20,
      }),
    ).rejects.toThrow("offline");
    expect(calls).toBe(1);
  });
});
