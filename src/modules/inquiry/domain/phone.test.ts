import { describe, expect, it } from "vitest";
import { maskPhone, normalizeVnPhone } from "./phone";

describe("normalizeVnPhone", () => {
  it.each([
    ["0912345678", "0912345678"],
    ["0912 345 678", "0912345678"],
    ["0912.345.678", "0912345678"],
    ["+84 912 345 678", "0912345678"],
    ["84912345678", "0912345678"],
    ["0084912345678", "0912345678"],
    ["(091) 234-5678", "0912345678"],
    ["0381234567", "0381234567"],
  ])("%s → %s", (input, expected) => {
    expect(normalizeVnPhone(input)).toBe(expected);
  });

  it.each(["", "091234", "09123456789", "0123456789", "0212345678", "abcdefghij", "+1 912 345 678"])(
    "từ chối %s",
    (input) => {
      expect(normalizeVnPhone(input)).toBeNull();
    },
  );
});

describe("maskPhone", () => {
  it("che phần giữa", () => {
    expect(maskPhone("0912345678")).toBe("091****678");
  });
});
