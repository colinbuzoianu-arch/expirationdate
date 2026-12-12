import { describe, expect, it } from "vitest";
import { isTaggable, tagPath, tagToken, verifyTagToken } from "@/lib/tags/token";
import { qrMatrix } from "@/lib/tags/qr";

const KEY = "test-secret";
const ID = "cm4x7a9b20001qz8k3n5v6w7y";

describe("QR tag links", () => {
  it("round-trip and stay short", () => {
    const token = tagToken(ID, KEY);
    expect(verifyTagToken(token, KEY)).toBe(ID);
    expect(token.length).toBe(ID.length + 1 + 16);
    expect(tagPath(token)).toBe(`/t/${token}`);
  });

  it("refuse tampering, other ids, other keys and a missing secret", () => {
    const token = tagToken(ID, KEY);
    const otherId = "cm4x7a9b20001qz8k3n5v6w7z";
    expect(verifyTagToken(`${otherId}.${token.split(".")[1]}`, KEY)).toBeNull();
    expect(verifyTagToken(token, "other-key")).toBeNull();
    expect(verifyTagToken(`${ID}.`, KEY)).toBeNull();
    expect(verifyTagToken("garbage", KEY)).toBeNull();
    expect(verifyTagToken("../../x.abc", KEY)).toBeNull();
    const saved = process.env.CRON_SECRET;
    delete process.env.CRON_SECRET;
    expect(verifyTagToken(token)).toBeNull();
    process.env.CRON_SECRET = saved;
  });

  it("are never issued for people", () => {
    expect(isTaggable("PERSON")).toBe(false);
    for (const s of ["ASSET", "SITE", "CHEMICAL", "DOCUMENT"]) expect(isTaggable(s)).toBe(true);
  });

  it("fit in a small QR code", () => {
    const m = qrMatrix(`https://getexpirationdate.com/t/${tagToken(ID, KEY)}`);
    expect(m.size).toBeLessThanOrEqual(37); // version 5 or smaller: scans from a 29 mm label
    expect(m.viewBox).toBe(m.size + 8);
    expect(m.path.startsWith("M4 4h7")).toBe(true); // the top-left finder pattern
  });
});
