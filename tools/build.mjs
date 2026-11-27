import fs from "node:fs";

import path from "node:path";
import { fileURLToPath } from "node:url";
const base = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let out = fs.readFileSync(`${base}/original/index.html`, "utf8");
const css = fs.readFileSync(`${base}/src/enhance.css`, "utf8");
const css3 = fs.readFileSync(`${base}/src/enhance-v3.css`, "utf8");
const js = fs.readFileSync(`${base}/src/enhance.js`, "utf8");
const scene = fs.readFileSync(`${base}/src/scene3d.js`, "utf8");

function once(re, repl) {
  if (!re.test(out)) { console.error("pattern not found:", re); process.exit(1); }
  out = out.replace(re, typeof repl === "function" ? repl : () => repl);
}

/* ---- фото (Unsplash, бесплатная лицензия) ---- */
const U = (id, w, h, q = 72) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${h}&q=${q}`;
const P = {
  hero: "photo-1666975823342-3b755b3784d4",   // Астана, Байтерек
  flag: "photo-1679480117053-5548aa9bced4",   // флаг Казахстана
  steppe: "photo-1619265180726-6c11823ebf6a", // всадники в степи
  akorda: "photo-1557841066-eefe351308b3",    // Акорда ночью
  gavel: "photo-1593115057322-e94b77572f20",  // судейский молоток
  books: "photo-1524402047183-7ad30c377059",  // юридические книги
  study: "photo-1610050731641-f855ccdaf3f6",  // конспект, учёба
  notes: "photo-1423592707957-3b212afa6733",  // книги и блокнот
  themis: "photo-1589578527966-fdac0f44566c", // Фемида
};
const media = (id, alt) => `<div class="topic-media"><img src="${U(id, 720, 440)}" srcset="${U(id, 480, 300)} 480w, ${U(id, 720, 440)} 720w, ${U(id, 1000, 610)} 1000w" sizes="(max-width: 650px) 92vw, (max-width: 900px) 46vw, 290px" alt="${alt}" loading="lazy" decoding="async"></div>`;
const band = (id, alt, num) => `<figure class="photo-band"><img src="${U(id, 1600, 700, 70)}" srcset="${U(id, 800, 400, 70)} 800w, ${U(id, 1600, 700, 70)} 1600w, ${U(id, 2200, 900, 68)} 2200w" sizes="(max-width: 1200px) 96vw, 1160px" alt="${alt}" loading="lazy" decoding="async"><div class="band-chip"><b>§</b>${num}</div><div class="band-mark" aria-hidden="true">§</div></figure>`;

// 1. убрать служебные вставки Netlify
once(/\n<!-- This site is hosted on Netlify\.[\s\S]*?-->/, "");
once(/<script async src="\/\.netlify\/scripts\/hud[^>]*><\/script>/, "");

// 2. ранний скрипт + карта модулей three.js + предподключения
const headJs = `  <script>
    (function(){var r=document.documentElement;r.classList.add('js-anim');
    var seen=false;try{seen=sessionStorage.getItem('qanun_intro_seen')==='1'}catch(e){}
    var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(seen||rm)r.classList.add('no-intro');else r.classList.add('intro-on');
    setTimeout(function(){r.classList.add('hero-ready');r.classList.remove('intro-on');},4500);})();
  </script>
  <link rel="preconnect" href="https://images.unsplash.com" crossorigin>
  <link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
  <script type="importmap">
    { "imports": { "three": "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js",
                   "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/" } }
  </script>
`;
once(/(<meta name="description"[^>]*>\n)/, (m) => m + headJs);

// 3. стили
once(/\n  <\/style>\n<\/head>/, "\n" + css + "\n" + css3 + "\n  </style>\n</head>");

// 4. интро, фон, полоса прогресса
once(/<body>\n/, `<body>
  <div class="intro" id="intro" aria-hidden="true">
    <div class="intro-glow"></div>
    <div class="intro-inner">
      <svg class="intro-mark" viewBox="0 0 64 64"><rect class="fill" x="3" y="3" width="58" height="58" rx="16"/><rect x="3" y="3" width="58" height="58" rx="16" pathLength="100"/><text x="32" y="44" text-anchor="middle">Q</text></svg>
      <div class="intro-word"><span style="--i:0">Q</span><span style="--i:1">A</span><span style="--i:2">N</span><span style="--i:3">U</span><span style="--i:4">N</span><b style="--i:5">.</b></div>
      <div class="intro-line"><i></i></div>
      <div class="intro-sub">STUDY SMART · 2026</div>
    </div>
  </div>
  <div class="page-bg" aria-hidden="true"><i></i><i></i><i></i></div>
  <div class="scroll-progress" aria-hidden="true"></div>
