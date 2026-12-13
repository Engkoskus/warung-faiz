import { randomUUID } from "node:crypto";
import type { SqlClient } from "./index";
import { hashPassword } from "@/lib/auth/password";
import { normalizeWhatsapp } from "@/lib/utils";

type SeedProduct = {
  id: string;
  slug: string;
  name: string;
  description: string;
  kind: "printing" | "snack" | "digital_invitation";
  categorySlug: string;
  price: number;
  compareAtPrice?: number;
  costPrice: number;
  unit: string;
  imageUrl: string;
  stock: number;
  featured?: boolean;
  metadata?: Record<string, unknown>;
  variants?: Array<{
    id: string;
    name: string;
    variantType: string;
    priceDelta: number;
    stock: number;
  }>;
};

const CATEGORIES = [
  ["cat-fotokopi", "fotokopi", "Fotokopi", "printing", "Copy", 1],
  ["cat-print", "print-dokumen", "Print Dokumen", "printing", "Printer", 2],
  ["cat-undangan", "cetak-undangan", "Cetak Undangan", "printing", "Mail", 3],
  ["cat-brosur", "cetak-brosur", "Cetak Brosur", "printing", "FileText", 4],
  ["cat-banner", "cetak-banner", "Cetak Banner", "printing", "Image", 5],
  ["cat-stiker", "cetak-stiker", "Cetak Stiker", "printing", "Sticker", 6],
  ["cat-foto", "cetak-foto", "Cetak Foto", "printing", "Camera", 7],
  ["cat-jilid", "jilid", "Jilid", "printing", "BookOpen", 8],
  ["cat-laminating", "laminating", "Laminating", "printing", "Layers", 9],
  ["cat-desain", "desain-grafis", "Desain Grafis", "printing", "PenTool", 10],
  ["cat-camilan", "camilan", "Camilan", "snack", "Cookie", 11],
  ["cat-camilan-pedas", "camilan-pedas", "Camilan Pedas", "snack", "Flame", 12],
  ["cat-kue", "kue-kering", "Kue Kering", "snack", "CakeSlice", 13],
  ["cat-undangan-digital", "undangan-digital", "Undangan Digital", "digital_invitation", "Mail", 14],
] as const;

const PRINT_OPTIONS = {
  sizes: ["A4", "F4", "A3"],
  materials: ["HVS 70gsm", "HVS 80gsm", "Art Paper"],
  colors: ["Hitam putih", "Berwarna"],
  sides: ["1 sisi", "2 sisi"],
  finishings: ["Tanpa finishing", "Laminating", "Jilid"],
};

