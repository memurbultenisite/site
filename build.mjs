// Memur Bülteni web sitesi üretici.
// Uygulamanın verisinden (haberler.js, ilanlar) statik bir haber sitesi üretir: dist/ klasörü.
// Kullanım: DATA_DIR=../uygulama node build.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const KOK = path.dirname(new URL(import.meta.url).pathname);
const DATA = path.resolve(process.env.DATA_DIR || path.join(KOK, "../uygulama"));
const OUT = path.join(KOK, "dist");
const SITE = "https://memurbulteni.net";
const APP = "https://app.memurbulteni.net";
const APPSTORE = "https://apps.apple.com/app/id6846193523";
const INSTAGRAM = "https://www.instagram.com/memurbulteni/";
const X = "https://x.com/memurbulteni";

function oku(dosya, ad) {
  const p = path.join(DATA, "data", dosya);
  if (!fs.existsSync(p)) return null;
  const c = { window: {} };
  vm.createContext(c);
  vm.runInContext(fs.readFileSync(p, "utf8"), c);
  return c.window[ad];
}

const H = oku("haberler.js", "MB_HABERLER") || { haberler: [] };
const IG_ILAN = (oku("ig-ilanlar.js", "MB_IG_ILANLAR") || {}).ilanlar || [];
const KPSS_ILAN = (oku("ilanlar.js", "KPSS_ILANLAR") || {}).ilanlar || [];
const ILETISIM = H.iletisim || "memurbultenisite@gmail.com";

const bugun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);

