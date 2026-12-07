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
  lightColorSingle: 1000,
  lightColorDuplex: 1500,
  mediumColorSingle: 1800,
  mediumColorDuplex: 2400,
  fullColorSingle: 3000,
  fullColorDuplex: 4000,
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
      analysis: {
        pageCount: 10,
        blackWhitePages: 10,
        lightColorPages: 0,
        mediumColorPages: 0,
        fullColorPages: 0,
      },
      copies: 3,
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
      analysis: {
        pageCount: 4,
        blackWhitePages: 1,
        lightColorPages: 1,
        mediumColorPages: 1,
        fullColorPages: 1,
      },
      copies: 2,
      sides: "duplex",
      finishing: true,
    }),
    { unitPrice: 10700, subtotal: 21400 }
  );
});