const PRODUCTS: SeedProduct[] = [
  {
    id: "prd-fotokopi",
    slug: "fotokopi-hitam-putih",
    name: "Fotokopi Hitam Putih",
    description:
      "DEMO — Fotokopi dokumen hitam putih per lembar. Pilih ukuran kertas sesuai kebutuhan. Harga akhir dikonfirmasi admin bila jumlah besar.",
    kind: "printing",
    categorySlug: "fotokopi",
    price: 300,
    costPrice: 120,
    unit: "lembar",
    imageUrl: "/images/products/fotokopi.svg",
    stock: 0,
    featured: true,
    metadata: { demo: true, printing: { ...PRINT_OPTIONS, sizes: ["A4", "F4"] } },
    variants: [
      { id: "var-fotokopi-a4", name: "A4", variantType: "Ukuran", priceDelta: 0, stock: 1200 },
      { id: "var-fotokopi-f4", name: "F4", variantType: "Ukuran", priceDelta: 100, stock: 800 },
    ],
  },
  {
    id: "prd-print-warna",
    slug: "print-dokumen-warna",
    name: "Print Dokumen Berwarna",
    description:
      "DEMO — Cetak dokumen berwarna per lembar dengan hasil tajam. Cocok untuk tugas, laporan, dan materi presentasi.",
    kind: "printing",
    categorySlug: "print-dokumen",
    price: 1500,
    costPrice: 700,
    unit: "lembar",
    imageUrl: "/images/products/print-warna.svg",
    stock: 0,
    metadata: { demo: true, printing: PRINT_OPTIONS },
    variants: [
      { id: "var-print-a4", name: "A4", variantType: "Ukuran", priceDelta: 0, stock: 900 },
      { id: "var-print-f4", name: "F4", variantType: "Ukuran", priceDelta: 200, stock: 500 },
    ],
  },
  {
    id: "prd-undangan",
    slug: "cetak-undangan",
    name: "Cetak Undangan Custom",
    description:
      "DEMO — Cetak undangan dengan pilihan bahan dan finishing. Kirim file desain setelah checkout, admin akan mengonfirmasi spesifikasi dan harga.",
    kind: "printing",
    categorySlug: "cetak-undangan",
    price: 2500,
    costPrice: 1200,
    unit: "lembar",
    imageUrl: "/images/products/undangan.svg",
    stock: 750,
    featured: true,
    metadata: {
      demo: true,
      printing: {
        sizes: ["10x15 cm", "A5"],
        materials: ["Art Carton 260gsm", "Concorde"],
        colors: ["Berwarna"],
        sides: ["1 sisi", "2 sisi"],
        finishings: ["Tanpa finishing", "Emboss", "Laminating"],
      },
    },
  },
  {
    id: "prd-undangan-digital",
    slug: "undangan-pernikahan-digital",
    name: "Undangan Pernikahan Digital",
    description:
      "DEMO — Undangan pernikahan digital dengan tautan demo dan form biodata acara. Isi detail mempelai dan acara setelah memilih produk.",
    kind: "digital_invitation",
    categorySlug: "undangan-digital",
    price: 75000,
    costPrice: 25000,
    unit: "undangan",
    imageUrl: "/images/products/undangan.svg",
    stock: 0,
    featured: true,
    metadata: {
      demo: true,
      digitalInvitation: {
        demoUrl: "https://example.com/demo-undangan-pernikahan",
        fields: [
          { key: "nama_mempelai_pria", label: "Nama mempelai pria", type: "text", required: true },
          { key: "nama_mempelai_wanita", label: "Nama mempelai wanita", type: "text", required: true },
          { key: "tanggal_akad", label: "Tanggal akad", type: "date", required: true },
          { key: "waktu_akad", label: "Waktu akad", type: "time", required: true },
          { key: "lokasi_acara", label: "Lokasi acara", type: "textarea", required: true },
          { key: "link_maps", label: "Link Google Maps", type: "url", required: false },
        ],
      },
    },
  },
  {
    id: "prd-brosur",
    slug: "cetak-brosur-a5",
    name: "Cetak Brosur A5",
    description:
      "DEMO — Cetak brosur A5 untuk promo usaha. Harga per lembar, minimal 10 lembar. File desain dapat diunggah saat checkout.",
    kind: "printing",
    categorySlug: "cetak-brosur",
    price: 2000,
    costPrice: 900,
    unit: "lembar",
    imageUrl: "/images/products/brosur.svg",
    stock: 600,
    metadata: { demo: true, printing: PRINT_OPTIONS },
  },
  {
    id: "prd-banner",
    slug: "cetak-banner-flexi",
    name: "Cetak Banner Flexi",
    description:
      "DEMO — Banner flexi untuk kebutuhan promosi. Harga per meter persegi; ukuran akhir dan biaya dikonfirmasi admin.",
    kind: "printing",
    categorySlug: "cetak-banner",
    price: 25000,
    costPrice: 14000,
    unit: "m²",
    imageUrl: "/images/products/banner.svg",
    stock: 0,
    featured: true,
    metadata: {
      demo: true,
      printing: {
        sizes: ["1x1 m", "2x1 m", "3x1 m", "Custom"],
        materials: ["Flexi 280gsm", "Flexi 340gsm"],
        colors: ["Berwarna"],
        sides: ["1 sisi"],
        finishings: ["Mata ayam", "Tanpa finishing"],
      },
    },
    variants: [
      { id: "var-banner-280", name: "Flexi 280gsm", variantType: "Bahan", priceDelta: 0, stock: 80 },
      { id: "var-banner-340", name: "Flexi 340gsm", variantType: "Bahan", priceDelta: 5000, stock: 50 },
    ],
  },
  {
    id: "prd-stiker",
    slug: "cetak-stiker-vinyl",
    name: "Cetak Stiker Vinyl",
    description:
      "DEMO — Stiker vinyl tahan air, cocok untuk label produk dan branding. Harga per lembar A3.",
    kind: "printing",
    categorySlug: "cetak-stiker",
    price: 15000,
    costPrice: 7000,
    unit: "lembar",
    imageUrl: "/images/products/stiker.svg",
    stock: 0,
    metadata: {
      demo: true,
      printing: {
        sizes: ["A3", "A4"],
        materials: ["Vinyl Glossy", "Vinyl Transparan"],
        colors: ["Berwarna"],
        sides: ["1 sisi"],
        finishings: ["Kiss cut", "Die cut", "Tanpa finishing"],
      },
    },
    variants: [
      { id: "var-stiker-gloss", name: "Vinyl Glossy", variantType: "Bahan", priceDelta: 0, stock: 120 },
      { id: "var-stiker-transparan", name: "Vinyl Transparan", variantType: "Bahan", priceDelta: 2000, stock: 80 },
    ],
  },
  {
    id: "prd-foto",
    slug: "cetak-foto-4r",
    name: "Cetak Foto 4R",
    description:
      "DEMO — Cetak foto ukuran 4R dengan kertas foto glossy. Cocok untuk kenangan, dekorasi, dan hadiah.",
    kind: "printing",
    categorySlug: "cetak-foto",
    price: 5000,
    costPrice: 2200,
    unit: "lembar",
    imageUrl: "/images/products/foto.svg",
    stock: 300,
    metadata: {
      demo: true,
      printing: {
        sizes: ["4R"],
        materials: ["Foto Glossy"],
        colors: ["Berwarna"],
        sides: ["1 sisi"],
        finishings: ["Tanpa finishing"],
      },
    },
  },
  {
    id: "prd-jilid",
    slug: "jilid-spiral",
    name: "Jilid Spiral",
    description:
      "DEMO — Jilid spiral untuk laporan, proposal, dan modul. Harga belum termasuk fotokopi/print isi.",
    kind: "printing",
    categorySlug: "jilid",
    price: 15000,
    costPrice: 7000,
    unit: "buku",
    imageUrl: "/images/products/jilid.svg",
    stock: 100,
    metadata: {
      demo: true,
      printing: {
        sizes: ["A4", "F4"],
        materials: ["Cover Plastik", "Cover Mika"],
        colors: ["Hitam putih", "Berwarna"],
        sides: ["1 sisi", "2 sisi"],
        finishings: ["Spiral"],
      },
    },
  },
  {
    id: "prd-laminating",
    slug: "laminating-a4",
    name: "Laminating A4",
    description:
      "DEMO — Laminating dokumen ukuran A4 agar lebih awet dan rapi. Harga per lembar.",
    kind: "printing",
    categorySlug: "laminating",
    price: 8000,
    costPrice: 3500,
    unit: "lembar",
    imageUrl: "/images/products/laminating.svg",
    stock: 200,
    metadata: {
      demo: true,
      printing: {
        sizes: ["A4", "F4"],
        materials: ["Plastik Laminating"],
        colors: ["Bening"],
        sides: ["1 sisi"],
        finishings: ["Glossy"],
      },
    },
  },
  {
    id: "prd-desain",
    slug: "desain-grafis",
    name: "Jasa Desain Grafis",
    description:
      "DEMO — Bantuan desain untuk undangan, brosur, banner, atau stiker. Brief desain diisi saat checkout; estimasi harga dikonfirmasi admin.",
    kind: "printing",
    categorySlug: "desain-grafis",
    price: 50000,
    costPrice: 20000,
    unit: "desain",
    imageUrl: "/images/products/desain.svg",
    stock: 20,
    metadata: {
      demo: true,
      printing: {
        sizes: ["Custom"],
        materials: ["Digital"],
        colors: ["Berwarna"],
        sides: ["1 sisi"],
        finishings: ["File siap cetak"],
      },
    },
  },
  {
    id: "prd-keripik",
    slug: "keripik-singkong-pedas",
    name: "Keripik Singkong Pedas",
    description:
      "DEMO — Keripik singkong renyah dengan bumbu pedas. Tersedia beberapa tingkat pedas. Kemasan 100 gram.",
    kind: "snack",
    categorySlug: "camilan-pedas",
    price: 12000,
    compareAtPrice: 15000,
    costPrice: 6500,
    unit: "bungkus",
    imageUrl: "/images/products/keripik.svg",
    stock: 0,
    featured: true,
    metadata: { demo: true, weight: "100 gram" },
    variants: [
      { id: "var-keripik-original", name: "Original", variantType: "Rasa", priceDelta: 0, stock: 40 },
      { id: "var-keripik-pedas", name: "Pedas", variantType: "Rasa", priceDelta: 0, stock: 55 },
      { id: "var-keripik-extra", name: "Extra Pedas", variantType: "Rasa", priceDelta: 1000, stock: 25 },
    ],
  },
  {
    id: "prd-basreng",
    slug: "basreng-daun-jeruk",
    name: "Basreng Daun Jeruk",
    description:
      "DEMO — Baso goreng renyah dengan aroma daun jeruk. Camilan gurih yang pas untuk teman santai. Kemasan 100 gram.",
    kind: "snack",
    categorySlug: "camilan-pedas",
    price: 15000,
    costPrice: 8000,
    unit: "bungkus",
    imageUrl: "/images/products/basreng.svg",
    stock: 35,
    metadata: { demo: true, weight: "100 gram", flavor: "Daun jeruk" },
  },
  {
    id: "prd-makaroni",
    slug: "makaroni-pedas",
    name: "Makaroni Pedas",
    description:
      "DEMO — Makaroni goreng dengan bumbu pedas manis. Renyah dan cocok untuk camilan harian. Kemasan 80 gram.",
    kind: "snack",
    categorySlug: "camilan-pedas",
    price: 10000,
    costPrice: 5000,
    unit: "bungkus",
    imageUrl: "/images/products/makaroni.svg",
    stock: 50,
    metadata: { demo: true, weight: "80 gram" },
  },
  {
    id: "prd-nastar",
    slug: "nastar-keju",
    name: "Nastar Keju",
    description:
      "DEMO — Kue nastar lembut dengan isian selai nanas dan taburan keju. Dikemas dalam jar. Cocok untuk suguhan keluarga.",
    kind: "snack",
    categorySlug: "kue-kering",
    price: 35000,
    costPrice: 22000,
    unit: "jar",
    imageUrl: "/images/products/nastar.svg",
    stock: 18,
    featured: true,
    metadata: { demo: true, weight: "250 gram" },
  },
  {
    id: "prd-brownies",
    slug: "brownies-kukus",
    name: "Brownies Kukus",
    description:
      "DEMO — Brownies kukus cokelat lembut, dibuat dalam batch kecil. Kemasan 200 gram. Ketersediaan mengikuti stok harian.",
    kind: "snack",
    categorySlug: "kue-kering",
    price: 25000,
    costPrice: 14000,
    unit: "kotak",
    imageUrl: "/images/products/brownies.svg",
    stock: 12,
    metadata: { demo: true, weight: "200 gram" },
  },
  {
    id: "prd-stik-bawang",
    slug: "stik-bawang",
    name: "Stik Bawang",
    description:
      "DEMO — Stik bawang gurih dan renyah dalam kemasan praktis. Cocok untuk camilan bersama keluarga.",
    kind: "snack",
    categorySlug: "camilan",
    price: 8000,
    costPrice: 4000,
    unit: "bungkus",
    imageUrl: "/images/products/stik.svg",
    stock: 60,
    metadata: { demo: true, weight: "90 gram" },
  },
];