// ---------- yardımcılar ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const TR = { ç: "c", ğ: "g", ı: "i", İ: "i", ö: "o", ş: "s", ü: "u", Ç: "c", Ğ: "g", Ö: "o", Ş: "s", Ü: "u", â: "a", î: "i", û: "u" };
const slugla = (s) =>
  String(s || "")
    .replace(/[çğıİöşüÇĞÖŞÜâîû]/g, (c) => TR[c])
    .toLowerCase()
    .replace(/[’'`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+[^-]*$/, (m) => (m.length > 1 ? m : ""))
    .replace(/-+$/, "");
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const tarihYaz = (t) => { if (!t) return ""; const [y, a, g] = t.split("-").map(Number); return `${g} ${AYLAR[a - 1]} ${y}`; };
const gunFark = (t) => Math.round((Date.parse(t) - Date.parse(bugun)) / 864e5);
// Başlıklar Instagram'da BÜYÜK HARF; sitede okunur hale getir
const kucukMu = (s) => /[a-zçğıöşü]/.test(s);
function baslikDuzelt(s) {
  s = String(s || "").trim();
  if (kucukMu(s)) return s;
  // BÜYÜK HARF başlığı "Her Kelimesi Büyük" yaz (özel isimler korunur)
  const KUCUK = new Set(["ve", "ile", "ya", "veya", "de", "da", "ki", "mi", "mı", "mu", "mü", "için"]);
  const KISA = new Set(["KPSS", "EKPSS", "MEB", "SGK", "TCDD", "PTT", "DSİ", "KGM", "İŞKUR", "ÖSYM", "YKS", "ALES", "TL", "BES", "TYT", "AYT", "DGS", "YDS", "ABD", "AB", "İUP", "TÜİK", "TOKİ", "AFAD", "TRT", "THY", "TBMM", "AYM", "HSK", "EGM", "MHRS", "SMMM", "YÖK", "KİT", "İBB", "ABB", "TMO", "EÜAŞ", "BOTAŞ", "TEİAŞ", "MİT", "4/A", "4/B", "4/C", "4/D", "TÜBİTAK", "ASELSAN", "AÖF", "KDK", "SED", "KHK", "GSS", "ASM", "ÇSGB", "HMB", "OHAL", "SSK", "MAPEG", "DHMİ", "TSK", "JGK", "BİLSEM", "LGS", "MSÜ", "PMYO", "POMEM", "JSGA", "EKYS", "AGS", "ÖABT", "İHA", "PKK", "SHÇEK", "TÜRK-İŞ", "DİSK", "KESK", "ASDEP", "İLKSAN", "OYAK", "TMSF", "BDDK", "SPK", "EPDK", "RTÜK", "BTK", "KVKK", "ÇAYKUR", "TEDAŞ"]);
  let ilk = true;
  return s.split(/(\s+)/).map((w) => {
    if (/^\s+$/.test(w)) return w;
    const govde = w.replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "");
    const kok = govde.split(/[’']/)[0];
    let sonuc;
    if (KISA.has(kok)) sonuc = w.replace(govde, kok + govde.slice(kok.length).toLocaleLowerCase("tr"));
    else {
      const k = w.toLocaleLowerCase("tr");
      if (!ilk && KUCUK.has(govde.toLocaleLowerCase("tr"))) sonuc = k;
      else sonuc = k.replace(/\p{L}/u, (c) => c.toLocaleUpperCase("tr"));
    }
    if (/\p{L}/u.test(w)) ilk = false;
    return sonuc;
  }).join("");
}
// Instagram metnindeki emoji maddelerini düz HTML'e çevir
function metinHtml(m) {
  const satirlar = String(m || "").replace(/\r/g, "").split("\n");
  let html = "", liste = false;
  const kapat = () => { if (liste) { html += "</ul>"; liste = false; } };
  for (let s of satirlar) {
    s = s.trim();
    if (!s) { kapat(); continue; }
    if (/gönderiyi kaydetmeyi|takip edin|hesabını takip/i.test(s)) continue;
    const madde = s.match(/^(?:[•▪️▫️◾◽●○\-–*✅✔️☑️🔹🔸➡️👉]|\d+[.)]|\d️⃣)\s*(.*)$/u);
    const baslik = s.match(/^(?:📌|🔴|🟢|🔵|⚠️|📍|🗓️|📅|💰|📢)\s*(.+)$/u);
    if (baslik && !madde) { kapat(); html += `<h2>${esc(baslikDuzelt(baslik[1].replace(/:$/, "")))}</h2>`; continue; }
    if (madde) { if (!liste) { html += "<ul>"; liste = true; } html += `<li>${esc(madde[1])}</li>`; continue; }
    kapat();
    if (s === s.toLocaleUpperCase("tr") && s.length < 70 && /\p{L}/u.test(s)) { html += `<h2>${esc(baslikDuzelt(s.replace(/:$/, "")))}</h2>`; continue; }
    if (/^💬/.test(s)) { html += `<p class="soru">${esc(s.replace(/^💬\s*/u, ""))}</p>`; continue; }
    html += `<p>${esc(s)}</p>`;
  }
  kapat();
  return html;
}
const gorselUrl = (g) => (!g ? "" : /^https?:/.test(g) ? g : `${APP}/${g.replace(/^\//, "")}`);

// ---------- haberleri hazırla ----------
const kullanilan = new Set();
const haberler = (H.haberler || [])
  .filter((h) => h && h.baslik)
  .map((h) => {
    const baslik = baslikDuzelt(h.baslik);
    let slug = slugla(baslik) || "haber";
    const kisa = String(h.id).replace(/^ig_/, "").slice(-6);
    if (kullanilan.has(slug)) slug += "-" + kisa;
    kullanilan.add(slug);
    return { ...h, baslik, slug, url: `/haber/${slug}/`, gorsel: gorselUrl(h.gorsel), kat: h.kategori || "Genel", katSlug: slugla(h.kategori || "Genel") };
  })
  .sort((a, b) => (b.tarih + (b.saat || "")).localeCompare(a.tarih + (a.saat || "")));

const KATLAR = [...new Set(haberler.map((h) => h.kat))].sort((a, b) => haberler.filter((h) => h.kat === b).length - haberler.filter((h) => h.kat === a).length);

// ---------- açık ilanlar ----------
const ilanlar = [
  ...IG_ILAN.map((i) => ({ baslik: baslikDuzelt(i.baslik), kurum: i.kurum, il: i.il, son: i.son, kont: i.kont, url: i.haber ? haberler.find((h) => h.id === i.haber)?.url : i.url, dis: !i.haber, yer: i.yer })),
  ...KPSS_ILAN.map((i) => ({ baslik: i.baslik, kurum: i.kurum, il: i.il, son: i.son, kont: i.kont, url: i.url, dis: true, yer: i.yer })),
]
  .filter((i) => i.son && gunFark(i.son) >= 0)
  .sort((a, b) => a.son.localeCompare(b.son));

// ---------- şablon ----------
const ikon = {
  ara: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  ig: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M4 4l16 16M20 4L4 20"/></svg>',
  wa: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 01-11.6 7.1L4 20l1-4.4A8 8 0 1120 12z"/></svg>',
  link: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/></svg>',
  ok: '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  apple: '<svg viewBox="0 0 24 24" class="dolu"><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.6-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.8-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.5-1-2.5-4zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z"/></svg>',
};

function sayfa({ baslik, aciklama, yol, icerik, gorsel, tur = "website", ekHead = "", aktif = "" }) {
  const tamBaslik = baslik ? `${baslik} | Memur Bülteni` : "Memur Bülteni – Memur Haberleri, Kamu İlanları ve KPSS";
  const url = SITE + yol;
  const g = gorsel || `${SITE}/assets/paylasim.png`;
  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tamBaslik)}</title>
<meta name="description" content="${esc(aciklama)}">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Memur Bülteni">
<meta property="og:type" content="${tur}">
<meta property="og:title" content="${esc(baslik || tamBaslik)}">
<meta property="og:description" content="${esc(aciklama)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${esc(g)}">
<meta property="og:locale" content="tr_TR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@memurbulteni">
<meta name="theme-color" content="#0b2350">
<meta name="apple-itunes-app" content="app-id=6846193523">
<link rel="icon" href="/assets/icon-192.png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="Memur Bülteni" href="/rss.xml">
<link rel="stylesheet" href="/assets/site.css?v=${bugun}">
${ekHead}
</head>
<body>
<a class="atla" href="#icerik">İçeriğe geç</a>
<header class="ust">
  <div class="kap ust-i">
    <a class="logo" href="/" aria-label="Memur Bülteni ana sayfa"><img src="/assets/logo-96.png" alt="" width="40" height="40"><span><b>Memur Bülteni</b><small>Memur ve kamu haberleri</small></span></a>
    <div class="ust-sag">
      <a class="indir-k" href="${APPSTORE}" rel="noopener">${ikon.apple}<span>Uygulamayı indir</span></a>
    </div>
  </div>
  <nav class="kat-nav" aria-label="Kategoriler"><div class="kap">
    <a href="/"${aktif === "ana" ? ' aria-current="page"' : ""}>Ana Sayfa</a>
    <a href="/ilanlar/"${aktif === "ilanlar" ? ' aria-current="page"' : ""}>Açık İlanlar</a>
    ${KATLAR.map((k) => `<a href="/kategori/${slugla(k)}/"${aktif === slugla(k) ? ' aria-current="page"' : ""}>${esc(k)}</a>`).join("\n    ")}
  </div></nav>
</header>
<main id="icerik" class="kap">
${icerik}
</main>
<footer class="alt">
  <div class="kap alt-i">
    <div>
      <a class="logo" href="/"><img src="/assets/logo-96.png" alt="" width="36" height="36"><span><b>Memur Bülteni</b></span></a>
      <p>Memurları, kamu işçilerini ve kamuda çalışmak isteyenleri ilgilendiren haberler, ilanlar ve duyurular.</p>
      <p class="uyari"><b>Önemli:</b> Memur Bülteni bağımsız bir yayındır; bir devlet kurumu değildir ve hiçbir resmî kurumla bağlantısı yoktur. Başvuru, tarih ve şartlar için her zaman ilgili kurumun resmî duyurusunu esas alın.</p>
    </div>
    <div>
      <h3>Takip et</h3>
      <p class="sosyal"><a href="${INSTAGRAM}" rel="noopener">${ikon.ig} Instagram</a><a href="${X}" rel="noopener">${ikon.x} X (Twitter)</a></p>
      <h3>Uygulama</h3>
      <p class="sosyal"><a href="${APPSTORE}" rel="noopener">${ikon.apple} App Store</a><a href="${APP}" rel="noopener">${ikon.link} Web uygulaması</a></p>
    </div>
    <div>
      <h3>Kurumsal</h3>
      <p class="sosyal"><a href="/hakkimizda/">Hakkımızda</a><a href="/iletisim/">İletişim</a><a href="${APP}/gizlilik.html">Gizlilik ve KVKK</a><a href="/rss.xml">RSS</a></p>
    </div>
  </div>
  <div class="kap telif">© ${bugun.slice(0, 4)} Memur Bülteni</div>
</footer>
</body>
</html>
`;
}

const kart = (h, tip = "") => `<article class="kart ${tip}">
  <a href="${h.url}">
    ${h.gorsel ? `<div class="g"><img src="${esc(h.gorsel)}" alt="" loading="lazy" decoding="async"></div>` : `<div class="g yok"><img src="/assets/logo-96.png" alt=""></div>`}
    <div class="m"><span class="kat">${esc(h.kat)}</span>${h.sonDakika && gunFark(h.tarih) > -2 ? '<span class="sd">Son dakika</span>' : ""}
    <h3>${esc(h.baslik)}</h3>
    ${tip === "buyuk" && h.ozet ? `<p>${esc(h.ozet)}</p>` : ""}
    <time datetime="${h.tarih}">${tarihYaz(h.tarih)}</time></div>
  </a>
</article>`;

const ilanSatir = (i) => {
  const f = gunFark(i.son);
  return `<li><a href="${esc(i.url || "#")}"${i.dis ? ' rel="noopener" target="_blank"' : ""}>
    <span class="takvim${f <= 3 ? " acil" : ""}"><b>${Number(i.son.slice(8))}</b>${AYLAR[Number(i.son.slice(5, 7)) - 1].slice(0, 3)}</span>
    <span class="ib"><b>${esc(i.baslik)}</b><small>${esc([i.il && baslikDuzelt(i.il), i.kont ? `${i.kont} kişi` : "", f === 0 ? "Son gün bugün" : `${f} gün kaldı`].filter(Boolean).join(" · "))}</small></span>
  </a></li>`;
};

const uygulamaBand = `<aside class="band">
  <div><b>Memur Bülteni cebinde</b><p>Haberler, açık ilanlar, bakanlık sohbet odaları ve becayiş tek uygulamada.</p></div>
  <div class="band-d"><a class="btn koyu" href="${APPSTORE}" rel="noopener">${ikon.apple} App Store</a><a class="btn" href="${APP}" rel="noopener">Web'de aç</a></div>
</aside>`;

const yanKolon = (haric) => `<aside class="yan">
  <section class="kutu"><h2><a href="/ilanlar/">Açık İlanlar</a></h2>
    ${ilanlar.length ? `<ul class="ilan-l">${ilanlar.slice(0, 6).map(ilanSatir).join("")}</ul><a class="tumu" href="/ilanlar/">Tüm açık ilanlar (${ilanlar.length}) ${ikon.ok}</a>` : `<p class="bos">Şu an başvurusu açık ilan yok.</p>`}
  </section>
  <section class="kutu"><h2>Çok okunanlar</h2>
    <ol class="cok">${haberler.filter((h) => h.id !== haric).slice(0, 5).map((h) => `<li><a href="${h.url}">${esc(h.baslik)}</a></li>`).join("")}</ol>
  </section>
  ${uygulamaBand}
</aside>`;

// ---------- sayfalar ----------
fs.rmSync(OUT, { recursive: true, force: true });
const yaz = (yol, html) => { const p = path.join(OUT, yol, yol.endsWith(".html") || yol.endsWith(".xml") || yol.endsWith(".txt") ? "" : "index.html"); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, html); };

// ana sayfa
{
  const mansetler = haberler.filter((h) => h.manset).slice(0, 5);
  const m = mansetler.length ? mansetler : haberler.slice(0, 5);
  const mansetIds = new Set(m.map((h) => h.id));
  const son = haberler.filter((h) => !mansetIds.has(h.id)).slice(0, 18);
  const sd = haberler.filter((h) => h.sonDakika || h.manset).slice(0, 8);
  const icerik = `
  ${sd.length ? `<div class="sondakika" aria-label="Son dakika"><span class="sd-e">SON DAKİKA</span><div class="sd-k"><div class="sd-i">${[...sd, ...sd].map((h) => `<a href="${h.url}">${esc(h.baslik)}</a>`).join("")}</div></div></div>` : ""}
  <section class="manset" aria-label="Manşet">
    ${m[0] ? kart(m[0], "buyuk") : ""}
    <div class="manset-y">${m.slice(1, 5).map((h) => kart(h, "yatay")).join("")}</div>
  </section>
  <div class="duzen">
    <section>
      <h2 class="bas">Son haberler</h2>
      <div class="izgara">${son.map((h) => kart(h)).join("")}</div>
      ${KATLAR.slice(0, 3).map((k) => { const l = haberler.filter((h) => h.kat === k && !mansetIds.has(h.id)).slice(0, 3); return l.length ? `<h2 class="bas"><a href="/kategori/${slugla(k)}/">${esc(k)}</a></h2><div class="izgara">${l.map((h) => kart(h)).join("")}</div>` : ""; }).join("")}
    </section>
    ${yanKolon()}
  </div>`;
  const ld = { "@context": "https://schema.org", "@type": "WebSite", name: "Memur Bülteni", url: SITE, inLanguage: "tr" };
  yaz("/", sayfa({ aciklama: "Memur maaşları, zamlar, kamu personel alım ilanları, KPSS ve atama haberleri. Memurlar ve kamu işçileri için güncel haberler.", yol: "/", icerik, aktif: "ana", ekHead: `<script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
}

