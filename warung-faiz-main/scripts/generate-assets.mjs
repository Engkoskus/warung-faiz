import fs from "node:fs";
import path from "node:path";

const out = path.join(process.cwd(), "public", "images");
fs.mkdirSync(path.join(out, "products"), { recursive: true });

const palettes = {
  orange: ["#fff1e3", "#ffd6b0", "#f97316", "#0f2438"],
  peach: ["#fff4ec", "#ffd9c2", "#fb7185", "#7c2d12"],
  lemon: ["#fffbea", "#fde68a", "#f59e0b", "#3f2d0b"],
  mint: ["#effcf7", "#bbf7d0", "#10b981", "#064e3b"],
  blue: ["#eff8ff", "#bae6fd", "#0ea5e9", "#0c4a6e"],
  lilac: ["#f7f3ff", "#ddd6fe", "#8b5cf6", "#3b0764"],
  rose: ["#fff1f2", "#fecdd3", "#e11d48", "#4c0519"],
  sand: ["#fdf8ef", "#f1dfc3", "#b45309", "#422006"],
};

function frame(id, paletteName, inner, deco = "") {
  const c = palettes[paletteName];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" role="img" aria-label="Ilustrasi produk WARUNG FAIZ">
<defs>
  <linearGradient id="bg-${id}" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/>
  </linearGradient>
  <linearGradient id="gloss-${id}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity=".85"/><stop offset="1" stop-color="#ffffff" stop-opacity=".15"/>
  </linearGradient>
  <filter id="shadow-${id}" x="-30%" y="-30%" width="160%" height="180%">
    <feDropShadow dx="0" dy="16" stdDeviation="18" flood-color="${c[3]}" flood-opacity=".18"/>
  </filter>
</defs>
<rect width="640" height="480" rx="32" fill="url(#bg-${id})"/>
<circle cx="548" cy="76" r="118" fill="${c[2]}" opacity=".12"/>
<circle cx="76" cy="410" r="92" fill="${c[2]}" opacity=".1"/>
<path d="M36 120c80-54 120-8 174-48" fill="none" stroke="${c[2]}" stroke-width="2" stroke-dasharray="2 10" opacity=".5"/>
${deco}
<ellipse cx="320" cy="406" rx="168" ry="24" fill="${c[3]}" opacity=".10"/>
<g filter="url(#shadow-${id})">${inner}</g>
<g fill="${c[2]}" opacity=".55">
  <circle cx="510" cy="378" r="5"/><circle cx="530" cy="396" r="3"/><circle cx="494" cy="404" r="3"/>
  <circle cx="104" cy="126" r="4"/><circle cx="86" cy="146" r="2.5"/>
</g>
</svg>`;
}

const files = {};

files["fotokopi.svg"] = frame(
  "fotokopi",
  "orange",
  `<g transform="rotate(-6 320 250)">
    <rect x="190" y="148" width="250" height="312" rx="14" fill="#e7eef4"/>
    <rect x="176" y="130" width="250" height="312" rx="14" fill="#ffffff" stroke="#cfdae5" stroke-width="2"/>
    <rect x="202" y="160" width="92" height="10" rx="5" fill="#0f2438" opacity=".8"/>
    <g fill="#cfdae5">
      <rect x="202" y="196" width="196" height="8" rx="4"/><rect x="202" y="216" width="196" height="8" rx="4"/>
      <rect x="202" y="236" width="150" height="8" rx="4"/><rect x="202" y="268" width="196" height="8" rx="4"/>
      <rect x="202" y="288" width="170" height="8" rx="4"/><rect x="202" y="320" width="196" height="8" rx="4"/>
      <rect x="202" y="340" width="110" height="8" rx="4"/>
    </g>
    <rect x="202" y="378" width="62" height="22" rx="6" fill="#fdba74"/>
  </g>
  <g transform="translate(402 268)">
    <rect x="0" y="0" width="92" height="118" rx="14" fill="#0f2438"/>
    <rect x="16" y="18" width="60" height="60" rx="8" fill="#fff7ed"/>
    <path d="M34 48h36M52 30v36" stroke="#f97316" stroke-width="8" stroke-linecap="round"/>
    <rect x="16" y="90" width="44" height="8" rx="4" fill="#7893ad"/>
  </g>`
);

files["print-warna.svg"] = frame(
  "print",
  "blue",
  `<rect x="138" y="214" width="364" height="156" rx="28" fill="#0f2438"/>
   <rect x="162" y="190" width="220" height="64" rx="10" fill="#ffffff" stroke="#cfdae5" stroke-width="2"/>
   <rect x="182" y="210" width="78" height="8" rx="4" fill="#38bdf8"/>
   <rect x="182" y="226" width="158" height="8" rx="4" fill="#f97316"/>
   <rect x="182" y="242" width="110" height="8" rx="4" fill="#a8bacb"/>
   <rect x="166" y="332" width="308" height="18" rx="9" fill="#334b63"/>
   <rect x="166" y="350" width="308" height="20" rx="6" fill="#fff7ed"/>
   <rect x="384" y="232" width="76" height="52" rx="10" fill="#1e344b"/>
   <circle cx="428" cy="255" r="10" fill="#22c55e"/>
   <rect x="402" y="286" width="38" height="8" rx="4" fill="#7893ad"/>
   <g transform="translate(186 372)">
     <rect width="76" height="26" rx="5" fill="#fff"/>
     <rect x="10" y="8" width="14" height="10" rx="2" fill="#38bdf8"/>
     <rect x="30" y="8" width="14" height="10" rx="2" fill="#f97316"/>
     <rect x="50" y="8" width="14" height="10" rx="2" fill="#a855f7"/>
   </g>`
);

files["undangan.svg"] = frame(
  "undangan",
  "rose",
  `<g transform="rotate(-5 320 260)">
     <rect x="158" y="144" width="324" height="236" rx="18" fill="#fffaf5" stroke="#fecdd3" stroke-width="3"/>
     <rect x="182" y="170" width="276" height="184" rx="10" fill="none" stroke="#f97316" stroke-width="2"/>
     <path d="M268 224c22-38 82-38 104 0" fill="none" stroke="#fb7185" stroke-width="5" stroke-linecap="round"/>
     <path d="M320 200v86M290 236h60" stroke="#e11d48" stroke-width="3" stroke-linecap="round"/>
     <circle cx="320" cy="236" r="12" fill="#fecdd3"/>
     <rect x="256" y="302" width="128" height="8" rx="4" fill="#cfdae5"/>
     <rect x="280" y="320" width="80" height="7" rx="3.5" fill="#e7eef4"/>
   </g>
   <g transform="translate(410 116)">
     <path d="M0 0c34 18 44 54 18 82" fill="none" stroke="#e11d48" stroke-width="4" stroke-linecap="round"/>
     <ellipse cx="8" cy="20" rx="9" ry="18" fill="#fb7185" transform="rotate(-42 8 20)"/>
     <ellipse cx="30" cy="38" rx="9" ry="17" fill="#fda4af" transform="rotate(22 30 38)"/>
     <ellipse cx="0" cy="52" rx="8" ry="15" fill="#fb7185" transform="rotate(-58 0 52)"/>
   </g>
   <rect x="212" y="380" width="216" height="10" rx="5" fill="#0f2438" opacity=".14"/>`
);

files["brosur.svg"] = frame(
  "brosur",
  "lemon",
  `<g transform="rotate(-8 320 250)">
     <rect x="178" y="122" width="142" height="288" rx="8" fill="#fff7ed" stroke="#fed7aa" stroke-width="2"/>
     <rect x="316" y="122" width="140" height="288" rx="8" fill="#f97316"/>
     <rect x="174" y="122" width="280" height="288" rx="10" fill="none" stroke="#9a3412" stroke-width="2" opacity=".25"/>
     <path d="M316 122v288M316 122l-4 288" stroke="#9a3412" stroke-width="2" opacity=".25"/>
     <rect x="200" y="152" width="92" height="12" rx="6" fill="#0f2438"/>
     <rect x="200" y="180" width="64" height="8" rx="4" fill="#fdba74"/>
     <g fill="#fff7ed"><rect x="200" y="214" width="96" height="7" rx="3.5"/><rect x="200" y="230" width="80" height="7" rx="3.5"/><rect x="200" y="246" width="96" height="7" rx="3.5"/></g>
     <circle cx="248" cy="306" r="30" fill="#ffd6a5"/>
     <path d="M234 306l10 10 20-24" fill="none" stroke="#c2410c" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
     <rect x="342" y="154" width="88" height="14" rx="7" fill="#fff7ed"/>
     <rect x="342" y="184" width="70" height="8" rx="4" fill="#ffd6a5"/>
     <g fill="#ffe5c6"><rect x="342" y="218" width="88" height="7" rx="3.5"/><rect x="342" y="234" width="64" height="7" rx="3.5"/></g>
     <rect x="342" y="286" width="88" height="66" rx="8" fill="#c2410c"/>
     <circle cx="386" cy="316" r="16" fill="#fff7ed"/>
   </g>`
);

files["banner.svg"] = frame(
  "banner",
  "mint",
  `<g transform="rotate(3 320 250)">
     <rect x="238" y="82" width="180" height="292" rx="10" fill="#0f2438"/>
     <rect x="254" y="98" width="148" height="260" rx="4" fill="#f97316"/>
     <circle cx="268" cy="112" r="5" fill="#ffd6a5"/>
     <circle cx="390" cy="112" r="5" fill="#ffd6a5"/>
     <circle cx="268" cy="344" r="5" fill="#ffd6a5"/>
     <circle cx="390" cy="344" r="5" fill="#ffd6a5"/>
     <path d="M286 146c22-20 46 18 72-4 20-16 32-2 32-2" fill="none" stroke="#fff7ed" stroke-width="6" stroke-linecap="round"/>
     <g fill="#fff7ed">
       <rect x="282" y="188" width="100" height="16" rx="8"/>
       <rect x="282" y="218" width="74" height="10" rx="5" opacity=".8"/>
       <rect x="282" y="252" width="100" height="8" rx="4" opacity=".55"/>
       <rect x="282" y="270" width="84" height="8" rx="4" opacity=".55"/>
       <rect x="282" y="288" width="100" height="8" rx="4" opacity=".55"/>
     </g>
     <circle cx="360" cy="318" r="22" fill="#fff7ed"/>
     <path d="M352 318h16M360 310v16" stroke="#f97316" stroke-width="5" stroke-linecap="round"/>
     <rect x="278" y="374" width="100" height="12" rx="6" fill="#0f2438"/>
     <rect x="300" y="386" width="56" height="8" rx="4" fill="#0f2438" opacity=".6"/>
   </g>`
);

files["stiker.svg"] = frame(
  "stiker",
  "lilac",
  `<g transform="rotate(-4 320 250)">
     <rect x="156" y="126" width="328" height="260" rx="20" fill="#ffffff" stroke="#ddd6fe" stroke-width="3"/>
     <rect x="176" y="146" width="288" height="220" rx="12" fill="none" stroke="#c4b5fd" stroke-width="2" stroke-dasharray="6 7"/>
     <circle cx="256" cy="226" r="52" fill="#f97316"/>
     <path d="M238 226l12 12 26-30" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M386 178l14 30 32 4-24 22 6 32-28-16-28 16 6-32-24-22 32-4z" fill="#8b5cf6" opacity=".85"/>
     <rect x="198" y="304" width="104" height="22" rx="11" fill="#ede9fe"/>
     <rect x="316" y="302" width="112" height="10" rx="5" fill="#ddd6fe"/>
     <rect x="316" y="320" width="76" height="8" rx="4" fill="#ede9fe"/>
   </g>`
);

files["foto.svg"] = frame(
  "foto",
  "blue",
  `<g transform="rotate(6 320 250)">
     <rect x="172" y="112" width="296" height="316" rx="12" fill="#ffffff" stroke="#cfdae5" stroke-width="2"/>
     <rect x="192" y="132" width="256" height="224" rx="6" fill="#0ea5e9"/>
     <circle cx="256" cy="194" r="26" fill="#fef3c7"/>
     <path d="M192 300l70-82 54 56 46-44 86 94v32H192z" fill="#0f766e"/>
     <path d="M192 318l66-54 52 44 56-40 82 62v20H192z" fill="#065f46"/>
     <rect x="220" y="382" width="200" height="12" rx="6" fill="#e7eef4"/>
   </g>`
);

files["jilid.svg"] = frame(
  "jilid",
  "sand",
  `<g transform="rotate(-4 320 250)">
     <rect x="186" y="102" width="278" height="306" rx="14" fill="#0f2438"/>
     <rect x="214" y="102" width="250" height="306" rx="10" fill="#ffffff" stroke="#cfdae5" stroke-width="2"/>
     <g fill="#0f2438">
       <circle cx="198" cy="138" r="9"/><circle cx="198" cy="178" r="9"/><circle cx="198" cy="218" r="9"/>
       <circle cx="198" cy="258" r="9"/><circle cx="198" cy="298" r="9"/><circle cx="198" cy="338" r="9"/>
     </g>
     <rect x="248" y="140" width="150" height="16" rx="8" fill="#0f2438"/>
     <rect x="248" y="172" width="98" height="9" rx="4.5" fill="#fdba74"/>
     <g fill="#e7eef4">
       <rect x="248" y="214" width="180" height="8" rx="4"/><rect x="248" y="234" width="180" height="8" rx="4"/>
       <rect x="248" y="254" width="140" height="8" rx="4"/><rect x="248" y="288" width="180" height="8" rx="4"/>
       <rect x="248" y="308" width="164" height="8" rx="4"/><rect x="248" y="328" width="120" height="8" rx="4"/>
     </g>
     <rect x="248" y="360" width="72" height="20" rx="6" fill="#fed7aa"/>
   </g>`
);

files["laminating.svg"] = frame(
  "laminating",
  "mint",
  `<g transform="rotate(-3 320 250)">
     <rect x="152" y="156" width="336" height="240" rx="18" fill="url(#gloss-laminating)" stroke="#6ee7b7" stroke-width="4"/>
     <rect x="184" y="190" width="272" height="172" rx="10" fill="#ffffff" opacity=".92"/>
     <rect x="214" y="220" width="120" height="14" rx="7" fill="#0f2438"/>
     <g fill="#a8bacb"><rect x="214" y="252" width="212" height="8" rx="4"/><rect x="214" y="270" width="180" height="8" rx="4"/><rect x="214" y="288" width="208" height="8" rx="4"/></g>
     <circle cx="408" cy="316" r="30" fill="#10b981"/>
     <path d="M394 316l10 10 20-22" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M172 184l42-14M450 342l-34 22" stroke="#ffffff" stroke-width="7" stroke-linecap="round" opacity=".7"/>
   </g>`
);

files["desain.svg"] = frame(
  "desain",
  "lilac",
  `<g transform="rotate(-2 320 250)">
     <rect x="158" y="150" width="310" height="226" rx="20" fill="#0f2438"/>
     <rect x="178" y="170" width="270" height="186" rx="10" fill="#fffaf5"/>
     <path d="M218 310c34-110 116-138 192-96" fill="none" stroke="#8b5cf6" stroke-width="8" stroke-linecap="round"/>
     <rect x="412" y="118" width="64" height="256" rx="30" fill="#f97316" transform="rotate(24 444 246)"/>
     <path d="M424 132l42 16-22 38-32-30z" fill="#ffd6a5" transform="rotate(24 444 246)"/>
     <circle cx="236" cy="218" r="18" fill="#fdba74"/>
     <circle cx="288" cy="196" r="10" fill="#c4b5fd"/>
     <path d="M214 338l34-34 30 20" fill="none" stroke="#f59e0b" stroke-width="5" stroke-linecap="round"/>
     <rect x="354" y="310" width="68" height="24" rx="12" fill="#ede9fe"/>
   </g>`
);

function snackPouch(color, accent, chips) {
  return `<g transform="rotate(-4 320 260)">
    <path d="M224 122h192l-16 42 16 228c-44 26-148 26-192 0l16-228z" fill="${color}" stroke="${accent}" stroke-width="3"/>
    <path d="M224 122h192l-8 24H232z" fill="${accent}" opacity=".65"/>
    <path d="M240 150h160" stroke="${accent}" stroke-width="6" stroke-linecap="round" opacity=".35"/>
    <circle cx="320" cy="252" r="78" fill="#fffaf5" opacity=".92"/>
    ${chips}
    <rect x="270" y="348" width="100" height="14" rx="7" fill="${accent}" opacity=".8"/>
    <rect x="290" y="372" width="60" height="8" rx="4" fill="${accent}" opacity=".45"/>
    <path d="M224 386c44 22 148 22 192 0" fill="none" stroke="${accent}" stroke-width="3" opacity=".4"/>
  </g>`;
}

const chipsOrange = `
  <path d="M282 236c14-26 38-30 50-8 8 16 24 14 30 4 12 20 2 44-18 56-24 14-58 2-68-20-4-10-2-20 6-32z" fill="#f59e0b"/>
  <path d="M296 244c8-12 20-14 28-4" fill="none" stroke="#fde68a" stroke-width="4" stroke-linecap="round"/>
  <circle cx="342" cy="268" r="4" fill="#b45309" opacity=".5"/>
  <circle cx="312" cy="282" r="3" fill="#b45309" opacity=".4"/>`;

files["keripik.svg"] = frame(
  "keripik",
  "orange",
  snackPouch("#f97316", "#9a3412", chipsOrange),
  `<path d="M112 192l16 6-6 16M528 146l18-6M536 300l-16 8" stroke="#f97316" stroke-width="4" stroke-linecap="round" opacity=".5"/>`
);

files["basreng.svg"] = frame(
  "basreng",
  "mint",
  snackPouch("#10b981", "#065f46", `
    <g fill="#f59e0b">
      <ellipse cx="306" cy="248" rx="38" ry="22" transform="rotate(-18 306 248)"/>
      <ellipse cx="344" cy="276" rx="28" ry="16" transform="rotate(22 344 276)" fill="#fbbf24"/>
      <ellipse cx="292" cy="294" rx="22" ry="12" transform="rotate(-8 292 294)" fill="#d97706"/>
    </g>
    <g fill="#15803d"><ellipse cx="330" cy="230" rx="9" ry="5" transform="rotate(-30 330 230)"/><ellipse cx="300" cy="276" rx="8" ry="4" transform="rotate(20 300 276)"/><ellipse cx="352" cy="300" rx="7" ry="4" transform="rotate(-15 352 300)"/></g>`),
  `<g fill="none" stroke="#10b981" stroke-width="4" stroke-linecap="round" opacity=".5">
     <path d="M112 302c14-20 34-22 48-8"/><path d="M482 174c16 8 26 24 24 42"/>
   </g>`
);

files["makaroni.svg"] = frame(
  "makaroni",
  "rose",
  snackPouch("#fb7185", "#9f1239", `
    <g fill="none" stroke="#f59e0b" stroke-width="13" stroke-linecap="round">
      <path d="M290 264c-14-18 8-36 24-24s2 34 18 32 14-28 30-26"/>
      <path d="M322 286c-10-14 8-28 20-18s0 24 14 24 14-20 26-18" stroke="#fbbf24" stroke-width="10"/>
    </g>
    <circle cx="298" cy="232" r="3" fill="#9f1239" opacity=".5"/>
    <circle cx="356" cy="278" r="3" fill="#9f1239" opacity=".5"/>`),
  `<path d="M120 150l22 14-22 12M520 338l-24 8" stroke="#fb7185" stroke-width="4" stroke-linecap="round" opacity=".5"/>`
);

files["nastar.svg"] = frame(
  "nastar",
  "lemon",
  `<g>
    <rect x="214" y="168" width="212" height="212" rx="34" fill="#fff7ed" stroke="#fcd34d" stroke-width="4" opacity=".95"/>
    <rect x="228" y="132" width="184" height="52" rx="16" fill="#f59e0b"/>
    <rect x="244" y="146" width="152" height="20" rx="9" fill="#fef3c7"/>
    <g fill="#f59e0b">
      <circle cx="278" cy="252" r="34"/><circle cx="348" cy="244" r="38"/><circle cx="306" cy="312" r="36"/><circle cx="378" cy="312" r="28"/>
    </g>
    <g fill="#fde68a">
      <circle cx="278" cy="252" r="18"/><circle cx="348" cy="244" r="20"/><circle cx="306" cy="312" r="18"/><circle cx="378" cy="312" r="14"/>
    </g>
    <g fill="#ef4444" opacity=".75"><circle cx="268" cy="244" r="4"/><circle cx="356" cy="234" r="5"/><circle cx="312" cy="320" r="4"/></g>
    <rect x="262" y="168" width="116" height="16" rx="8" fill="#fcd34d" opacity=".6"/>
  </g>
  <path d="M148 180c-22 30-22 64 0 86M492 280c20 24 20 54 4 76" fill="none" stroke="#f59e0b" stroke-width="4" stroke-linecap="round" opacity=".35"/>`
);

files["brownies.svg"] = frame(
  "brownies",
  "sand",
  `<g>
    <rect x="190" y="188" width="260" height="174" rx="18" fill="#78350f"/>
    <rect x="206" y="126" width="228" height="80" rx="12" fill="#92400e"/>
    <path d="M206 146l114 46 114-46" fill="none" stroke="#fcd34d" stroke-width="5" opacity=".7"/>
    <rect x="232" y="206" width="176" height="120" rx="10" fill="#451a03"/>
    <rect x="252" y="226" width="136" height="70" rx="8" fill="#78350f"/>
    <g fill="#fbbf24" opacity=".8"><circle cx="280" cy="248" r="4"/><circle cx="320" cy="270" r="4"/><circle cx="360" cy="244" r="4"/><circle cx="340" cy="286" r="3"/></g>
    <rect x="232" y="306" width="176" height="8" rx="4" fill="#fde68a" opacity=".5"/>
    <rect x="214" y="364" width="212" height="14" rx="7" fill="#0f2438" opacity=".15"/>
  </g>`
);

files["stik.svg"] = frame(
  "stik",
  "peach",
  snackPouch("#fbbf24", "#92400e", `
    <g fill="#fde68a" stroke="#d97706" stroke-width="2">
      <rect x="282" y="210" width="18" height="92" rx="9" transform="rotate(-26 291 256)"/>
      <rect x="318" y="204" width="18" height="100" rx="9" transform="rotate(12 327 254)"/>
      <rect x="350" y="218" width="18" height="86" rx="9" transform="rotate(34 359 261)"/>
    </g>
    <g fill="#92400e" opacity=".55"><circle cx="300" cy="248" r="3"/><circle cx="334" cy="268" r="3"/><circle cx="358" cy="252" r="2.5"/></g>`),
  `<g fill="none" stroke="#fbbf24" stroke-width="4" opacity=".6"><path d="M104 332c18 10 26 28 18 46"/><path d="M526 176c-16 12-22 32-14 50"/></g>`
);

for (const [file, svg] of Object.entries(files)) {
  fs.writeFileSync(path.join(out, "products", file), `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`);
}

const logoMark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="WARUNG FAIZ">
  <defs>
    <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fb923c"/><stop offset="1" stop-color="#ea580c"/>
    </linearGradient>
  </defs>
  <rect width="64" height="64" rx="18" fill="url(#lg)"/>
  <path d="M14 25h36l-3-9H17z" fill="#fff7ed"/>
  <path d="M16 25h32v6c0 9-7 16-16 16S16 40 16 31z" fill="#0f2438"/>
  <path d="M24 34c4-7 12-7 16 0" fill="none" stroke="#f97316" stroke-width="4" stroke-linecap="round"/>
  <circle cx="46" cy="18" r="3.5" fill="#fde68a"/>
</svg>`;
fs.writeFileSync(path.join(out, "logo-mark.svg"), `<?xml version="1.0" encoding="UTF-8"?>\n${logoMark}`);

const hero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 720" role="img" aria-label="Ilustrasi warung percetakan dan camilan">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7ed"/><stop offset="1" stop-color="#ffedd5"/></linearGradient>
  <linearGradient id="awning" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f97316"/><stop offset="1" stop-color="#ea580c"/></linearGradient>
  <filter id="soft" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#0f2438" flood-opacity=".16"/></filter>
</defs>
<rect width="900" height="720" rx="44" fill="url(#sky)"/>
<circle cx="770" cy="130" r="150" fill="#fdba74" opacity=".4"/>
<circle cx="106" cy="166" r="54" fill="#fed7aa" opacity=".7"/>
<path d="M0 560c180-70 320 26 500-16 160-38 280-104 400-52v228H0z" fill="#ffedd5"/>
<g opacity=".5" fill="#f97316">
  <circle cx="140" cy="88" r="5"/><circle cx="180" cy="58" r="3"/><circle cx="800" cy="412" r="4"/><circle cx="820" cy="448" r="3"/>
</g>

<g filter="url(#soft)">
  <rect x="150" y="240" width="600" height="370" rx="26" fill="#fffaf5"/>
  <rect x="150" y="240" width="600" height="370" rx="26" fill="none" stroke="#fed7aa" stroke-width="4"/>
  <rect x="184" y="334" width="532" height="242" rx="16" fill="#0f2438" opacity=".08"/>
  <rect x="190" y="330" width="520" height="240" rx="16" fill="#ffffff"/>
  <rect x="212" y="352" width="476" height="196" rx="10" fill="#fff7ed"/>
  <rect x="238" y="378" width="180" height="146" rx="8" fill="#ffffff" stroke="#e7eef4" stroke-width="2"/>
  <g fill="#cfdae5"><rect x="258" y="398" width="112" height="9" rx="4.5"/><rect x="258" y="418" width="140" height="8" rx="4"/><rect x="258" y="436" width="120" height="8" rx="4"/><rect x="258" y="454" width="140" height="8" rx="4"/></g>
  <rect x="258" y="486" width="62" height="20" rx="6" fill="#fdba74"/>
  <g>
    <rect x="444" y="378" width="100" height="124" rx="10" fill="#f97316"/>
    <circle cx="494" cy="420" r="30" fill="#ffedd5"/>
    <path d="M478 420c8-16 24-16 32 0" fill="none" stroke="#c2410c" stroke-width="6" stroke-linecap="round"/>
    <rect x="464" y="466" width="60" height="8" rx="4" fill="#ffedd5"/>
    <rect x="558" y="378" width="100" height="124" rx="10" fill="#10b981"/>
    <circle cx="608" cy="420" r="30" fill="#ecfdf5"/>
    <path d="M592 424l12 12 20-24" fill="none" stroke="#047857" stroke-width="6" stroke-linecap="round"/>
    <rect x="578" y="466" width="60" height="8" rx="4" fill="#ecfdf5"/>
  </g>

  <path d="M128 264c10-58 132-58 142 0z" fill="url(#awning)"/>
  <path d="M134 242h606l22 58c-22 26-58 26-80 0-22 26-58 26-80 0-22 26-58 26-80 0-22 26-58 26-80 0-22 26-58 26-80 0-22 26-58 26-80 0l-14-58z" fill="url(#awning)"/>
  <g fill="#fff7ed" opacity=".92">
    <path d="M210 242l-12 58c-8 20-26 22-40 16l8-74z"/>
    <path d="M370 242l12 58c8 20 26 22 40 16l-8-74z"/>
    <path d="M530 242l12 58c8 20 26 22 40 16l-8-74z"/>
    <path d="M690 242l12 58c8 20 26 22 40 16l-8-74z"/>
  </g>
  <rect x="350" y="126" width="200" height="76" rx="18" fill="#0f2438"/>
  <path d="M384 160c14-16 38-16 52 0M462 160c14-16 38-16 52 0" fill="none" stroke="#fde68a" stroke-width="7" stroke-linecap="round"/>
  <path d="M622 150v52M642 138v64M662 158v44" stroke="#fb923c" stroke-width="8" stroke-linecap="round"/>
</g>

<g transform="translate(84 480) rotate(-8)">
  <rect width="128" height="158" rx="16" fill="#ffffff" stroke="#fed7aa" stroke-width="3"/>
  <rect x="20" y="22" width="88" height="10" rx="5" fill="#0f2438"/>
  <g fill="#e7eef4"><rect x="20" y="48" width="88" height="7" rx="3.5"/><rect x="20" y="64" width="70" height="7" rx="3.5"/><rect x="20" y="80" width="88" height="7" rx="3.5"/></g>
  <circle cx="92" cy="124" r="16" fill="#f97316"/>
</g>
<g transform="translate(690 512) rotate(7)">
  <path d="M0 26h140l-12 30 12 168c-34 20-106 20-140 0l12-168z" fill="#f97316"/>
  <path d="M0 26h140l-5 18H5z" fill="#c2410c"/>
  <circle cx="70" cy="126" r="48" fill="#ffedd5"/>
  <path d="M50 122c8-16 32-16 40 0M56 142h28" fill="none" stroke="#c2410c" stroke-width="6" stroke-linecap="round"/>
</g>
<g transform="translate(650 300) rotate(10)">
  <rect width="78" height="104" rx="10" fill="#fffaf5" stroke="#fed7aa" stroke-width="2"/>
  <rect x="12" y="16" width="54" height="54" rx="6" fill="#bae6fd"/>
  <path d="M12 56l22-24 16 16 16-12v24H12z" fill="#0ea5e9"/>
  <rect x="18" y="82" width="42" height="6" rx="3" fill="#e7eef4"/>
</g>
<g transform="translate(120 250) rotate(-10)">
  <rect width="74" height="100" rx="10" fill="#ffffff" stroke="#ddd6fe" stroke-width="2"/>
  <circle cx="37" cy="38" r="20" fill="#8b5cf6"/>
  <path d="M27 38l7 7 14-16" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="14" y="72" width="46" height="6" rx="3" fill="#ede9fe"/>
</g>
</svg>`;
fs.writeFileSync(path.join(out, "hero-warung.svg"), `<?xml version="1.0" encoding="UTF-8"?>\n${hero}`);

console.log(`Generated ${Object.keys(files).length} product illustrations, logo, and hero.`);
