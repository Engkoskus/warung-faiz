import assert from "node:assert/strict";
import test from "node:test";
import type { PrintServiceRate } from "@/lib/types";
import { estimatePrintServicePrice } from "@/lib/printing/service-pricing";

const rate: PrintServiceRate = {
  id: "rate-1",
  segment: "student",
  serviceCode: "cetak-tugas",
  serviceName: "Cetak tugas",
  paperType: "A4",
  blackWhiteSingle: 500,
  blackWhiteDuplex: 800,
  colorSingle: 1500,
  colorDuplex: 2400,
  finishingPrice: 2000,
  minimumCopies: 1,
  validFrom: null,
  validUntil: null,
  isActive: true,
};

test("estimates single-sided black-and-white pages and copies", () => {
  assert.deepEqual(
    estimatePrintServicePrice({
      rate,
      pageCount: 10,
      copies: 3,
      colorMode: "black_white",
      sides: "single",
      finishing: false,
    }),
    { unitPrice: 5000, subtotal: 15000 }
  );
});

test("includes configured duplex and finishing amounts", () => {
  assert.deepEqual(
    estimatePrintServicePrice({
      rate,
      pageCount: 4,
      copies: 2,
      colorMode: "color",
      sides: "duplex",
      finishing: true,
    }),
    { unitPrice: 11600, subtotal: 23200 }
  );
});