export async function seedIfEmpty(
  sql: SqlClient,
  includeLocalAdmin: boolean
): Promise<void> {
  const existing = await sql.query<{ count: string | number }>(
    "select count(*)::int as count from products"
  );
  const count = Number(existing[0]?.count ?? 0);

  if (count === 0) {
    await seedCatalog(sql);
  }

  if (includeLocalAdmin) {
    await seedLocalAdmin(sql);
  }

  const settings = await sql.query<{ count: string | number }>(
    "select count(*)::int as count from store_settings"
  );
  if (Number(settings[0]?.count ?? 0) === 0) {
    await sql.query(
      `insert into store_settings
        (id, whatsapp, delivery_fee, address, operational_hours)
       values ('default', $1, 0, $2, $3)`,
      [
        normalizeWhatsapp(process.env.NEXT_PUBLIC_STORE_WHATSAPP ?? "6285139501904"),
        "Jl. jacob ponto No.28, RT.20/RW.6, Sangkanhurip, Kec. Cigandamekar, Kabupaten Kuningan, Jawa Barat 45556",
        "Senin - Minggu pukul 08.00 - 21.00 WIB",
      ]
    );
  }
}

async function seedCatalog(sql: SqlClient): Promise<void> {
  for (const [id, slug, name, kind, icon, sortOrder] of CATEGORIES) {
    await sql.query(
      `insert into categories (id, slug, name, kind, icon, sort_order)
       values ($1,$2,$3,$4,$5,$6)
       on conflict (slug) do nothing`,
      [id, slug, name, kind, icon, sortOrder]
    );
  }

  const catRows = await sql.query<{ id: string; slug: string }>(
    "select id, slug from categories"
  );
  const catMap = new Map(catRows.map((row) => [row.slug, row.id]));

  for (const product of PRODUCTS) {
    const categoryId = catMap.get(product.categorySlug);
    if (!categoryId) continue;
    await sql.query(
      `insert into products
        (id, slug, name, description, kind, category_id, price, compare_at_price,
         cost_price, unit, image_url, stock, is_active, is_featured, metadata)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true,$13,$14)
       on conflict (slug) do nothing`,
      [
        product.id,
        product.slug,
        product.name,
        product.description,
        product.kind,
        categoryId,
        product.price,
        product.compareAtPrice ?? null,
        product.costPrice,
        product.unit,
        product.imageUrl,
        product.stock,
        Boolean(product.featured),
        JSON.stringify(product.metadata ?? {}),
      ]
    );

    for (const [index, variant] of (product.variants ?? []).entries()) {
      await sql.query(
        `insert into product_variants
          (id, product_id, name, variant_type, price_delta, stock, sort_order)
         values ($1,$2,$3,$4,$5,$6,$7)
         on conflict (product_id, name) do nothing`,
        [
          variant.id,
          product.id,
          variant.name,
          variant.variantType,
          variant.priceDelta,
          variant.stock,
          index,
        ]
      );
    }
  }

  const whatsapp = normalizeWhatsapp(
    process.env.NEXT_PUBLIC_STORE_WHATSAPP ?? "6285139501904"
  );
  await sql.query(
    `insert into store_settings
      (id, store_name, slogan, whatsapp, delivery_fee, min_order, announcement, address, operational_hours)
     values ('default', $1, $2, $3, 0, 0, $4, $5, $6)
     on conflict (id) do update set
       whatsapp = excluded.whatsapp,
       announcement = coalesce(store_settings.announcement, excluded.announcement)`,
    [
      "WARUNG FAIZ",
      "Pesan Mudah, Belanja Praktis.",
      whatsapp,
      "Selamat datang di WARUNG FAIZ. Semua pesanan dikonfirmasi melalui WhatsApp.",
      "Jl. jacob ponto No.28, RT.20/RW.6, Sangkanhurip, Kec. Cigandamekar, Kabupaten Kuningan, Jawa Barat 45556",
      "Senin - Minggu pukul 08.00 - 21.00 WIB",
    ]
  );
}

async function seedLocalAdmin(sql: SqlClient): Promise<void> {
  const email = (process.env.DEMO_ADMIN_EMAIL ?? "owner@warungfaiz.local")
    .trim()
    .toLowerCase();
  const password = process.env.DEMO_ADMIN_PASSWORD ?? "WarungFaiz2026!";
  const existing = await sql.query<{ id: string }>(
    "select id from admin_users where lower(email) = $1 limit 1",
    [email]
  );
  if (existing.length) return;

  await sql.query(
    `insert into admin_users (id, email, name, role, password_hash, is_active)
     values ($1,$2,$3,'owner',$4,true)
     on conflict (email) do nothing`,
    [randomUUID(), email, "Pemilik WARUNG FAIZ", hashPassword(password)]
  );
}
