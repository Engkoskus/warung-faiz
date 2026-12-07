import type { PrintServiceRate } from "@/lib/types";

export function estimatePrintServicePrice(input: {
  rate: PrintServiceRate;
  pageCount: number;
  copies: number;
  colorMode: "black_white" | "color";
  sides: "single" | "duplex";
  finishing: boolean;
}): { unitPrice: number; subtotal: number } {
  const { rate, pageCount, copies, colorMode, sides, finishing } = input;
  const pageRate =
    colorMode === "color"
      ? sides === "duplex" ? rate.colorDuplex : rate.colorSingle
      : sides === "duplex" ? rate.blackWhiteDuplex : rate.blackWhiteSingle;
  const unitPrice = pageRate * pageCount +
    (finishing ? rate.finishingPrice : 0);
  return { unitPrice, subtotal: unitPrice * copies };
}