`);

// 5. шапка
once(/<header class="topbar">/, '<header class="topbar is-top">');

// 6. фон первого экрана: фото Астаны + слои
once(/<section class="hero section-wrap" id="home">/, `<section class="hero section-wrap" id="home">
      <div class="hero-bg" aria-hidden="true">
        <img class="hero-photo" src="${U(P.hero, 1800, 1100, 65)}" srcset="${U(P.hero, 900, 700, 65)} 900w, ${U(P.hero, 1800, 1100, 65)} 1800w, ${U(P.hero, 2400, 1400, 62)} 2400w" sizes="100vw" alt="" fetchpriority="high" decoding="async">
        <div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div><div class="blob b4"></div>
        <div class="hero-grid"></div>
        <canvas id="heroCanvas"></canvas>
        <div class="grain"></div>
      </div>`);

// 7. документ (запасной вариант без WebGL) + контейнер 3D-книги + подсказка
once(/<div class="document-card">/, '<div class="doc-float"><div class="document-card"><div class="doc-glare"></div>');
once(/(<div class="doc-footer">REPUBLIC OF KAZAKHSTAN<\/div>\n\s*<\/div>)/, (m) => m + "</div>");
once(/(<div class="floating-tag tag-bottom">[^\n]*<\/div>)/, (m) => m + `
        <div class="book3d" id="book3d" aria-hidden="true"></div>
        <div class="book-hint" data-ru="Нажми на книгу — она откроется" data-kk="Кітапты бас — ол ашылады">Нажми на книгу — она откроется</div>`);

// 8. фото в карточках тем
const topicPhotos = [
  [P.flag, "Государственный флаг Республики Казахстан"],
  [P.steppe, "Всадники в казахской степи — образ свободы"],
  [P.akorda, "Акорда — резиденция Президента в Астане"],
  [P.gavel, "Судейский молоток"],
];
let ti = 0;
out = out.replace(/(<article class="topic-card(?: topic-featured)?">)\n/g, (m, tag) => {
  const [id, alt] = topicPhotos[ti++] || topicPhotos[0];
  return `${tag}\n          ${media(id, alt)}\n`;
});
if (ti !== 4) { console.error("topic cards:", ti); process.exit(1); }

// 9. фото-полосы в разделах
once(/(\n\s*)<div class="dictionary-tools">/, (m, ws) => `${ws}${band(P.books, "Юридические книги на полке библиотеки", "02")}${ws}<div class="dictionary-tools">`);
once(/(\n\s*)<div class="source-grid">/, (m, ws) => `${ws}${band(P.notes, "Книги и конспект — работа с правовыми источниками", "04")}${ws}<div class="source-grid">`);
once(/<div class="quiz-intro">/, `<div class="quiz-intro" style="--quiz-photo:url('${U(P.study, 900, 1200, 65)}')">`);

// 10. бегущая строка + фото Фемиды в финале
const words = ["QANUN", "КОНСТИТУЦИЯ", "ҚҰҚЫҚ", "ПРАВО", "ЗАҢ", "ЗНАНИЕ"];
const group = words.map((w) => `<span>${w}</span><i>§</i>`).join("");
once(/<section class="closing section-wrap">/, `<div class="marquee" aria-hidden="true">
      <div class="marquee-track"><div class="marquee-group">${group}</div><div class="marquee-group">${group}</div></div>
    </div>

    <section class="closing section-wrap" style="--closing-photo:url('${U(P.themis, 1800, 900, 62)}')">`);

// 11. подпись к фото в подвале
once(/(\n\s*)<span>© 2026 QANUN<\/span>/, (m, ws) => `${ws}<span class="photo-credit">Фото: <a href="https://unsplash.com" target="_blank" rel="noopener">Unsplash</a></span>${ws}<span>© 2026 QANUN</span>`);

// 12. скрипты: плавная прокрутка, эффекты, 3D-сцена
once(/\n<\/body>/, `\n  <script src="https://unpkg.com/lenis@1.1.13/dist/lenis.min.js"></script>\n` + js + scene + "</body>");

fs.writeFileSync(`${base}/index.html`, out);
fs.mkdirSync(`${base}/deploy`, { recursive: true });
fs.writeFileSync(`${base}/deploy/index.html`, out);
console.log("ok", out.length, "netlify refs:", (out.match(/netlify/gi) || []).length);
