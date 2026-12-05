"use client";

import type { PrintAnalysis } from "@/lib/types";
import {
  classifyColorCoverage,
  MAX_PRINT_FILE_BYTES,
  MAX_ANALYZED_PDF_PAGES,
} from "@/lib/printing/pricing";

const MAX_CANVAS_EDGE = 180;
const COLOR_CHANNEL_DELTA = 18;
const SUPPORTED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function canvasForSize(width: number, height: number): HTMLCanvasElement {
  const scale = Math.min(MAX_CANVAS_EDGE / width, MAX_CANVAS_EDGE / height, 1);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  return canvas;
}

function colorCoveragePercent(context: CanvasRenderingContext2D): number {
  const { data, width, height } = context.getImageData(
    0,
    0,
    context.canvas.width,
    context.canvas.height
  );
  let coloredPixels = 0;
  for (let i = 0; i < data.length; i += 4) {
    const red = data[i];
    const green = data[i + 1];
    const blue = data[i + 2];
    if (Math.max(red, green, blue) - Math.min(red, green, blue) > COLOR_CHANNEL_DELTA) {
      coloredPixels += 1;
    }
  }
  return (coloredPixels / (width * height)) * 100;
}

function pageTier(context: CanvasRenderingContext2D): keyof Omit<
  PrintAnalysis,
  "pageCount"
> {
  const tier = classifyColorCoverage(colorCoveragePercent(context));
  return `${tier}Pages`;
}

function addTier(
  result: PrintAnalysis,
  tier: keyof Omit<PrintAnalysis, "pageCount">
) {
  result.pageCount += 1;
  result[tier] += 1;
}

function blankAnalysis(): PrintAnalysis {
  return {
    pageCount: 0,
    blackWhitePages: 0,
    lightColorPages: 0,
    mediumColorPages: 0,
    fullColorPages: 0,
  };
}

async function analyzeImage(file: File): Promise<PrintAnalysis> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = canvasForSize(bitmap.width, bitmap.height);
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) throw new Error("Peramban tidak dapat membaca gambar ini.");

    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    const result = blankAnalysis();
    addTier(result, pageTier(context));
    return result;
  } finally {
    bitmap.close();
  }
}

async function analyzePdf(file: File): Promise<PrintAnalysis> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.mjs";
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const document = await task.promise;

  try {
    if (document.numPages > MAX_ANALYZED_PDF_PAGES) {
      throw new Error(
        `PDF maksimal ${MAX_ANALYZED_PDF_PAGES} halaman untuk estimasi otomatis.`
      );
    }

    const result = blankAnalysis();
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const initialViewport = page.getViewport({ scale: 1 });
      const canvas = canvasForSize(initialViewport.width, initialViewport.height);
      const viewport = page.getViewport({
        scale: canvas.width / initialViewport.width,
      });
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) throw new Error("Peramban tidak dapat membaca halaman PDF.");

      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: context, viewport }).promise;
      addTier(result, pageTier(context));
      page.cleanup();
    }
    return result;
  } finally {
    await task.destroy();
  }
}

export async function analyzePrintFile(file: File): Promise<PrintAnalysis> {
  if (file.size === 0) throw new Error("File kosong.");
  if (file.size > MAX_PRINT_FILE_BYTES) {
    throw new Error("Ukuran file maksimal 10 MB.");
  }
  if (file.type === "application/pdf") return analyzePdf(file);
  if (SUPPORTED_IMAGE_TYPES.has(file.type)) return analyzeImage(file);
  throw new Error("Unggah PDF atau gambar JPG, PNG, atau WebP.");
}
