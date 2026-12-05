/**
 * Các bước sơ chế cho dòng làm thịt hộ (docs/user-flows.md §4).
 * Không có bước chế biến, tẩm ướp, chặt nhỏ.
 */
export const PROCESSING_STAGES = [
  "WAITING",
  "BUTCHERING",
  "CLEANED",
  "WAITING_VACUUM",
  "VACUUM_SEALED",
] as const;
export type ProcessingStage = (typeof PROCESSING_STAGES)[number];

export const PROCESSING_STAGE_LABELS: Record<ProcessingStage, string> = {
  WAITING: "Chờ sơ chế",
  BUTCHERING: "Đang làm thịt",
  CLEANED: "Đã làm sạch",
  WAITING_VACUUM: "Chờ hút chân không",
  VACUUM_SEALED: "Đã hút chân không",
};

export function nextProcessingStage(stage: ProcessingStage): ProcessingStage | null {
  const i = PROCESSING_STAGES.indexOf(stage);
  return PROCESSING_STAGES[i + 1] ?? null;
}

/** Chỉ cho tiến đúng 1 bước. */
export function canAdvanceProcessing(from: ProcessingStage, to: ProcessingStage): boolean {
  return nextProcessingStage(from) === to;
}

export function isProcessingFinished(stage: ProcessingStage): boolean {
  return stage === "VACUUM_SEALED";
}
