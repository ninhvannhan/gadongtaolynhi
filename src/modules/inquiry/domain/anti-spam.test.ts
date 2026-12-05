import { describe, expect, it } from "vitest";
import { checkSpamSignals } from "./anti-spam";

const now = 1_800_000_000_000;

describe("checkSpamSignals", () => {
  it("cho qua form điền bình thường", () => {
    expect(checkSpamSignals({ honeypot: "", startedAt: now - 45_000 }, now)).toEqual({ ok: true });
  });
  it("chặn honeypot", () => {
    expect(checkSpamSignals({ honeypot: "http://spam", startedAt: now - 45_000 }, now)).toEqual({
      ok: false,
      reason: "HONEYPOT",
    });
  });
  it("chặn điền quá nhanh", () => {
    expect(checkSpamSignals({ startedAt: now - 1_000 }, now)).toEqual({ ok: false, reason: "TOO_FAST" });
  });
  it("chặn form quá cũ và mốc thời gian ở tương lai", () => {
    expect(checkSpamSignals({ startedAt: now - 2 * 86_400_000 }, now)).toEqual({
      ok: false,
      reason: "FORM_EXPIRED",
    });
    expect(checkSpamSignals({ startedAt: now + 3_600_000 }, now)).toEqual({
      ok: false,
      reason: "BAD_TIMESTAMP",
    });
  });
});