// haber sayfaları
for (const h of haberler) {
  const ilgili = haberler.filter((x) => x.id !== h.id && x.kat === h.kat).slice(0, 4);
  const ilgili2 = ilgili.length < 4 ? [...ilgili, ...haberler.filter((x) => x.id !== h.id && !ilgili.includes(x)).slice(0, 4 - ilgili.length)] : ilgili;
  const paylas = encodeURIComponent(SITE + h.url);
  const pb = encodeURIComponent(h.baslik);
  const kaynakAd = h.kaynakUrl?.includes("instagram.com") ? "Instagram paylaşımı" : h.kaynakUrl?.includes("x.com") ? "X paylaşımı" : "Kaynak";
  const icerik = `
  <nav class="iz" aria-label="Konum"><a href="/">Ana Sayfa</a> ${ikon.ok} <a href="/kategori/${h.katSlug}/">${esc(h.kat)}</a></nav>
  <div class="duzen">
    <article class="haber">
      <header>
        <span class="kat">${esc(h.kat)}</span>
        <h1>${esc(h.baslik)}</h1>
        ${h.ozet ? `<p class="ozet">${esc(h.ozet)}</p>` : ""}
        <div class="bilgi"><time datetime="${h.tarih}${h.saat ? "T" + h.saat : ""}">${tarihYaz(h.tarih)}${h.saat ? " · " + h.saat : ""}</time><span>Memur Bülteni</span></div>
      </header>
      ${h.gorsel ? `<figure><img src="${esc(h.gorsel)}" alt="${esc(h.baslik)}"></figure>` : ""}
      <div class="metin">${metinHtml(h.metin)}</div>
      ${h.kaynakUrl ? `<p class="kaynak">${ikon.link} <a href="${esc(h.kaynakUrl)}" rel="noopener" target="_blank">${kaynakAd}</a></p>` : ""}
      <p class="not">Başvuru, tarih ve şartlar için ilgili kurumun resmî duyurusunu esas alın.</p>
      <div class="paylas"><span>Paylaş:</span>
        <a href="https://wa.me/?text=${pb}%20${paylas}" rel="noopener" target="_blank" aria-label="WhatsApp'ta paylaş">${ikon.wa}</a>
        <a href="https://x.com/intent/post?text=${pb}&url=${paylas}" rel="noopener" target="_blank" aria-label="X'te paylaş">${ikon.x}</a>
        <button type="button" aria-label="Bağlantıyı kopyala" onclick="navigator.clipboard&&navigator.clipboard.writeText(location.href).then(()=>{this.classList.add('tamam');setTimeout(()=>this.classList.remove('tamam'),1500)})">${ikon.link}</button>
      </div>
      ${uygulamaBand}
      ${ilgili2.length ? `<h2 class="bas">İlgili haberler</h2><div class="izgara iki">${ilgili2.map((x) => kart(x)).join("")}</div>` : ""}
    </article>
    ${yanKolon(h.id)}
  </div>`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: h.baslik.slice(0, 110),
    description: h.ozet || "",
    image: h.gorsel ? [h.gorsel] : undefined,
    datePublished: `${h.tarih}T${h.saat || "09:00"}:00+03:00`,
    dateModified: `${h.tarih}T${h.saat || "09:00"}:00+03:00`,
    mainEntityOfPage: SITE + h.url,
    articleSection: h.kat,
    inLanguage: "tr",
    author: { "@type": "Organization", name: "Memur Bülteni", url: SITE },
    publisher: { "@type": "Organization", name: "Memur Bülteni", logo: { "@type": "ImageObject", url: `${SITE}/assets/icon-192.png` } },
  };
  yaz(h.url, sayfa({ baslik: h.baslik, aciklama: (h.ozet || h.metin || "").replace(/\s+/g, " ").slice(0, 155), yol: h.url, icerik, gorsel: h.gorsel, tur: "article", aktif: h.katSlug, ekHead: `<meta property="article:published_time" content="${h.tarih}T${h.saat || "09:00"}:00+03:00"><meta property="article:section" content="${esc(h.kat)}"><script type="application/ld+json">${JSON.stringify(ld)}</script>` }));
}

