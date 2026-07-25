import { beforeEach, describe, expect, it } from "vitest";

import {
  guardAIRequest,
  resetAIRequestGuardForTests,
} from "@/infrastructure/ai/request-guard";

describe("AI request guard", () => {
  beforeEach(resetAIRequestGuardForTests);

  it("rejects cross-origin and oversized requests", async () => {
    const crossOrigin = guardAIRequest(
      new Request("https://lifeops.test/api/ai/widget", {
        headers: { origin: "https://attacker.test" },
      }),
      "widget",
    );
    expect(crossOrigin?.status).toBe(403);

    const oversized = guardAIRequest(
      new Request("https://lifeops.test/api/ai/widget", {
        headers: { "content-length": "100001" },
      }),
      "widget",
    );
    expect(oversized?.status).toBe(413);
  });

  it("rate limits repeated requests by capability and client", () => {
    let response = null;
    for (let index = 0; index < 21; index += 1) {
      response = guardAIRequest(
        new Request("https://lifeops.test/api/ai/widget", {
          headers: { "x-forwarded-for": "192.0.2.1" },
        }),
        "widget",
        1_000,
      );
    }
    expect(response?.status).toBe(429);
    expect(response?.headers.get("Retry-After")).toBeTruthy();
  });
});
