
  <script type="module">
    /* ==========================================================================
       QANUN 3D — книга Конституции и парящие объекты с физикой (three.js)
       ========================================================================== */
    import * as THREE from "three";
    import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

    const host = document.getElementById("book3d");
    const heroEl = document.querySelector(".hero");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const small = innerWidth < 700;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

    function webglOK() {
      try { const c = document.createElement("canvas"); return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl"))); }
      catch (e) { return false; }
    }

    if (host && heroEl && webglOK()) init().catch(err => { console.warn("3D scene disabled:", err); document.documentElement.classList.remove("has-3d"); });

    /* ---------- пружина (затухающий осциллятор) ---------- */
    class Spring {
      constructor(v = 0, k = 90, c = 12) { this.v = v; this.t = v; this.vel = 0; this.k = k; this.c = c; }
      step(dt) { const a = -this.k * (this.v - this.t) - this.c * this.vel; this.vel += a * dt; this.v += this.vel * dt; }
      kick(impulse) { this.vel += impulse; }
    }

    /* ---------- текстуры, нарисованные на canvas ---------- */
    const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
    const COVER_TOP = "#2C6497", COVER_MID = "#1B4670", COVER_LOW = "#10304F";

    function goldGrad(ctx, x0, y0, x1, y1) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, "#F8E7B9"); g.addColorStop(0.3, "#D6A957"); g.addColorStop(0.55, "#F5D990"); g.addColorStop(0.8, "#C08E44"); g.addColorStop(1, "#EED08A");
      return g;
    }
    function fitFont(ctx, text, weight, size, family, maxW) {
      let s = size; ctx.font = `${weight} ${s}px ${family}`;
      while (ctx.measureText(text).width > maxW && s > 10) { s -= 2; ctx.font = `${weight} ${s}px ${family}`; }
      return s;
    }
    function spacedText(ctx, text, x, y, spacing) {
      const chars = [...text]; const widths = chars.map(ch => ctx.measureText(ch).width);
      const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
      let cx = x - total / 2;
      chars.forEach((ch, i) => { ctx.fillText(ch, cx + widths[i] / 2, y); cx += widths[i] + spacing; });
    }
    function horn(ctx, s) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(s * 0.05, -s * 0.55, s * 0.55, -s * 0.85, s * 0.78, -s * 0.5);
      ctx.bezierCurveTo(s * 0.92, -s * 0.3, s * 0.72, -s * 0.12, s * 0.56, -s * 0.26);
      ctx.bezierCurveTo(s * 0.46, -s * 0.36, s * 0.55, -s * 0.48, s * 0.64, -s * 0.42);
      ctx.stroke();
    }
    function ornamentCorner(ctx, x, y, rot, s) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      horn(ctx, s); ctx.scale(-1, 1); ctx.rotate(-Math.PI / 2); horn(ctx, s);
      ctx.restore();
    }
    function sun(ctx, cx, cy, r, paint, bg) {
      ctx.save();
      ctx.fillStyle = paint;
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2, len = i % 2 ? r * 0.26 : r * 0.4, w = 0.055;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a - w) * r * 1.1, cy + Math.sin(a - w) * r * 1.1);
        ctx.lineTo(cx + Math.cos(a) * (r * 1.12 + len), cy + Math.sin(a) * (r * 1.12 + len));
        ctx.lineTo(cx + Math.cos(a + w) * r * 1.1, cy + Math.sin(a + w) * r * 1.1);
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(cx, cy, r * 0.8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = paint; ctx.font = `700 ${r * 1.15}px Georgia, serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("§", cx, cy + r * 0.06);
      ctx.restore();
    }

    // mode: "color" — цветная карта; "orm" — карта металличности/шероховатости (золото блестит)
    function drawCover(mode, W, H) {
      const [c, ctx] = canvas(W, H);
      const gold = mode === "color" ? goldGrad(ctx, 0, 0, W, H) : "rgb(0,64,255)";
      const bg = mode === "color" ? COVER_MID : "rgb(0,150,0)";
      if (mode === "color") {
        const g = ctx.createRadialGradient(W * 0.45, H * 0.38, 40, W * 0.5, H * 0.5, H * 0.75);
        g.addColorStop(0, COVER_TOP); g.addColorStop(0.55, COVER_MID); g.addColorStop(1, COVER_LOW);
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 9000; i++) { ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`; ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
        for (let i = 0; i < 5000; i++) { ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; ctx.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
      } else { ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); }
      ctx.strokeStyle = gold; ctx.fillStyle = gold;
      ctx.lineWidth = 7; ctx.strokeRect(44, 44, W - 88, H - 88);
      ctx.lineWidth = 2.5; ctx.strokeRect(64, 64, W - 128, H - 128);
      ctx.lineWidth = 5; ctx.lineCap = "round";
      const s = 120;
      ornamentCorner(ctx, 86, 86, Math.PI / 2, s);
      ornamentCorner(ctx, W - 86, 86, Math.PI, s);
      ornamentCorner(ctx, W - 86, H - 86, -Math.PI / 2, s);
      ornamentCorner(ctx, 86, H - 86, 0, s);
      ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
      fitFont(ctx, "ҚАЗАҚСТАН РЕСПУБЛИКАСЫНЫҢ", 700, 44, "Manrope, Arial, sans-serif", W - 300);
      spacedText(ctx, "ҚАЗАҚСТАН РЕСПУБЛИКАСЫНЫҢ", W / 2, 270, 4);
      sun(ctx, W / 2, H * 0.45, 140, gold, bg);
      fitFont(ctx, "КОНСТИТУЦИЯСЫ", 800, 100, "Manrope, Arial, sans-serif", W - 230);
      ctx.fillText("КОНСТИТУЦИЯСЫ", W / 2, H * 0.73);
      ctx.fillRect(W / 2 - 150, H * 0.775, 300, 4);
      ctx.font = "700 46px Manrope, Arial, sans-serif"; spacedText(ctx, "2026", W / 2, H * 0.84, 10);
      return c;
    }
    function drawBack(W, H) {
      const [c, ctx] = canvas(W, H);
      const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, COVER_MID); g.addColorStop(1, COVER_LOW);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = goldGrad(ctx, 0, 0, W, H); ctx.lineWidth = 5; ctx.strokeRect(44, 44, W - 88, H - 88);
      sun(ctx, W / 2, H / 2, 70, goldGrad(ctx, 0, 0, W, H), COVER_MID);
      return c;
    }
    function drawSpine(W, H) {
      const [c, ctx] = canvas(W, H);
      const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, COVER_LOW); g.addColorStop(0.5, COVER_TOP); g.addColorStop(1, COVER_LOW);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const gold = goldGrad(ctx, 0, 0, W, H);
      ctx.fillStyle = gold;
      [70, 86, H - 92, H - 76].forEach(y => ctx.fillRect(14, y, W - 28, 5));
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 2);
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      fitFont(ctx, "КОНСТИТУЦИЯ · 2026", 800, 70, "Manrope, Arial, sans-serif", H - 300);
      spacedText(ctx, "КОНСТИТУЦИЯ · 2026", 0, 4, 6);
      ctx.restore();
      return c;
    }
    function drawEndpaper(W, H) {
      const [c, ctx] = canvas(W, H);
      ctx.fillStyle = "#E4DCCB"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "rgba(27,70,112,.16)"; ctx.font = "700 46px Georgia, serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (let y = 40; y < H; y += 92) for (let x = (y / 92) % 2 ? 40 : 86; x < W; x += 92) ctx.fillText("§", x, y);
      return c;
    }
    function drawFirstPage(W, H) {
      const [c, ctx] = canvas(W, H);
      const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, "#EFE6D6"); g.addColorStop(0.08, "#FAF5EA"); g.addColorStop(1, "#F6F0E3");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.textAlign = "center"; ctx.fillStyle = "#6B5A44";
      ctx.font = "600 30px Manrope, Arial, sans-serif"; spacedText(ctx, "ҚАЗАҚСТАН РЕСПУБЛИКАСЫНЫҢ", W / 2, 180, 3);
      ctx.fillStyle = "#2B2621"; fitFont(ctx, "КОНСТИТУЦИЯСЫ", 800, 74, "Manrope, Arial, sans-serif", W - 220); ctx.fillText("КОНСТИТУЦИЯСЫ", W / 2, 270);
      ctx.fillStyle = "#B8873E"; ctx.font = "700 64px Georgia, serif"; ctx.fillText("§", W / 2, 380);
      ctx.fillRect(W / 2 - 170, 410, 120, 3); ctx.fillRect(W / 2 + 50, 410, 120, 3);
      let y = 480;
      for (let p = 0; p < 5; p++) {
        ctx.fillStyle = "rgba(60,50,40,.55)"; ctx.fillRect(110, y, 150 + Math.random() * 60, 16); y += 42;
        const lines = 4 + ((Math.random() * 3) | 0);
        for (let l = 0; l < lines; l++) {
          const w = l === lines - 1 ? 260 + Math.random() * 300 : W - 220;
          ctx.fillStyle = "rgba(60,50,40,.18)"; ctx.fillRect(110, y, w, 11); y += 26;
        }
        y += 26; if (y > H - 120) break;
      }
      ctx.fillStyle = "rgba(60,50,40,.35)"; ctx.font = "600 26px Manrope, Arial, sans-serif"; ctx.fillText("1", W / 2, H - 70);
      return c;
    }
    function drawEdge(W, H, vertical) {
      const [c, ctx] = canvas(W, H);
      ctx.fillStyle = "#F3ECDD"; ctx.fillRect(0, 0, W, H);
      const n = vertical ? W : H;
      for (let i = 0; i < n; i += 2 + Math.random() * 2) {
        ctx.fillStyle = `rgba(120,100,70,${0.08 + Math.random() * 0.14})`;
        if (vertical) ctx.fillRect(i, 0, 1, H); else ctx.fillRect(0, i, W, 1);
      }
      return c;
    }
    function drawCoin(W) {
      const [c, ctx] = canvas(W, W);
      ctx.fillStyle = goldGrad(ctx, 0, 0, W, W); ctx.fillRect(0, 0, W, W);
      ctx.strokeStyle = "rgba(120,80,20,.55)"; ctx.lineWidth = W * 0.03;
      ctx.beginPath(); ctx.arc(W / 2, W / 2, W * 0.4, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "rgba(120,80,20,.6)"; ctx.font = `700 ${W * 0.5}px Georgia, serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText("§", W / 2, W * 0.53);
      return c;
    }
    function drawShadow(W) {
      const [c, ctx] = canvas(W, W);
      const g = ctx.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
      g.addColorStop(0, "rgba(30,14,30,.55)"); g.addColorStop(0.5, "rgba(30,14,30,.22)"); g.addColorStop(1, "rgba(30,14,30,0)");
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, W);
      return c;
    }

    async function init() {
      try { await Promise.race([document.fonts.load("800 80px Manrope"), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}

      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.5 : 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      host.appendChild(renderer.domElement);
      document.documentElement.classList.add("has-3d");

      const scene = new THREE.Scene();
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

      const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
      camera.position.set(0, 0.7, 11);
      camera.lookAt(0, 0, 0);

      scene.add(new THREE.HemisphereLight(0xfff1f7, 0x3a2a40, 0.55));
      const key = new THREE.DirectionalLight(0xfff0dd, 1.7); key.position.set(3, 4, 6); scene.add(key);
      const rim = new THREE.DirectionalLight(0xe2b6ff, 1.1); rim.position.set(-5, 2, -4); scene.add(rim);

      const tex = (cnv, srgb = true) => { const t = new THREE.CanvasTexture(cnv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };

      /* ---------- книга ---------- */
      const BW = 2.2, BH = 3.0, BT = 0.44, CT = 0.055;
      const coverMap = tex(drawCover("color", 1024, 1396));
      const coverOrm = tex(drawCover("orm", 1024, 1396), false);
      const coverEdge = new THREE.MeshStandardMaterial({ color: 0x173E63, roughness: 0.6 });
      const coverFront = new THREE.MeshStandardMaterial({ map: coverMap, roughnessMap: coverOrm, metalnessMap: coverOrm, roughness: 1, metalness: 1 });
      const endpaper = new THREE.MeshStandardMaterial({ map: tex(drawEndpaper(1024, 1396)), roughness: 0.85 });
      const backMat = new THREE.MeshStandardMaterial({ map: tex(drawBack(1024, 1396)), roughness: 0.55, metalness: 0.15 });
      const spineMat = new THREE.MeshStandardMaterial({ map: tex(drawSpine(200, 1396)), roughness: 0.5, metalness: 0.25 });
      const edgeV = new THREE.MeshStandardMaterial({ map: tex(drawEdge(512, 64, true)), roughness: 0.95 });
      const edgeH = new THREE.MeshStandardMaterial({ map: tex(drawEdge(64, 512, false)), roughness: 0.95 });
      const pageMat = new THREE.MeshStandardMaterial({ map: tex(drawFirstPage(1024, 1396)), roughness: 0.9 });

      const book = new THREE.Group();
      const bookRoot = new THREE.Group(); bookRoot.add(book); scene.add(bookRoot);

      const back = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, CT), [coverEdge, coverEdge, coverEdge, coverEdge, endpaper, backMat]);
      back.position.z = -(BT - CT) / 2; book.add(back);
      const pages = new THREE.Mesh(new THREE.BoxGeometry(BW - 0.12, BH - 0.1, BT - CT * 2), [edgeV, edgeV, edgeH, edgeH, pageMat, pageMat]);
      pages.position.x = 0.03; book.add(pages);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.06, BH, BT), [coverEdge, spineMat, coverEdge, coverEdge, coverEdge, coverEdge]);
      spine.position.x = -BW / 2 - 0.0; book.add(spine);
      const hinge = new THREE.Group(); hinge.position.set(-BW / 2, 0, (BT - CT) / 2); book.add(hinge);
      const front = new THREE.Mesh(new THREE.BoxGeometry(BW, BH, CT), [coverEdge, coverEdge, coverEdge, coverEdge, coverFront, endpaper]);
      front.position.x = BW / 2; hinge.add(front);
      const bookMeshes = [back, pages, spine, front];

      const shadowMat = new THREE.MeshBasicMaterial({ map: tex(drawShadow(256)), transparent: true, depthWrite: false });
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), shadowMat);
      shadow.rotation.x = -Math.PI / 2; shadow.position.y = -2.25; shadow.scale.set(1, 0.42, 1); scene.add(shadow);

      /* ---------- парящие объекты (физика) ---------- */
      const goldMat = new THREE.MeshStandardMaterial({ color: 0xE2B868, metalness: 1, roughness: 0.22 });
      const coinFace = new THREE.MeshStandardMaterial({ map: tex(drawCoin(256)), metalness: 1, roughness: 0.28 });
      const pearlMat = new THREE.MeshPhysicalMaterial({ color: 0xF5D7E6, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 1, sheenColor: new THREE.Color(0xffffff) });
      const paperMat = new THREE.MeshStandardMaterial({ map: tex(drawFirstPage(512, 698)), roughness: 0.85, side: THREE.DoubleSide });
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x7A4A2B, roughness: 0.45, metalness: 0.05 });

      function makeCoin() { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 48), [goldMat, coinFace, coinFace]); m.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(m); return g; }
      function makePearl(r) { return new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), pearlMat); }
      function makePaper() { return new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.84, 6, 6), paperMat); }
      function makeGavel() {
        const g = new THREE.Group();
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.62, 32), woodMat); head.rotation.z = Math.PI / 2;
        const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.168, 0.05, 32), goldMat); band1.rotation.z = Math.PI / 2; band1.position.x = 0.2;
        const band2 = band1.clone(); band2.position.x = -0.2;
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 0.95, 20), woodMat); handle.position.y = -0.5;
        g.add(head, band1, band2, handle); g.scale.setScalar(0.85); return g;
      }

      const defs = small
        ? [["coin", -2.0, 1.3, 0.6], ["pearl", 2.1, 1.0, 0.4], ["paper", 1.9, -1.4, 0.8], ["coin", -1.8, -1.5, 0.3], ["pearl", 0.4, 2.0, -0.6]]
        : [["coin", -2.4, 1.4, 0.6], ["pearl", 2.5, 1.2, 0.4], ["paper", 2.3, -1.2, 0.9], ["coin", -2.2, -1.5, 0.3], ["pearl", 0.6, 2.2, -0.8],
           ["gavel", -2.9, 0.1, -0.4], ["paper", -0.6, -2.1, 1.0], ["pearl", 2.8, -0.2, -0.9], ["coin", 1.4, 2.0, 0.9]];
      const bodies = defs.map(([type, x, y, z], i) => {
        const mesh = type === "coin" ? makeCoin() : type === "pearl" ? makePearl(0.16 + Math.random() * 0.1) : type === "paper" ? makePaper() : makeGavel();
        scene.add(mesh);
        const r = type === "pearl" ? 0.28 : type === "paper" ? 0.5 : type === "gavel" ? 0.55 : 0.36;
        return {
          type, mesh, r, mass: type === "paper" ? 0.4 : type === "pearl" ? 0.6 : 1,
          home: new THREE.Vector3(x, y, z), pos: new THREE.Vector3(x, y - 4, z), vel: new THREE.Vector3(0, 6 + Math.random() * 2, 0),
          rot: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), spin: new THREE.Vector3((Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2),
          phase: i * 1.7
        };
      });

      /* ---------- пружины книги ---------- */
      const sp = {
        ry: new Spring(0.42, 55, 9), rx: new Spring(0, 55, 9), rz: new Spring(-0.06, 40, 8),
        y: new Spring(-3, 38, 7.5), s: new Spring(0.6, 60, 9), open: new Spring(0, 34, 6.5)
      };
      sp.y.t = 0; sp.s.t = 1;
      let opened = false, hovered = false;
      const pointer = { x: 0, y: 0, inside: false, ndc: new THREE.Vector2(9, 9) };
      const pWorld = new THREE.Vector3(999, 999, 0);
      const raycaster = new THREE.Raycaster();
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);

      heroEl.addEventListener("pointermove", e => {
        const hr = heroEl.getBoundingClientRect();
        pointer.x = (e.clientX - hr.left) / hr.width - 0.5;
        pointer.y = (e.clientY - hr.top) / hr.height - 0.5;
        const r = renderer.domElement.getBoundingClientRect();
        pointer.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        pointer.inside = true;
      });
      heroEl.addEventListener("pointerleave", () => { pointer.x = pointer.y = 0; pointer.inside = false; pointer.ndc.set(9, 9); });

      renderer.domElement.addEventListener("pointerdown", e => {
        const r = renderer.domElement.getBoundingClientRect();
        const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hitBody = bodies.find(b => raycaster.intersectObject(b.mesh, true).length);
        if (hitBody) {
          const dir = hitBody.pos.clone().sub(camera.position).normalize();
          hitBody.vel.addScaledVector(dir, 7 / hitBody.mass).add(new THREE.Vector3((Math.random() - 0.5) * 4, 3, 0));
          hitBody.spin.add(new THREE.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14));
          return;
        }
        if (raycaster.intersectObjects(bookMeshes, false).length) {
          opened = !opened;
          sp.ry.kick(opened ? -3.2 : 3.2);
          sp.s.kick(-1.4);
          sp.y.kick(2.2);
        }
      });

      /* ---------- размеры ---------- */
      function resize() {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.position.z = w / h < 0.85 ? 13.5 : 11;
        camera.updateProjectionMatrix();
      }
      new ResizeObserver(resize).observe(host);
      resize();

      /* ---------- цикл ---------- */
      let visible = true, raf = null, last = performance.now(), t = 0;
      const tmp = new THREE.Vector3(), n = new THREE.Vector3();
      const BOOK_R = 1.75;

      function physics(dt) {
        t += dt;
        // книга: цели пружин
        const heroH = heroEl.offsetHeight || 1;
        const sc = clamp(scrollY / heroH, 0, 1.2);
        sp.ry.t = (opened ? -0.28 : 0.42) + pointer.x * 0.75 + sc * 0.9;
        sp.rx.t = pointer.y * 0.45 + sc * 0.55;
        sp.rz.t = -0.06 - pointer.x * 0.08;
        sp.y.t = Math.sin(t * 0.9) * 0.1 + sc * 1.2;
        sp.open.t = opened ? -2.15 : hovered ? -0.42 : 0;
        Object.values(sp).forEach(s => s.step(dt));

        // мир курсора
        if (pointer.inside) {
          raycaster.setFromCamera(pointer.ndc, camera);
          if (!raycaster.ray.intersectPlane(plane, pWorld)) pWorld.set(999, 999, 0);
          hovered = raycaster.intersectObjects(bookMeshes, false).length > 0;
        } else { pWorld.set(999, 999, 0); hovered = false; }

        // объекты: пружина к «дому» + блуждание + отталкивание от курсора + столкновения
        const bookC = tmp.set(0, sp.y.v, 0);
        bodies.forEach(b => {
          const hx = b.home.x + Math.sin(t * 0.45 + b.phase) * 0.35;
          const hy = b.home.y + Math.cos(t * 0.6 + b.phase) * 0.3 + sp.y.v * 0.4;
          const hz = b.home.z + Math.sin(t * 0.3 + b.phase * 2) * 0.3;
          const ax = (hx - b.pos.x) * 3.2, ay = (hy - b.pos.y) * 3.2, az = (hz - b.pos.z) * 3.2;
          b.vel.x += ax / b.mass * dt; b.vel.y += ay / b.mass * dt; b.vel.z += az / b.mass * dt;
          const dx = b.pos.x - pWorld.x, dy = b.pos.y - pWorld.y, d = Math.hypot(dx, dy);
          if (d < 1.6 && d > 0.001) { const f = (1 - d / 1.6) ** 2 * 26 / b.mass; b.vel.x += dx / d * f * dt; b.vel.y += dy / d * f * dt; b.spin.z += f * 0.05 * dt; }
          const damp = Math.exp(-(b.type === "paper" ? 2.4 : 1.5) * dt);
          b.vel.multiplyScalar(damp); b.spin.multiplyScalar(Math.exp(-0.6 * dt));
          b.pos.addScaledVector(b.vel, dt);
        });
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          // с книгой
          n.subVectors(a.pos, bookC); let d = n.length(), min = a.r + BOOK_R;
          if (d < min && d > 0.0001) {
            n.divideScalar(d); a.pos.addScaledVector(n, min - d);
            const vn = a.vel.dot(n); if (vn < 0) { a.vel.addScaledVector(n, -1.6 * vn); a.spin.x += vn * 1.5; }
          }
          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            n.subVectors(a.pos, b.pos); d = n.length(); min = a.r + b.r;
            if (d < min && d > 0.0001) {
              n.divideScalar(d);
              const push = (min - d) / 2; a.pos.addScaledVector(n, push); b.pos.addScaledVector(n, -push);
              const rel = a.vel.clone().sub(b.vel).dot(n);
              if (rel < 0) {
                const jImp = -(1 + 0.65) * rel / (1 / a.mass + 1 / b.mass);
                a.vel.addScaledVector(n, jImp / a.mass); b.vel.addScaledVector(n, -jImp / b.mass);
                a.spin.y += jImp * 0.8; b.spin.y -= jImp * 0.8;
              }
            }
          }
        }
      }

      function render() {
        book.rotation.set(0, 0, 0);
        bookRoot.rotation.set(sp.rx.v, sp.ry.v, sp.rz.v);
        bookRoot.position.y = sp.y.v;
        bookRoot.scale.setScalar(Math.max(0.05, sp.s.v));
        hinge.rotation.y = sp.open.v;
        shadow.position.y = -2.25 + Math.min(0, sp.y.v) * 0.2;
        shadowMat.opacity = clamp(1 - (sp.y.v + 0.2) * 0.35, 0.25, 1) * clamp(sp.s.v, 0, 1);
        shadow.scale.set(1 - sp.y.v * 0.1, 0.42 * (1 - sp.y.v * 0.1), 1);
        bodies.forEach(b => {
          b.rot.x += b.spin.x * 0.016; b.rot.y += b.spin.y * 0.016; b.rot.z += b.spin.z * 0.016;
          if (b.type === "paper") { b.rot.x = Math.sin(t * 1.3 + b.phase) * 0.5 + b.spin.x * 0.05; }
          b.mesh.position.copy(b.pos);
          b.mesh.rotation.copy(b.rot);
        });
        renderer.domElement.style.cursor = hovered ? "pointer" : "";
        renderer.render(scene, camera);
      }

      function frame(now) {
        const dt = Math.min((now - last) / 1000, 1 / 30); last = now;
        const steps = 2;
        for (let i = 0; i < steps; i++) physics(dt / steps);
        render();
        raf = visible && !document.hidden ? requestAnimationFrame(frame) : null;
      }
      function kick() { if (!raf && visible && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } }

      if (reduce) {
        Object.values(sp).forEach(s => { s.v = s.t; s.vel = 0; });
        bodies.forEach(b => { b.pos.copy(b.home); b.vel.set(0, 0, 0); });
        render();
        new ResizeObserver(() => { resize(); render(); }).observe(host);
        return;
      }
      // старт после интро: книга «влетает» снизу на пружине
      const startWhenReady = () => {
        if (document.documentElement.classList.contains("hero-ready")) { kick(); return; }
        const mo = new MutationObserver(() => { if (document.documentElement.classList.contains("hero-ready")) { mo.disconnect(); kick(); } });
        mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
      };
      render();
      startWhenReady();
      new IntersectionObserver(([en]) => { visible = en.isIntersecting; kick(); }, { rootMargin: "100px" }).observe(host);
      document.addEventListener("visibilitychange", kick);
    }
  </script>
