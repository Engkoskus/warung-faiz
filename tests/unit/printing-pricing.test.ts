import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyColorCoverage,
  estimatePrintPrice,
  hasCompletePrintRates,
} from "@/lib/printing/pricing";
import type { PrintAnalysis, PrintRateTiers } from "@/lib/types";

test("classifies color coverage at the configured tier boundaries", () => {
  assert.equal(classifyColorCoverage(0.5), "blackWhite");
  assert.equal(classifyColorCoverage(0.51), "lightColor");
  assert.equal(classifyColorCoverage(5), "lightColor");
  assert.equal(classifyColorCoverage(5.01), "mediumColor");
  assert.equal(classifyColorCoverage(30), "mediumColor");
  assert.equal(classifyColorCoverage(30.01), "fullColor");
});

test("rejects color coverage outside the valid percentage range", () => {
  assert.throws(() => classifyColorCoverage(-1), RangeError);
  assert.throws(() => classifyColorCoverage(101), RangeError);
  assert.throws(() => classifyColorCoverage(Number.NaN), RangeError);
});

test("estimates mixed print tiers and applies copy count", () => {
  const analysis: PrintAnalysis = {
    pageCount: 4,
    blackWhitePages: 1,
    lightColorPages: 1,
    mediumColorPages: 1,
    fullColorPages: 1,
  };
  const rates: PrintRateTiers = {
    blackWhite: 100,
    lightColor: 200,
    mediumColor: 500,
    fullColor: 1_000,
  };

  assert.equal(estimatePrintPrice(analysis, rates, 3), 5_400);
});

test("requires all four positive tier rates before automatic pricing", () => {
  assert.equal(
    hasCompletePrintRates({
      blackWhite: 100,
      lightColor: 200,
      mediumColor: 500,
      fullColor: 1_000,
    }),
    true
  );
  assert.equal(
    hasCompletePrintRates({
      blackWhite: 100,
      lightColor: 0,
      mediumColor: 500,
      fullColor: 1_000,
    }),
    false
  );
});
