import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { resolveProductImage, saveProductImage } from "@/lib/product-images";

// PNG 1x1 transparan yang valid.
const PNG_BYTES = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

test("gambar produk disimpan ke folder lokal dan bisa dibaca kembali", async () => {
  const file = new File([PNG_BYTES], "contoh.png", { type: "image/png" });
  const stored = await saveProductImage(file);
  try {
    assert.match(stored.publicPath, /^\/api\/product-images\/[a-f0-9-]{36}\.png$/);
    const resolved = resolveProductImage(stored.fileName);
    assert.ok(resolved);
    assert.equal(resolved?.mimeType, "image/png");
    assert.equal(
      path.dirname(resolved?.localPath ?? ""),
      path.join(process.cwd(), ".data", "product-images")
    );
  } finally {
    fs.rmSync(path.join(process.cwd(), ".data", "product-images", stored.fileName), {
      force: true,
    });
  }
});

test("gambar dengan isi tidak valid ditolak", async () => {
  const file = new File([Buffer.from("bukan gambar")], "palsu.png", {
    type: "image/png",
  });
  await assert.rejects(() => saveProductImage(file), /tidak sesuai/i);
});
