import assert from "node:assert/strict";
import test from "node:test";
import { strToU8, zipSync } from "fflate";
import { analyzeWordDocument } from "@/lib/printing/analyze-file";

function makeDocument(documentXml: string, pages?: number): Uint8Array {
  return zipSync({
    "word/document.xml": strToU8(documentXml),
    ...(pages
      ? { "docProps/app.xml": strToU8(`<Properties><Pages>${pages}</Pages></Properties>`) }
      : {}),
  });
}

test("Word document analysis uses saved page count and text color tiers", () => {
  const document = makeDocument(
    `<w:document><w:body>
      <w:r><w:t>${"a".repeat(100)}</w:t></w:r>
      <w:r><w:rPr><w:color w:val="FF0000"/></w:rPr><w:t>Merah</w:t></w:r>
    </w:body></w:document>`,
    3
  );

  assert.deepEqual(analyzeWordDocument(document), {
    pageCount: 3,
    blackWhitePages: 0,
    lightColorPages: 3,
    mediumColorPages: 0,
    fullColorPages: 0,
  });
});

test("Word document analysis estimates pages when metadata is missing", () => {
  const text = Array.from({ length: 451 }, () => "<w:r><w:t>kata</w:t></w:r>").join("");
  const document = makeDocument(`<w:document><w:body>${text}</w:body></w:document>`);

  assert.equal(analyzeWordDocument(document).pageCount, 2);
});

test("Word document analysis classifies pages separated by page breaks", () => {
  const document = makeDocument(
    `<w:document><w:body>
      <w:r><w:t>Hitam putih</w:t></w:r>
      <w:lastRenderedPageBreak/>
      <w:r><w:rPr><w:color w:val="FF0000"/></w:rPr><w:t>${"warna".repeat(12)}</w:t></w:r>
    </w:body></w:document>`,
    2
  );

  assert.deepEqual(analyzeWordDocument(document), {
    pageCount: 2,
    blackWhitePages: 1,
    lightColorPages: 0,
    mediumColorPages: 0,
    fullColorPages: 1,
  });
});

test("Word document analysis rejects invalid documents", () => {
  assert.throws(() => analyzeWordDocument(new Uint8Array([1, 2, 3])));
});