// kategori sayfaları
for (const k of KATLAR) {
  const l = haberler.filter((h) => h.kat === k);
  const icerik = `<h1 class="sb">${esc(k)} haberleri</h1><div class="duzen"><section><div class="izgara">${l.map((h) => kart(h)).join("")}</div></section>${yanKolon()}</div>`;
  yaz(`/kategori/${slugla(k)}/`, sayfa({ baslik: `${k} Haberleri`, aciklama: `Memur Bülteni ${k} haberleri: en güncel gelişmeler ve duyurular.`, yol: `/kategori/${slugla(k)}/`, icerik, aktif: slugla(k) }));
}

// ilanlar
{
  const hafta = ilanlar.filter((i) => gunFark(i.son) <= 7), sonra = ilanlar.filter((i) => gunFark(i.son) > 7);
  const icerik = `<h1 class="sb">Başvurusu açık kamu ilanları</h1>
  <p class="aciklama">${ilanlar.length} açık ilan · Son güncelleme: ${tarihYaz(bugun)}. Başvurudan önce ilgili kurumun resmî ilanını mutlaka kontrol edin.</p>
  <div class="duzen"><section>
    ${hafta.length ? `<h2 class="bas">Bu hafta kapanıyor</h2><ul class="ilan-l genis">${hafta.map(ilanSatir).join("")}</ul>` : ""}
    ${sonra.length ? `<h2 class="bas">Başvurusu açık</h2><ul class="ilan-l genis">${sonra.map(ilanSatir).join("")}</ul>` : ""}
    ${!ilanlar.length ? `<p class="bos">Şu an başvurusu açık ilan yok. Yeni ilanlar için Instagram'da @memurbulteni'yi takip et.</p>` : ""}
  </section>${yanKolon()}</div>`;
  yaz("/ilanlar/", sayfa({ baslik: "Açık Kamu İlanları", aciklama: "Başvurusu devam eden kamu personel alımı ilanları: son başvuru tarihleri, kontenjanlar ve şartlar.", yol: "/ilanlar/", icerik, aktif: "ilanlar" }));
}

