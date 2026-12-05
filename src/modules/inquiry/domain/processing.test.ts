import { describe, expect, it } from "vitest";
import {
  canAdvanceProcessing,
  isProcessingFinished,
  nextProcessingStage,
  PROCESSING_STAGES,
} from "./processing";

describe("processing stages", () => {
  it("đúng 5 bước, không có chế biến/chặt nhỏ", () => {
    expect(PROCESSING_STAGES).toEqual([
      "WAITING",
      "BUTCHERING",
      "CLEANED",
      "WAITING_VACUUM",
      "VACUUM_SEALED",
    ]);
  });

  it("chỉ tiến từng bước một", () => {
    expect(canAdvanceProcessing("WAITING", "BUTCHERING")).toBe(true);
    expect(canAdvanceProcessing("WAITING", "CLEANED")).toBe(false);
    expect(canAdvanceProcessing("CLEANED", "BUTCHERING")).toBe(false);
    expect(nextProcessingStage("VACUUM_SEALED")).toBeNull();
  });

  it("xong khi đã hút chân không", () => {
    expect(isProcessingFinished("VACUUM_SEALED")).toBe(true);
    expect(isProcessingFinished("WAITING_VACUUM")).toBe(false);
  });
});
