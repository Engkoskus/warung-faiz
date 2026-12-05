import type {
  PrintAnalysis,
  PrintColorTier,
  PrintRateTiers,
} from "@/lib/types";

export const MAX_PRINT_FILES = 15;
export const MAX_PRINT_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_ANALYZED_PDF_PAGES = 300;

export function classifyColorCoverage(percent: number): PrintColorTier {
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new RangeError("Persentase area warna harus berada pada 0–100.");
  }
  if (percent <= 0.5) return "blackWhite";
  if (percent <= 5) return "lightColor";
  if (percent <= 30) return "mediumColor";
  return "fullColor";
}

export function estimatePrintPrice(
  analysis: PrintAnalysis,
  rates: PrintRateTiers,
  copies = 1
): number {
  return (
    (analysis.blackWhitePages * rates.blackWhite +
      analysis.lightColorPages * rates.lightColor +
      analysis.mediumColorPages * rates.mediumColor +
      analysis.fullColorPages * rates.fullColor) *
    copies
  );
}

export function isPrintRateTiers(value: unknown): value is PrintRateTiers {
  if (!value || typeof value !== "object") return false;
  const rates = value as Partial<PrintRateTiers>;
  return (
    Number.isSafeInteger(rates.blackWhite) &&
    Number.isSafeInteger(rates.lightColor) &&
    Number.isSafeInteger(rates.mediumColor) &&
    Number.isSafeInteger(rates.fullColor) &&
    rates.blackWhite! >= 0 &&
    rates.lightColor! >= 0 &&
    rates.mediumColor! >= 0 &&
    rates.fullColor! >= 0
  );
}

export function hasCompletePrintRates(
  value: unknown
): value is PrintRateTiers {
  return (
    isPrintRateTiers(value) &&
    value.blackWhite > 0 &&
    value.lightColor > 0 &&
    value.mediumColor > 0 &&
    value.fullColor > 0
  );
}

export function isPrintAnalysis(value: unknown): value is PrintAnalysis {
  if (!value || typeof value !== "object") return false;
  const analysis = value as Partial<PrintAnalysis>;
  const counts = [
    analysis.blackWhitePages,
    analysis.lightColorPages,
    analysis.mediumColorPages,
    analysis.fullColorPages,
  ];
  return (
    Number.isSafeInteger(analysis.pageCount) &&
    Number(analysis.pageCount) > 0 &&
    counts.every(
      (count) => Number.isSafeInteger(count) && Number(count) >= 0
    ) &&
    counts.reduce<number>((sum, count) => sum + Number(count), 0) ===
      analysis.pageCount
  );
}
