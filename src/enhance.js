
  <script>
    /* ==========================================================================
       QANUN 2.0 — АНИМАЦИИ И ИНТЕРАКТИВНЫЕ ЭФФЕКТЫ
       ========================================================================== */
    (function () {
      const d = document, root = d.documentElement;
      const q = (s, c = d) => c.querySelector(s);
      const qa = (s, c = d) => [...c.querySelectorAll(s)];
      const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
      const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

      /* ---------- Заголовок первого экрана: разбивка на слова ---------- */
      function splitHero() {
        const h = q(".hero h1");
        if (!h || h.querySelector(".w")) return;
        let i = 0;
        const wrap = (text, cls) => {
          const frag = d.createDocumentFragment();
          text.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(" "); return; }
            const w = d.createElement("span"); w.className = "w";
            const wi = d.createElement("span"); wi.className = "wi" + (cls ? " " + cls : "");
            wi.style.setProperty("--i", i++); wi.textContent = part;
            w.append(wi); frag.append(w);
          });
          return frag;
        };
        [...h.childNodes].forEach(n => {
          if (n.nodeType === 3) n.replaceWith(wrap(n.textContent));
          else if (n.nodeName === "SPAN") { const t = n.textContent; n.textContent = ""; n.className = "grad-line"; n.append(wrap(t, "grad")); }
        });
      }
      splitHero();
      const langBtn = q("#langToggle");
      if (langBtn) langBtn.addEventListener("click", () => setTimeout(splitHero, 0));

      /* ---------- Интро-заставка ---------- */
      const intro = q("#intro");
      let heroStarted = false;
      function startHero() {
        if (heroStarted) return;
        heroStarted = true;
        root.classList.add("hero-ready");
        initReveal();
      }
      if (!intro || reduce || root.classList.contains("no-intro")) {
        if (intro) intro.remove();
        root.classList.remove("intro-on");
        startHero();
      } else {
        let finished = false;
        const finish = () => {
          if (finished) return; finished = true;
          const wait = Math.max(0, 1900 - performance.now());
          setTimeout(() => {
            intro.classList.add("done");
            root.classList.remove("intro-on");
            try { sessionStorage.setItem("qanun_intro_seen", "1"); } catch (e) {}
            setTimeout(startHero, 280);
            setTimeout(() => intro.remove(), 1200);
          }, wait);
        };
        if (d.readyState === "complete") finish(); else addEventListener("load", finish, { once: true });
        setTimeout(finish, 2600);
      }

      /* ---------- Появление блоков при прокрутке ---------- */
      function initReveal() {
        const sel = [
          ".stats-strip > div", ".section-heading > div", ".section-heading > p", ".notice", ".topic-card",
          ".article-navigator", ".official-link-row", ".dictionary-tools", ".filter-row", ".quiz-intro", ".quiz-card",
          ".source-card", ".source-disclaimer", ".marquee", ".closing-mark", ".closing > div:not(.closing-mark)", ".photo-band"
        ].join(",");
        const items = qa(sel);
        items.forEach(elm => {
          const sibs = [...elm.parentElement.children].filter(c => c.matches(sel));
          elm.style.setProperty("--d", (Math.min(sibs.indexOf(elm), 6) * 0.1).toFixed(2) + "s");
          elm.classList.add("rv");
          if (elm.matches(".topic-card, .source-card, .stats-strip > div, .photo-band, .quiz-card, .quiz-intro")) elm.classList.add("flip");
        });
        if (reduce || !("IntersectionObserver" in window)) { items.forEach(e => e.classList.add("in")); countStats(); return; }
        const io = new IntersectionObserver(entries => {
          entries.forEach(en => {
            if (!en.isIntersecting) return;
            en.target.classList.add("in");
            io.unobserve(en.target);
            if (en.target.closest(".stats-strip")) countStats();
          });
        }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
        // ждём кадр, чтобы стартовое состояние успело примениться
        requestAnimationFrame(() => items.forEach(e => io.observe(e)));
      }

      /* ---------- Счётчики прогресса ---------- */
      let counting = false, counted = false;
      function countStats() {
        if (counted) return; counted = true;
        const els = ["statTopics", "statTerms", "statBest"].map(id => d.getElementById(id)).filter(Boolean);
        if (reduce) return;
        counting = true;
        const data = els.map(e => { const m = e.textContent.match(/^(\d+)(.*)$/); return m ? { e, n: +m[1], rest: m[2] } : null; }).filter(Boolean);
        const t0 = performance.now(), dur = 1300;
        (function frame(t) {
          const p = clamp((t - t0) / dur, 0, 1), k = 1 - Math.pow(1 - p, 4);
          data.forEach(o => { o.e.textContent = Math.round(o.n * k) + o.rest; });
          if (p < 1) requestAnimationFrame(frame); else { data.forEach(o => { o.e.textContent = o.n + o.rest; }); counting = false; }
        })(t0);
      }
      ["statTopics", "statTerms", "statBest"].forEach(id => {
        const e = d.getElementById(id); if (!e) return;
        let last = e.textContent;
        new MutationObserver(() => {
          if (counting || e.textContent === last) return;
          last = e.textContent;
          e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop");
        }).observe(e, { childList: true, characterData: true, subtree: true });
      });

      /* ---------- Шапка, полоса прогресса, бегущая строка ---------- */
      const topbar = q(".topbar"), hero = q(".hero"), bar = q(".scroll-progress"), marquee = q(".marquee");
      let lastY = scrollY, skew = 0, ticking = false, navLockUntil = 0;
      // во время перехода по пунктам меню шапку не прячем
      const lockNav = () => { navLockUntil = performance.now() + 2000; };
      d.addEventListener("click", e => { if (e.target.closest && e.target.closest('a[href^="#"], [data-topic], .chip')) lockNav(); }, true);
      function onScroll() {
        const y = scrollY;
        const heroEnd = hero ? hero.offsetTop + hero.offsetHeight - (topbar ? topbar.offsetHeight : 0) - 10 : 0;
        if (topbar) {
          topbar.classList.toggle("is-top", y < heroEnd);
          topbar.classList.toggle("scrolled", y > 8);
          // шапка прячется при прокрутке вниз и возвращается при прокрутке вверх
          const delta = y - lastY, menuOpen = d.getElementById("nav")?.classList.contains("open");
          if (y < heroEnd || delta < -3 || menuOpen || performance.now() < navLockUntil) topbar.classList.remove("nav-hidden");
          else if (delta > 5 && y > heroEnd + 240) topbar.classList.add("nav-hidden");
        }
        if (bar) {
          const max = root.scrollHeight - innerHeight;
          bar.style.transform = `scaleX(${max > 0 ? clamp(y / max, 0, 1) : 0})`;
        }
        if (marquee && !reduce) {
          skew = clamp((y - lastY) * 0.25, -10, 10);
          marquee.style.setProperty("--skew", (-skew).toFixed(2) + "deg");
          clearTimeout(onScroll.t);
          onScroll.t = setTimeout(() => marquee.style.setProperty("--skew", "0deg"), 120);
        }
        lastY = y; ticking = false;
      }
      addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
      addEventListener("resize", onScroll);
      onScroll();

      /* ---------- Активный пункт меню ---------- */
      if ("IntersectionObserver" in window) {
        const links = qa(".nav a[href^='#']");
        const map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
        const navIO = new IntersectionObserver(entries => {
          entries.forEach(en => {
            if (!en.isIntersecting) return;
            links.forEach(a => a.classList.remove("active"));
            const a = map.get(en.target.id); if (a) a.classList.add("active");
          });
        }, { rootMargin: "-45% 0px -50% 0px" });
        map.forEach((a, id) => { const s = d.getElementById(id); if (s) navIO.observe(s); });
        if (hero) new IntersectionObserver(([en]) => { if (en.isIntersecting) links.forEach(a => a.classList.remove("active")); }, { rootMargin: "-45% 0px -50% 0px" }).observe(hero);
      }

      /* ---------- Волна (ripple) при нажатии ---------- */
      d.addEventListener("pointerdown", e => {
        if (reduce) return;
        const t = e.target.closest(".button, .chip, .filter-chip, .mode-btn, .answer-option, .reset-link, .lang-toggle, .term-button");
        if (!t || t.disabled) return;
        const r = t.getBoundingClientRect(), size = Math.max(r.width, r.height) * 2.2;
        const s = d.createElement("span");
        s.className = "ripple";
        s.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - r.left - size / 2}px;top:${e.clientY - r.top - size / 2}px`;
        t.append(s);
        setTimeout(() => s.remove(), 750);
      });

      /* ==========================================================================
         ПРУЖИННАЯ ФИЗИКА: каждое движение — затухающий осциллятор
         (масса · жёсткость · трение), поэтому всё «доезжает» с лёгким перелётом
         ========================================================================== */
      const Physics = (() => {
        const bodies = new Set(); let raf = null, last = 0;
        class Spring {
          constructor(v = 0, k = 170, c = 16) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.c = c; }
          step(dt) { const a = -this.k * (this.v - this.t) - this.c * this.vel; this.vel += a * dt; this.v += this.vel * dt; }
          get rest() { return Math.abs(this.vel) < 0.002 && Math.abs(this.v - this.t) < 0.002; }
        }
        function body(springs, apply) {
          const b = { s: springs, apply, wake() { bodies.add(b); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } } };
          return b;
        }
        function tick(now) {
          let dt = Math.min((now - last) / 1000, 1 / 30); last = now;
          const sub = 3; dt /= sub;
          bodies.forEach(b => {
            const list = Object.values(b.s);
            for (let i = 0; i < sub; i++) list.forEach(s => s.step(dt));
            b.apply(b.s);
            if (list.every(s => s.rest)) { list.forEach(s => { s.v = s.t; s.vel = 0; }); b.apply(b.s); bodies.delete(b); }
          });
          raf = bodies.size ? requestAnimationFrame(tick) : null;
        }
        return { Spring, body };
      })();
      const { Spring } = Physics;

      if (finePointer && !reduce) {
        /* ---------- Подсветка карточек ---------- */
        const spotSel = ".topic-card, .source-card, .article-result, .quiz-card, .article-navigator, .official-link-row, .quiz-intro, .term-item, .flashcard, .photo-band";
        d.addEventListener("pointermove", e => {
          const c = e.target.closest && e.target.closest(spotSel);
          if (!c) return;
          const r = c.getBoundingClientRect();
          c.style.setProperty("--mx", (e.clientX - r.left) + "px");
          c.style.setProperty("--my", (e.clientY - r.top) + "px");
        }, { passive: true });

        /* ---------- 3D-наклон карточек на пружинах + параллакс фото внутри ---------- */
        qa(".topic-card, .source-card, .photo-band").forEach(card => {
          card.classList.add("phys-t");
          const img = card.querySelector(".topic-media img, .photo-band img");
          const band = card.classList.contains("photo-band");
          const b = Physics.body({ rx: new Spring(0, 180, 14), ry: new Spring(0, 180, 14), lift: new Spring(0, 200, 18), sc: new Spring(1, 220, 16) }, s => {
            const resting = Math.abs(s.rx.v) < 0.01 && Math.abs(s.ry.v) < 0.01 && Math.abs(s.lift.v) < 0.05 && Math.abs(s.sc.v - 1) < 0.001;
            card.style.transform = resting ? "" : `perspective(900px) rotateX(${s.rx.v.toFixed(2)}deg) rotateY(${s.ry.v.toFixed(2)}deg) translateY(${s.lift.v.toFixed(2)}px) scale(${s.sc.v.toFixed(4)})`;
            if (img) { img.style.setProperty("--ix", (s.ry.v * -1.6).toFixed(2) + "px"); img.style.setProperty("--iy", (s.rx.v * 1.6).toFixed(2) + "px"); }
          });
          card.addEventListener("pointermove", e => {
            const r = card.getBoundingClientRect();
            const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
            const k = band ? 0.45 : 1;
            b.s.rx.t = -y * 10 * k; b.s.ry.t = x * 12 * k; b.s.lift.t = band ? 0 : -8; b.s.sc.t = band ? 1.01 : 1.015;
            b.wake();
          });
          card.addEventListener("pointerleave", () => { b.s.rx.t = 0; b.s.ry.t = 0; b.s.lift.t = 0; b.s.sc.t = 1; b.wake(); });
          card.addEventListener("pointerdown", () => { b.s.sc.vel -= 0.9; b.wake(); });
        });

        /* ---------- Магнитные кнопки на пружинах (с перелётом при отпускании) ---------- */
        qa(".hero .button-primary, .hero .text-link, .header-cta, .closing .button, #restartWithTopic, .lang-toggle").forEach(btn => {
          btn.classList.add("phys-m");
          const b = Physics.body({ x: new Spring(0, 260, 11), y: new Spring(0, 260, 11) }, s => {
            btn.style.translate = Math.abs(s.x.v) < 0.05 && Math.abs(s.y.v) < 0.05 ? "" : `${s.x.v.toFixed(2)}px ${s.y.v.toFixed(2)}px`;
          });
          btn.addEventListener("pointermove", e => {
            const r = btn.getBoundingClientRect();
            b.s.x.t = (e.clientX - r.left - r.width / 2) * 0.26; b.s.y.t = (e.clientY - r.top - r.height / 2) * 0.36; b.wake();
          });
          btn.addEventListener("pointerleave", () => { b.s.x.t = 0; b.s.y.t = 0; b.wake(); });
        });

        /* ---------- Параллакс первого экрана на пружинах ---------- */
        const bg = q(".hero-bg"), card = q(".document-card"), tags = qa(".floating-tag");
        if (hero && bg) {
          const b = Physics.body({ x: new Spring(0, 40, 9), y: new Spring(0, 40, 9) }, s => {
            bg.style.setProperty("--px", s.x.v.toFixed(4)); bg.style.setProperty("--py", s.y.v.toFixed(4));
            tags.forEach((t, i) => { const k = i ? -30 : 38; t.style.setProperty("--tx", (s.x.v * k).toFixed(2)); t.style.setProperty("--ty", (s.y.v * k).toFixed(2)); });
            if (card && !root.classList.contains("has-3d")) {
              card.style.transform = `perspective(1000px) rotate(-4deg) rotateX(${(-s.y.v * 16).toFixed(2)}deg) rotateY(${(s.x.v * 22).toFixed(2)}deg)`;
              card.style.setProperty("--gx", (50 + s.x.v * 120).toFixed(1) + "%"); card.style.setProperty("--gy", (30 + s.y.v * 120).toFixed(1) + "%");
            }
          });
          hero.addEventListener("pointermove", e => {
            const r = hero.getBoundingClientRect();
            b.s.x.t = (e.clientX - r.left) / r.width - 0.5; b.s.y.t = (e.clientY - r.top) / r.height - 0.5; b.wake();
          });
          hero.addEventListener("pointerleave", () => { b.s.x.t = 0; b.s.y.t = 0; b.wake(); });
        }
      }

      /* ==========================================================================
         ПЛАВНАЯ ПРОКРУТКА (Lenis) — инерция колеса как у дорогих сайтов
         ========================================================================== */
      let lenis = null;
      if (!reduce && window.Lenis) {
        try {
          lenis = new window.Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true });
          root.classList.add("smooth-on");
          const loop = t => { lenis.raf(t); requestAnimationFrame(loop); };
          requestAnimationFrame(loop);
          const offset = () => -((q(".topbar") || {}).offsetHeight || 78) - 8;
          // якорные ссылки
          d.addEventListener("click", e => {
            const a = e.target.closest && e.target.closest('a[href^="#"]');
            if (!a) return;
            const id = a.getAttribute("href").slice(1);
            const target = id ? d.getElementById(id) : null;
            if (!target && id) return;
            e.preventDefault();
            lenis.scrollTo(target || 0, { offset: target ? offset() : 0, duration: 1.4 });
          });
          // программная прокрутка исходного кода (goToSection) — тоже через Lenis
          const nativeSIV = Element.prototype.scrollIntoView;
          Element.prototype.scrollIntoView = function (opt) {
            const smooth = opt && typeof opt === "object" && opt.behavior === "smooth";
            const block = opt && typeof opt === "object" ? opt.block : undefined;
            if (smooth && (!block || block === "start")) { lenis.scrollTo(this, { offset: offset(), duration: 1.3 }); return; }
            return nativeSIV.apply(this, arguments);
          };
          // не крутим страницу под открытым окном и во время интро
          const syncStop = () => {
            const modalOpen = qa(".modal-backdrop").some(m => !m.hidden);
            if (modalOpen || root.classList.contains("intro-on")) lenis.stop(); else lenis.start();
          };
          qa(".modal-backdrop").forEach(m => new MutationObserver(syncStop).observe(m, { attributes: true, attributeFilter: ["hidden"] }));
          new MutationObserver(syncStop).observe(root, { attributes: true, attributeFilter: ["class"] });
          syncStop();
          lenis.on("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } });
        } catch (e) { console.warn("Lenis disabled:", e); lenis = null; root.classList.remove("smooth-on"); }
      }

      /* ---------- Параллакс фотографий при прокрутке ---------- */
      const bands = qa(".photo-band");
      const heroBg = q(".hero-bg");
      function parallax() {
        if (reduce) return;
        const vh = innerHeight;
        bands.forEach(bd => {
          const r = bd.getBoundingClientRect();
          if (r.bottom < -50 || r.top > vh + 50) return;
          const p = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2);
          bd.style.setProperty("--par", (p * -0.14 * r.height).toFixed(1) + "px");
        });
        if (heroBg) heroBg.style.setProperty("--sy", (Math.min(scrollY, 1200) * 0.28).toFixed(1) + "px");
      }
      addEventListener("scroll", () => requestAnimationFrame(parallax), { passive: true });
      addEventListener("resize", parallax);
      parallax();

      /* ---------- Фото в раскрытой учебной теме ---------- */
      const detail = d.getElementById("topicDetail");
      if (detail) {
        const media = d.createElement("div"); media.className = "detail-media";
        const mImg = d.createElement("img"); mImg.alt = ""; mImg.decoding = "async"; media.append(mImg);
        const anchor = d.getElementById("detailTitle");
        if (anchor) anchor.after(media);
        const syncDetail = () => {
          if (detail.hidden) return;
          const active = q("[data-topic].active-topic");
          const card = active && active.closest(".topic-card");
          const src = card && card.querySelector(".topic-media img");
          if (src) {
            const url = src.currentSrc || src.src;
            const big = url.replace(/w=\d+/, "w=1400").replace(/h=\d+/, "h=500");
            if (mImg.dataset.src !== big) { mImg.dataset.src = big; mImg.src = big; mImg.alt = src.alt; mImg.style.animation = "none"; void mImg.offsetWidth; mImg.style.animation = ""; }
            media.hidden = false;
          } else media.hidden = true;
        };
        new MutationObserver(syncDetail).observe(detail, { attributes: true, attributeFilter: ["hidden"], childList: true, subtree: true });
        qa("[data-topic]").forEach(b => b.addEventListener("click", () => setTimeout(syncDetail, 0)));
      }

      /* ---------- Плашка меню: перетекает к активному/наведённому пункту на пружинах ---------- */
      (function navPill() {
        const nav = d.getElementById("nav");
        if (!nav) return;
        const links = qa("a", nav);
        const pill = d.createElement("span");
        pill.className = "nav-pill"; pill.setAttribute("aria-hidden", "true");
        nav.prepend(pill);
        const b = Physics.body({ x: new Spring(0, 280, 22), w: new Spring(0, 280, 22) }, s => {
          pill.style.transform = `translateX(${s.x.v.toFixed(2)}px)`;
          pill.style.width = `${Math.max(0, s.w.v).toFixed(2)}px`;
        });
        let hoverEl = null;
        function update() {
          const desktop = innerWidth > 650;
          const t = desktop ? (hoverEl || links.find(a => a.classList.contains("active")) || null) : null;
          links.forEach(a => { if (a.classList.contains("pill-on") !== (a === t)) a.classList.toggle("pill-on", a === t); });
          if (!t) { if (pill.classList.contains("show")) pill.classList.remove("show"); return; }
          const x = t.offsetLeft, w = t.offsetWidth;
          if (!pill.classList.contains("show") || reduce) {
            // появляется прямо под пунктом, без «пролёта» через всё меню
            b.s.x.v = b.s.x.t = x; b.s.w.v = b.s.w.t = w; b.s.x.vel = b.s.w.vel = 0; b.apply(b.s);
            pill.classList.add("show");
          } else { b.s.x.t = x; b.s.w.t = w; b.wake(); }
        }
        links.forEach(a => {
          a.addEventListener("pointerenter", () => { hoverEl = a; update(); });
          new MutationObserver(update).observe(a, { attributes: true, attributeFilter: ["class"] });
        });
        nav.addEventListener("pointerleave", () => { hoverEl = null; update(); });
        addEventListener("resize", update);
        if (d.fonts && d.fonts.ready) d.fonts.ready.then(update);
        langBtn && langBtn.addEventListener("click", () => setTimeout(update, 30));
        update();
      })();

      /* ---------- Подсказка у 3D-книги на нужном языке ---------- */
      const hint = q(".book-hint");
      if (hint) {
        const setHint = () => { hint.textContent = root.lang === "kk" ? hint.dataset.kk : hint.dataset.ru; };
        setHint();
        new MutationObserver(setHint).observe(root, { attributes: true, attributeFilter: ["lang"] });
      }

      /* ---------- Частицы-«созвездие» на первом экране ---------- */
      (function particles() {
        const cv = d.getElementById("heroCanvas");
        if (!cv || !cv.getContext) return;
        const ctx = cv.getContext("2d");
        const dpr = Math.min(devicePixelRatio || 1, 2);
        let w = 0, h = 0, pts = [], mouse = { x: -9999, y: -9999 }, visible = true, raf = null;
        const count = () => (innerWidth < 700 ? 30 : innerWidth < 1100 ? 55 : 80);
        function size() {
          const r = cv.getBoundingClientRect();
          const ow = w || r.width, oh = h || r.height;
          w = r.width; h = r.height;
          cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          pts.forEach(p => { p.x *= w / ow; p.y *= h / oh; });
        }
        function init() {
          pts = Array.from({ length: count() }, () => ({
            x: Math.random() * w, y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.28, vy: (Math.random() - 0.5) * 0.28,
            r: Math.random() * 1.7 + 0.4, a: Math.random() * 0.5 + 0.3, tw: Math.random() * 6.28
          }));
        }
        const LINK = 125;
        function draw(move) {
          ctx.clearRect(0, 0, w, h);
          for (const p of pts) {
            if (move) {
              p.x += p.vx; p.y += p.vy; p.tw += 0.03;
              if (p.x < 0 || p.x > w) p.vx *= -1;
              if (p.y < 0 || p.y > h) p.vy *= -1;
              const dx = p.x - mouse.x, dy = p.y - mouse.y, dist = Math.hypot(dx, dy);
              if (dist < 150 && dist > 0.1) { const f = (150 - dist) / 150 * 1.2; p.x += dx / dist * f; p.y += dy / dist * f; }
            }
          }
          for (let i = 0; i < pts.length; i++) {
            const a = pts[i];
            for (let j = i + 1; j < pts.length; j++) {
              const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
              if (d2 < LINK * LINK) {
                ctx.strokeStyle = `rgba(242,195,214,${((1 - Math.sqrt(d2) / LINK) * 0.2).toFixed(3)})`;
                ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
              }
            }
            const mdx = a.x - mouse.x, mdy = a.y - mouse.y, md = Math.hypot(mdx, mdy);
            if (md < 190) {
              ctx.strokeStyle = `rgba(232,195,158,${((1 - md / 190) * 0.35).toFixed(3)})`;
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
            }
          }
          for (const p of pts) {
            const al = p.a * (0.65 + 0.35 * Math.sin(p.tw));
            ctx.fillStyle = `rgba(255,228,240,${al.toFixed(3)})`;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
          }
        }
        function loop() { draw(true); raf = visible && !d.hidden ? requestAnimationFrame(loop) : null; }
        function kick() { if (!raf && visible && !d.hidden && !reduce) raf = requestAnimationFrame(loop); }
        size(); init();
        if (reduce) { draw(false); return; }
        kick();
        new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }).observe(cv);
        d.addEventListener("visibilitychange", kick);
        let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (Math.abs(pts.length - count()) > 15) init(); }, 150); });
        const heroEl = q(".hero");
        if (heroEl) {
          heroEl.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
          heroEl.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });
        }
      })();

      /* ---------- Конфетти ---------- */
      const Confetti = (() => {
        let cv, ctx, parts = [], raf = null;
        const colors = ["#C18AA3", "#E8C39E", "#A99AE6", "#F2C3D6", "#7FB59C", "#FFFFFF", "#563C50"];
        function resize() { if (!cv) return; const r = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * r; cv.height = innerHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0); }
        function ensure() {
          if (cv) return;
          cv = d.createElement("canvas"); cv.className = "confetti-canvas"; cv.setAttribute("aria-hidden", "true");
          d.body.append(cv); ctx = cv.getContext("2d"); resize(); addEventListener("resize", resize);
        }
        function burst(x, y, n = 60, o = {}) {
          if (reduce) return;
          ensure();
          const spread = o.spread ?? Math.PI * 2, angle = o.angle ?? -Math.PI / 2, power = o.power ?? 9;
          for (let i = 0; i < n; i++) {
            const a = angle + (Math.random() - 0.5) * spread, v = power * (0.45 + Math.random() * 0.75);
            parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 7, h: 4 + Math.random() * 6,
              rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.35, c: colors[(Math.random() * colors.length) | 0],
              life: 0, max: 110 + Math.random() * 70, round: Math.random() < 0.3 });
          }
          if (!raf) raf = requestAnimationFrame(tick);
        }
        function tick() {
          ctx.clearRect(0, 0, innerWidth, innerHeight);
          parts = parts.filter(p => p.life < p.max && p.y < innerHeight + 40);
          for (const p of parts) {
            p.life++; p.vy += 0.2; p.vx *= 0.986; p.vy *= 0.986; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
            ctx.save(); ctx.globalAlpha = Math.min(1, (p.max - p.life) / 30);
            ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
            if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 3, 0, 6.283); ctx.fill(); }
            else { ctx.scale(1, Math.cos(p.life * 0.16 + p.rot)); ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
            ctx.restore();
          }
          if (parts.length) raf = requestAnimationFrame(tick); else { ctx.clearRect(0, 0, innerWidth, innerHeight); raf = null; }
        }
        return { burst };
      })();

      /* правильный ответ — маленький салют; неверный — встряска (через CSS) */
      const check = d.getElementById("checkAnswer");
      if (check) check.addEventListener("click", () => {
        const answers = d.getElementById("answers");
        if (!answers || answers.querySelector(".wrong")) return;
        const ok = answers.querySelector(".answer-option.correct.selected");
        if (!ok) return;
        const r = ok.getBoundingClientRect();
        Confetti.burst(r.left + r.width * 0.5, r.top + r.height * 0.5, 55, { power: 8 });
      });

      /* смена вопроса — анимация текста вопроса */
      const answersBox = d.getElementById("answers"), qText = d.getElementById("questionText");
      if (answersBox && qText) new MutationObserver(() => {
        if (!answersBox.children.length) return;
        qText.classList.remove("q-anim"); void qText.offsetWidth; qText.classList.add("q-anim");
      }).observe(answersBox, { childList: true });

      /* итог теста — счёт и большой салют за хороший результат */
      const res = q(".quiz-result");
      if (res) new MutationObserver(() => {
        if (res.hidden) return;
        const scoreEl = q(".result-score", res);
        if (!scoreEl || scoreEl.dataset.done) return;
        scoreEl.dataset.done = "1";
        const m = scoreEl.textContent.match(/(\d+)\s*\/\s*(\d+)/);
        if (!m) return;
        const score = +m[1], total = +m[2], ratio = total ? score / total : 0;
        if (!reduce) {
          const t0 = performance.now();
          (function f(t) { const p = clamp((t - t0) / 1100, 0, 1); scoreEl.textContent = `${Math.round(score * (1 - Math.pow(1 - p, 3)))} / ${total}`; if (p < 1) requestAnimationFrame(f); })(t0);
        }
        if (ratio >= 0.65) {
          const W = innerWidth, H = innerHeight;
          Confetti.burst(0, H * 0.75, 90, { angle: -Math.PI / 3, spread: 0.9, power: 17 });
          Confetti.burst(W, H * 0.75, 90, { angle: -Math.PI * 2 / 3, spread: 0.9, power: 17 });
          if (ratio === 1) setTimeout(() => Confetti.burst(W / 2, H * 0.35, 120, { power: 12 }), 350);
        }
      }).observe(res, { attributes: true, attributeFilter: ["hidden"], childList: true });
    })();
  </script>
