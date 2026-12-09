"use client";

import { strFromU8, unzipSync } from "fflate";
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
const WORD_MIME_TYPE =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const MAX_WORD_XML_BYTES = 8 * 1024 * 1024;
const ESTIMATED_WORDS_PER_PAGE = 450;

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

function decodeXmlText(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code))
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16))
    );
}

function wordText(xml: string): string {
  return Array.from(
    xml.matchAll(/<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi),
    (match) => decodeXmlText(match[1])
  ).join(" ");
}

function wordPageTier(xml: string): ReturnType<typeof classifyColorCoverage> {
  let totalCharacters = 0;
  let coloredCharacters = 0;

  for (const match of xml.matchAll(/<w:r\b[^>]*>([\s\S]*?)<\/w:r>/gi)) {
    const run = match[1];
    const textLength = wordText(run).replace(/\s/g, "").length;
    if (textLength === 0) continue;
    totalCharacters += textLength;

    const color = run.match(/<w:color\b[^>]*w:val=["']([^"']+)["']/i)?.[1];
    const hasThemeColor =
      /<w:color\b[^>]*w:themeColor=["'](?!text1|background1|auto)[^"']+["']/i.test(run);
    if (
      (color && color.toLowerCase() !== "auto" && color.toLowerCase() !== "000000") ||
      hasThemeColor
    ) {
      coloredCharacters += textLength;
    }
  }

  return classifyColorCoverage(
    totalCharacters === 0 ? 0 : (coloredCharacters / totalCharacters) * 100
  );
}

export function analyzeWordDocument(data: Uint8Array): PrintAnalysis {
  const allowedParts = new Set([
    "word/document.xml",
    "docProps/app.xml",
  ]);
  const parts = unzipSync(data, {
    filter: ({ name, originalSize }) =>
      allowedParts.has(name) && originalSize <= MAX_WORD_XML_BYTES,
  });
  const documentXml = parts["word/document.xml"];
  if (!documentXml) {
    throw new Error("Struktur dokumen Word tidak valid atau terlalu besar.");
  }

  const xml = strFromU8(documentXml);
  const appXml = parts["docProps/app.xml"]
    ? strFromU8(parts["docProps/app.xml"])
    : "";
  const declaredPages = Number(appXml.match(/<Pages>(\d+)<\/Pages>/i)?.[1] ?? 0);
  const pageSegments = xml.split(
    /<w:lastRenderedPageBreak\b[^>]*\/>|<w:br\b(?=[^>]*w:type=["']page["'])[^>]*\/>|<w:pageBreakBefore\b[^>]*\/>/gi
  );
  const text = wordText(xml);
  const estimatedPages = Math.max(
    1,
    Math.ceil((text.match(/\S+/g)?.length ?? 0) / ESTIMATED_WORDS_PER_PAGE)
  );
  const pageCount = declaredPages > 0
    ? declaredPages
    : pageSegments.length > 1
      ? pageSegments.length
      : estimatedPages;

  if (pageCount > MAX_ANALYZED_PDF_PAGES) {
    throw new Error(
      `Dokumen Word maksimal ${MAX_ANALYZED_PDF_PAGES} halaman untuk estimasi otomatis.`
    );
  }

  const tiers = pageSegments.map(wordPageTier);
  const overallTier = wordPageTier(xml);
  const result = blankAnalysis();
  for (let page = 0; page < pageCount; page += 1) {
    addTier(result, `${tiers[page] ?? overallTier}Pages`);
  }
  return result;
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
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
    return analyzePdf(file);
  }
  if (
    file.type === WORD_MIME_TYPE ||
    file.name.toLowerCase().endsWith(".docx")
  ) {
    return analyzeWordDocument(new Uint8Array(await file.arrayBuffer()));
  }
  if (SUPPORTED_IMAGE_TYPES.has(file.type)) return analyzeImage(file);
  throw new Error("Unggah PDF, Word DOCX, atau gambar JPG, PNG, atau WebP.");
}