// kurumsal
yaz("/hakkimizda/", sayfa({ baslik: "Hakkımızda", aciklama: "Memur Bülteni hakkında.", yol: "/hakkimizda/", icerik: `<article class="haber duz"><h1>Hakkımızda</h1><div class="metin">
<p>Memur Bülteni; memurları, kamu işçilerini ve kamuda çalışmak isteyenleri ilgilendiren haberleri, personel alım ilanlarını ve duyuruları tek yerde toplayan bağımsız bir yayındır. Instagram ve X'te yüz binlerce takipçiye ulaşıyoruz.</p>
<h2>Bilgi kaynaklarımız</h2><ul>
<li>Kamu ilanları: <a href="https://www.ilan.gov.tr" rel="noopener">ilan.gov.tr</a></li>
<li>Resmî Gazete: <a href="https://www.resmigazete.gov.tr" rel="noopener">resmigazete.gov.tr</a></li>
<li>İŞKUR: <a href="https://www.iskur.gov.tr" rel="noopener">iskur.gov.tr</a></li>
<li>Mevzuat: <a href="https://www.mevzuat.gov.tr" rel="noopener">mevzuat.gov.tr</a></li>
<li>Bakanlık ve kurumların resmî internet siteleri</li></ul>
<h2>Önemli bilgilendirme</h2><p>Memur Bülteni bir devlet kurumu değildir ve hiçbir resmî kurumla bağlantısı yoktur. Başvuru, tarih ve şartlar için her zaman ilgili kurumun kendi resmî duyurusunu esas alın.</p>
</div></article>` }));
yaz("/iletisim/", sayfa({ baslik: "İletişim", aciklama: "Memur Bülteni iletişim bilgileri.", yol: "/iletisim/", icerik: `<article class="haber duz"><h1>İletişim</h1><div class="metin">
<p>Haber ihbarı, düzeltme talebi ve iş birlikleri için bize yazabilirsin.</p>
<ul><li>E-posta: <a href="mailto:${esc(ILETISIM)}">${esc(ILETISIM)}</a></li><li>Instagram: <a href="${INSTAGRAM}" rel="noopener">@memurbulteni</a></li><li>X: <a href="${X}" rel="noopener">@memurbulteni</a></li></ul>
</div></article>` }));
yaz("/404.html", sayfa({ baslik: "Sayfa bulunamadı", aciklama: "Aradığın sayfa bulunamadı.", yol: "/404.html", icerik: `<article class="haber duz"><h1>Sayfa bulunamadı</h1><p>Aradığın sayfa kaldırılmış ya da adresi değişmiş olabilir.</p><p><a class="btn koyu" href="/">Ana sayfaya dön</a></p><h2 class="bas">Son haberler</h2><div class="izgara">${haberler.slice(0, 6).map((h) => kart(h)).join("")}</div></article>` }));

