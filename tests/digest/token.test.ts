import { describe, expect, it } from "vitest";
import { digestToken, verifyDigestToken } from "@/lib/digest/token";

const KEY = "a-long-random-cron-secret";

describe("digest unsubscribe tokens", () => {
  it("round-trips the user id", () => {
    expect(verifyDigestToken(digestToken("user-123", KEY), KEY)).toBe("user-123");
  });

  it("rejects a token signed with another secret", () => {
    expect(verifyDigestToken(digestToken("user-123", "other"), KEY)).toBeNull();
  });

  it("rejects a token whose user id was swapped", () => {
    const [, sig] = digestToken("user-123", KEY).split(".");
    const forged = `${Buffer.from("user-999").toString("base64url")}.${sig}`;
    expect(verifyDigestToken(forged, KEY)).toBeNull();
  });

  it("rejects garbage and empty input", () => {
    expect(verifyDigestToken("", KEY)).toBeNull();
    expect(verifyDigestToken("no-dot", KEY)).toBeNull();
    expect(verifyDigestToken(".", KEY)).toBeNull();
  });

  it("treats a missing secret as an invalid link instead of throwing", () => {
    const saved = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    expect(verifyDigestToken(digestToken("user-123", KEY))).toBeNull();
    process.env.CRON_SECRET = saved;
  });
});
