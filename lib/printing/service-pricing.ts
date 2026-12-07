import { estimatePrintPrice } from "@/lib/printing/pricing";
import type { PrintAnalysis, PrintServiceRate } from "@/lib/types";

export function estimatePrintServicePrice(input: {
  rate: PrintServiceRate;
  analysis: PrintAnalysis;
  copies: number;
  sides: "single" | "duplex";
  finishing: boolean;
}): { unitPrice: number; subtotal: number } {
  const { rate, analysis, copies, sides, finishing } = input;
  const pageRates = {
    blackWhite:
      sides === "duplex" ? rate.blackWhiteDuplex : rate.blackWhiteSingle,
    lightColor:
      sides === "duplex" ? rate.lightColorDuplex : rate.lightColorSingle,
    mediumColor:
      sides === "duplex" ? rate.mediumColorDuplex : rate.mediumColorSingle,
    fullColor:
      sides === "duplex" ? rate.fullColorDuplex : rate.fullColorSingle,
  };
  const unitPrice =
    estimatePrintPrice(analysis, pageRates) +
    (finishing ? rate.finishingPrice : 0);
  return { unitPrice, subtotal: unitPrice * copies };
}