// sitemap, rss, robots
const urls = ["/", "/ilanlar/", "/hakkimizda/", "/iletisim/", ...KATLAR.map((k) => `/kategori/${slugla(k)}/`)];
yaz("/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${bugun}</lastmod></url>`).join("\n")}
${haberler.map((h) => `<url><loc>${SITE}${h.url}</loc><lastmod>${h.tarih}</lastmod></url>`).join("\n")}
</urlset>
`);
yaz("/rss.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Memur Bülteni</title><link>${SITE}/</link><description>Memur ve kamu haberleri</description><language>tr</language>
${haberler.slice(0, 40).map((h) => `<item><title>${esc(h.baslik)}</title><link>${SITE}${h.url}</link><guid>${SITE}${h.url}</guid><pubDate>${new Date(`${h.tarih}T${h.saat || "09:00"}:00+03:00`).toUTCString()}</pubDate><category>${esc(h.kat)}</category><description>${esc(h.ozet || "")}</description></item>`).join("\n")}
</channel></rss>
`);
yaz("/robots.txt", `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, "CNAME"), "memurbulteni.net\n");
fs.writeFileSync(path.join(OUT, ".nojekyll"), "");
fs.cpSync(path.join(KOK, "assets"), path.join(OUT, "assets"), { recursive: true });

console.log(`Site üretildi: ${haberler.length} haber, ${KATLAR.length} kategori, ${ilanlar.length} açık ilan.`);
