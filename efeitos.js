/* =========================================================
   Goveia Express & Imports — efeitos para brincar enquanto conhece a loja

   Lê o estado da história em window.Goveia (definido no app.js) e
   registra uma função por quadro. Cada efeito é independente:

   1. Letreiros gigantes que correm atrás da moldura
   2. Moldura que inclina em 3D com o cursor e com a rolagem, com brilho
   3. Seletor de cores do iPhone (seção 1)
   4. Lupa de inspeção (seção 3, seminovos)
   5. Cursor próprio e botões magnéticos (só com mouse)
   6. Texto que rola no hover dos botões e links
   7. Moto percorrendo a rota e confete na entrega (seção 5)
   8. Letras do logo que pulam no hover
   ========================================================= */
(() => {
  "use strict";
  const G = window.Goveia;
  if (!G) return;

  /* ---------- Utilidades ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const eo3 = (t) => 1 - Math.pow(1 - t, 3);
  const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const mola = (v, alvo, taxa, dt) => v + (alvo - v) * (1 - Math.exp(-taxa * dt));

  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fino = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const root = document.documentElement;
  if (!fino) root.classList.add("leve");   // telas de toque: sem efeitos que pesam no celular
  const moldura = $(".moldura");
  const corte = $(".moldura__corte");   // camada com as bordas arredondadas
  const ORDEM = ["iphone", "lacrado", "seminovo", "xiaomi", "moto", "porta"];

  /* Cursor do mouse (nulo quando não há mouse ou ele saiu da janela) */
  let ptr = null;
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") ptr = { x: e.clientX, y: e.clientY }; }, { passive: true });
  root.addEventListener("pointerleave", () => { ptr = null; });

  /* Foto que está inteira na frente agora (nula durante uma troca) */
  function fotoAtual() {
    const r = G.cena.rev;
    let atual = null;
    for (const k of ORDEM) if (r[k] > .02) atual = k;
    return atual && r[atual] >= .98 ? atual : null;
  }

  /* =========================================================
     1. Letreiros gigantes
     Uma palavra enorme, só no contorno, corre atrás da moldura.
     Acelera com a rolagem e desliza um pouco com o cursor.
     ========================================================= */
  const LETREIROS = [
    { bg: ".bg1", txt: "Goveia", dir: -1 },
    { bg: ".bg2", txt: "Lacrado", dir: 1 },
    { bg: ".bg3", txt: "Seminovo", dir: -1 },
    { bg: ".bg4", txt: "Xiaomi", dir: 1, fase: "xiaomi" },
    { bg: ".bg4", txt: "Entrega", dir: -1, fase: "entrega" },
  ].map((d) => {
    const bg = $(d.bg);
    const caixa = document.createElement("div");
    caixa.className = "letreiro";
    caixa.setAttribute("aria-hidden", "true");
    const trilho = document.createElement("div");
    trilho.className = "letreiro__trilho";
    caixa.appendChild(trilho);
    bg.appendChild(caixa);
    return { ...d, bgEl: bg, caixa, trilho, uw: 1, off: Math.random() * 400, px: 0 };
  });

  function montarLetreiros() {
    const g = G.g;
    root.style.setProperty("--letra", Math.round(g.mob ? g.H * .19 : Math.min(g.H * .36, g.W * .26)));
    LETREIROS.forEach((l) => {
      l.trilho.innerHTML = `<span class="letreiro__un">${l.txt}<i></i></span>`;
      l.uw = l.trilho.firstChild.getBoundingClientRect().width || 1;
      const n = Math.ceil((g.W * 2) / l.uw) + 1;
      l.trilho.innerHTML = l.trilho.firstChild.outerHTML.repeat(n);
    });
  }
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(montarLetreiros);
  montarLetreiros();
  addEventListener("resize", montarLetreiros);

  function letreiros(dt) {
    const g = G.g;
    const impulso = Math.min(Math.abs(g.vel) * 4, 600);
    const alvoPx = ptr && !reduz ? (ptr.x / g.W - .5) * -40 : 0;
    LETREIROS.forEach((l) => {
      if (l.fase) {
        const op = l.fase === "xiaomi" ? 1 - seg(g.P4, .05, .2) : seg(g.P4, .15, .3);
        l.caixa.style.opacity = op;
        if (op <= 0) return;
      }
      if (l.bgEl.style.visibility === "hidden") return;
      if (!reduz) l.off += dt * (26 + impulso);
      l.px = mola(l.px, alvoPx, 3, dt);
      const m = l.off % l.uw;
      const x = (l.dir < 0 ? -m : m - l.uw) + l.px;
      l.trilho.style.transform = `translate3d(${x}px,0,0)`;
    });
  }

  /* =========================================================
     2. Moldura em 3D
     Inclina na direção do cursor, balança com a velocidade da
     rolagem, e a foto desliza ao contrário para dar profundidade.
     ========================================================= */
  const brilho = $(".brilho", moldura);
  const T = { rx: 0, ry: 0, px: 0, py: 0, go: 0, gx: 50, gy: 30 };
  let lupaAtiva = false;

  function inclinar(dt) {
    const g = G.g;
    let rx = 0, ry = 0, px = 0, py = 0, go = 0;
    if (fino && ptr && g.introDone && !reduz && !lupaAtiva) {
      const nx = clamp((ptr.x - g.cx) / (g.W * .5), -1, 1);
      const ny = clamp((ptr.y - g.cy) / (g.H * .5), -1, 1);
      ry = nx * 10; rx = -ny * 8;
      px = -nx * .45; py = -ny * .45;
      const w = 7.5 * g.fs, h = 10 * g.fs;
      const dentro = Math.abs(ptr.x - g.cx) < w && Math.abs(ptr.y - g.cy) < h;
      go = dentro ? .9 : .3;
      T.gx = mola(T.gx, ((ptr.x - (g.cx - w)) / (2 * w)) * 100, 10, dt);
      T.gy = mola(T.gy, ((ptr.y - (g.cy - h)) / (2 * h)) * 100, 10, dt);
    }
    if (fino && !reduz && g.introDone) rx += clamp(g.vel * .6, -9, 9);

    T.rx = mola(T.rx, rx, 7, dt);
    T.ry = mola(T.ry, ry, 7, dt);
    T.px = mola(T.px, px, 7, dt);
    T.py = mola(T.py, py, 7, dt);
    T.go = mola(T.go, go, 6, dt);
    const s = moldura.style;
    s.setProperty("--rx", T.rx.toFixed(2) + "deg");
    s.setProperty("--ry", T.ry.toFixed(2) + "deg");
    s.setProperty("--px", T.px.toFixed(3) + "em");
    s.setProperty("--py", T.py.toFixed(3) + "em");
    s.setProperty("--qx", (-T.px * .7).toFixed(3) + "em");
    s.setProperty("--qy", (-T.py * .7).toFixed(3) + "em");
    brilho.style.opacity = T.go.toFixed(3);
    brilho.style.setProperty("--gx", T.gx.toFixed(1) + "%");
    brilho.style.setProperty("--gy", T.gy.toFixed(1) + "%");
  }

  /* =========================================================
     3. Seletor de cores (seção 1)
     Toque numa cor e a nova pintura se espalha em círculo a
     partir do botão. As cores são do iPhone 17 Pro; a troca é
     feita com filtro sobre a foto, por isso é ilustrativa.
     ========================================================= */
  const CORES = [
    { nome: "Laranja-cósmico", c: "#d9773f", f: "none" },
    { nome: "Azul-intenso", c: "#33415f", f: "hue-rotate(190deg) saturate(.7) brightness(.8)" },
    { nome: "Prata", c: "#d9dce1", f: "grayscale(1) brightness(1.2) contrast(.92)" },
  ];
  const iph = $(".foto--iphone");
  const tinta = iph.cloneNode();
  tinta.className = "foto foto--tinta";
  tinta.alt = "";
  tinta.removeAttribute("style");
  tinta.style.objectPosition = iph.style.objectPosition;
  tinta.style.visibility = "hidden";
  iph.after(tinta);

  const cores = document.createElement("div");
  cores.className = "cores";
  cores.setAttribute("role", "group");
  cores.setAttribute("aria-label", "Cores do iPhone 17 Pro");
  cores.innerHTML = `<span class="cores__nome" aria-live="polite">${CORES[0].nome}</span><div class="cores__lista">${
    CORES.map((c, i) => `<button type="button" class="cor" style="--c:${c.c}" data-i="${i}" aria-label="${c.nome}" aria-pressed="${i === 0}"></button>`).join("")
  }</div>`;
  corte.appendChild(cores);
  const nomeCor = $(".cores__nome", cores);
  let corAtual = 0, troca = null;

  cores.addEventListener("click", (e) => {
    const b = e.target.closest(".cor");
    if (!b) return;
    e.stopPropagation();
    const i = +b.dataset.i;
    if (i === corAtual && !troca) return;
    if (troca) iph.style.filter = CORES[troca.i].f;   // termina a troca anterior na hora
    const fr = moldura.getBoundingClientRect(), br = b.getBoundingClientRect();
    troca = {
      i, ini: performance.now(),
      x: ((br.left + br.width / 2 - fr.left) / fr.width) * 100,
      y: ((br.top + br.height / 2 - fr.top) / fr.height) * 100,
    };
    corAtual = i;
    tinta.style.filter = CORES[i].f;
    nomeCor.textContent = CORES[i].nome;
    $$(".cor", cores).forEach((o) => o.setAttribute("aria-pressed", o === b));
  });

  function trocarCor(now) {
    const g = G.g;
    cores.classList.toggle("visivel", g.introDone && G.cena.rev.lacrado <= 0);
    if (!troca) return;
    const t = reduz ? 1 : seg(now, troca.ini, troca.ini + 800);
    tinta.style.visibility = "visible";
    tinta.style.transform = iph.style.transform;
    tinta.style.clipPath = `circle(${(eio(t) * 150).toFixed(2)}% at ${troca.x}% ${troca.y}%)`;
    if (t >= 1) {
      iph.style.filter = CORES[troca.i].f;
      tinta.style.visibility = "hidden";
      troca = null;
    }
  }

  /* =========================================================
     4. Lupa de inspeção (seção 3)
     Com o mouse sobre a foto do técnico, uma lente amplia o
     detalhe embaixo do cursor: inspecione como a gente.
     ========================================================= */
  const semi = $(".foto--seminovo");
  const lupa = document.createElement("div");
  lupa.className = "lupa";
  lupa.setAttribute("aria-hidden", "true");
  const dica = document.createElement("div");
  dica.className = "dica";
  dica.setAttribute("aria-hidden", "true");
  dica.textContent = "Passe o mouse para inspecionar";
  corte.append(dica, lupa);
  let lupaUsada = false, lupaFundo = "";
  const ZOOM = 2.4;

  function inspecionar() {
    const g = G.g;
    const pode = fino && !reduz && fotoAtual() === "seminovo" && g.Q2 >= .6 && g.P3 <= 0;
    dica.classList.toggle("visivel", pode && !lupaUsada);
    if (pode) {
      // A lente usa uma versão maior da foto (carregada ao chegar na seção) para o detalhe ficar nítido
      const src = (semi.currentSrc || semi.src).replace(/w=\d+/, "w=1600");
      if (src !== lupaFundo) { lupa.style.backgroundImage = `url("${src}")`; lupaFundo = src; }
    }
    let dentro = false, mx = 0, my = 0;
    const w = 15 * g.fs, h = 20 * g.fs;
    if (pode && ptr) {
      mx = ptr.x - (g.cx - w / 2);
      my = ptr.y - (g.cy - h / 2);
      dentro = mx >= 0 && mx <= w && my >= 0 && my <= h;
    }
    lupaAtiva = dentro;
    lupa.classList.toggle("visivel", dentro);
    if (!dentro) return;
    lupaUsada = true;

    // Onde a foto está desenhada (object-fit: cover + object-position + escala 1.04)
    const nw = semi.naturalWidth || 3, nh = semi.naturalHeight || 2;
    const k = Math.max(w / nw, h / nh), dw = nw * k, dh = nh * k;
    const [opx, opy] = (semi.style.objectPosition || "50% 50%").split(" ").map((v) => parseFloat(v) / 100);
    const ox = (w - dw) * opx, oy = (h - dh) * opy;
    const qx = w / 2 + (mx - w / 2 - T.px * g.fs) / 1.04;
    const qy = h / 2 + (my - h / 2 - T.py * g.fs) / 1.04;
    const R = 3.4 * g.fs;
    lupa.style.width = lupa.style.height = 2 * R + "px";
    lupa.style.transform = `translate(${mx - R}px, ${my - R}px)`;
    lupa.style.backgroundSize = `${dw * 1.04 * ZOOM}px ${dh * 1.04 * ZOOM}px`;
    lupa.style.backgroundPosition = `${R - (qx - ox) * 1.04 * ZOOM}px ${R - (qy - oy) * 1.04 * ZOOM}px`;
  }

  /* =========================================================
     5a. Cursor próprio (só com mouse)
     ========================================================= */
  let ponto = null, anel = null, sobre = null;
  const C = { x: -100, y: -100, ax: -100, ay: -100, s: 1 };
  if (fino && !reduz) {
    ponto = document.createElement("div");
    ponto.className = "cursor";
    anel = document.createElement("div");
    anel.className = "cursor-anel";
    document.body.append(anel, ponto);
    root.classList.add("cursor-on");
    addEventListener("pointerover", (e) => { sobre = e.target.closest("a, button, #rota-pino"); }, { passive: true });
  }

  function cursor(dt) {
    if (!ponto) return;
    const mostrar = ptr && !lupaAtiva;
    ponto.style.opacity = anel.style.opacity = mostrar ? 1 : 0;
    if (!ptr) return;
    if (C.ax < -50) { C.ax = ptr.x; C.ay = ptr.y; }
    C.ax = mola(C.ax, ptr.x, 16, dt);
    C.ay = mola(C.ay, ptr.y, 16, dt);
    C.s = mola(C.s, sobre ? 1.9 : 1, 12, dt);
    ponto.style.transform = `translate3d(${ptr.x}px,${ptr.y}px,0)`;
    anel.style.transform = `translate3d(${C.ax}px,${C.ay}px,0) scale(${C.s.toFixed(3)})`;
    anel.classList.toggle("sobre", !!sobre);
  }

  /* =========================================================
     5b. Botões magnéticos: chegam perto do cursor
     ========================================================= */
  const imas = fino && !reduz ? $$(".pill, .chat, .chev, .nav__zap").map((el) => ({ el, x: 0, y: 0 })) : [];

  function magnetismo(dt) {
    imas.forEach((m) => {
      const r = m.el.getBoundingClientRect();
      let ax = 0, ay = 0;
      if (ptr && r.width) {
        const cx = r.left + r.width / 2 - m.x, cy = r.top + r.height / 2 - m.y;
        const dx = ptr.x - cx, dy = ptr.y - cy;
        const raio = Math.max(r.width, r.height) * .5 + 40;
        if (Math.hypot(dx, dy) < raio) { ax = dx * .32; ay = dy * .32; }
      }
      m.x = mola(m.x, ax, 12, dt);
      m.y = mola(m.y, ay, 12, dt);
      if (Math.abs(m.x) < .05 && Math.abs(m.y) < .05 && !ax && !ay) {
        if (m.el.style.translate) m.el.style.translate = "";
        return;
      }
      m.el.style.translate = `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px`;
    });
  }

  /* =========================================================
     6. Texto que rola no hover (botões e links da barra)
     ========================================================= */
  $$(".pill, .nav__links a").forEach((a) => {
    const txt = a.textContent.trim();
    a.innerHTML = `<span class="rola"><span class="rola__a">${txt}</span><span class="rola__b" aria-hidden="true">${txt}</span></span>`;
  });
  // Depois de um clique com mouse, solta o foco: senão as setas do teclado
  // fazem o link clicado ficar com o contorno de foco aceso
  addEventListener("pointerup", (e) => {
    if (e.pointerType !== "mouse") return;
    const a = e.target.closest("#nav a[data-ir], .js-prox, .chev, .cor");
    if (a) setTimeout(() => a.blur(), 0);
  });

  /* =========================================================
     7. Moto na rota e confete na entrega
     ========================================================= */
  const moto = $("#rota-moto"), pino = $("#rota-pino"), revela = $("#rota-revela");
  const tela = document.createElement("canvas");
  tela.id = "confete";
  tela.setAttribute("aria-hidden", "true");
  tela.style.visibility = "hidden";
  document.body.appendChild(tela);
  const ctx = tela.getContext("2d");
  let dpr = 1, pecas = [], sujo = false, estourou = false;
  function medirTela() {
    dpr = Math.min(2, devicePixelRatio || 1);
    tela.width = innerWidth * dpr;
    tela.height = innerHeight * dpr;
  }
  medirTela();
  addEventListener("resize", medirTela);

  const TONS = ["#3446d4", "#e2a23b", "#eef1f8", "#23947a", "#6b7cf0"];
  function estourar(x, y, n = 90) {
    if (reduz) return;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.15;
      const v = 320 + Math.random() * 680;
      pecas.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        rot: Math.random() * 6.28, vr: (Math.random() - .5) * 14,
        w: 6 + Math.random() * 6, h: 3 + Math.random() * 4,
        cor: TONS[i % TONS.length], vida: 0, max: 1.3 + Math.random() * .9,
      });
    }
  }
  pino.addEventListener("click", () => {
    const [ex, ey] = G.g.rotaFim;
    estourar(ex, ey - 25, 60);
  });

  function confete(dt) {
    if (!pecas.length) {
      if (sujo) { ctx.clearRect(0, 0, tela.width, tela.height); sujo = false; tela.style.visibility = "hidden"; }
      return;
    }
    if (!sujo) tela.style.visibility = "visible";
    sujo = true;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    const arrasto = Math.pow(.985, dt * 60);
    pecas = pecas.filter((p) => {
      p.vida += dt;
      if (p.vida >= p.max) return false;
      p.vy += 1500 * dt;
      p.vx *= arrasto; p.vy *= arrasto;
      p.x += p.vx * dt; p.y += p.vy * dt;
      p.rot += p.vr * dt;
      ctx.save();
      ctx.globalAlpha = 1 - seg(p.vida, p.max * .7, p.max);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.rot * 1.7));   // gira em 3D
      ctx.fillStyle = p.cor;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
      return true;
    });
  }

  function entrega(now) {
    const g = G.g;
    const r = seg(g.P4, .55, .8);
    const op = seg(r, 0, .04) * (1 - seg(g.P4, .79, .83));
    moto.style.opacity = op;
    if (op > 0) {
      const len = g.rotaLen * r;
      const p = revela.getPointAtLength(len);
      const q = revela.getPointAtLength(Math.min(g.rotaLen, len + 4));
      const vira = q.x < p.x ? -1 : 1;
      const sacode = reduz ? 0 : Math.sin(now / 45) * 1.2;
      moto.setAttribute("transform", `translate(${p.x} ${p.y - 22 + sacode}) scale(${vira} 1)`);
    }
    pino.classList.toggle("ativo", g.P4 > .82);
    if (g.P4 >= .82 && g.state === 5 && !estourou) {
      estourou = true;
      const [ex, ey] = g.rotaFim;
      estourar(ex, ey - 25);
    }
    if (g.P4 < .7) estourou = false;
  }

  /* =========================================================
     8. Letras do logo pulam no hover
     ========================================================= */
  const nomeLogo = $(".logo__nome");
  nomeLogo.innerHTML = [...nomeLogo.textContent].map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join("");

  /* =========================================================
     Celular: a foto fica fixa no meio da tela e os textos rolam
     por ela. O texto passa por trás da foto (CSS) e some enquanto
     cruza, para nunca ficar ilegível em cima da imagem.
     ========================================================= */
  // A posição de cada texto dentro do seu painel é medida só quando o
  // layout muda; a cada quadro basta somar o deslocamento do painel.
  // Assim não se força o navegador a recalcular o layout toda hora.
  const cruzam = $$(".painel h1, .painel h2, .copy").map((el) => ({
    el,
    alvo: el.querySelector(".fold-visual") || el,   // #h5a/#h5b já usam opacity no próprio título
    painel: el.closest(".painel"),
    off: 0, h: 0, v: 1,
  }));
  function medirTextos() {
    cruzam.forEach((c) => {
      const r = c.el.getBoundingClientRect(), pr = c.painel.getBoundingClientRect();
      c.off = r.top - pr.top;
      c.h = r.height;
    });
  }
  medirTextos();
  addEventListener("resize", medirTextos);
  if (document.fonts) document.fonts.ready.then(medirTextos);
  const painelY = (p) => {
    const m = /translate3d\(0px?, ?(-?[\d.]+)px/.exec(p.style.transform);
    return m ? +m[1] : 0;
  };

  function cruzar() {
    const g = G.g;
    const folga = 6;
    const topo = g.cy - 10 * g.fs - folga, base = g.cy + 10 * g.fs + folga;
    cruzam.forEach((c) => {
      let v = 1;
      if (g.mob && c.h) {
        const t = painelY(c.painel) + c.off, b = t + c.h;
        if (b > topo && t < base) {
          const sobre = (Math.min(b, base) - Math.max(t, topo)) / Math.min(c.h, base - topo);
          v = clamp(1 - sobre * 2.5);
        }
      }
      v = Math.round(v * 100) / 100;
      if (v !== c.v) { c.v = v; c.alvo.style.opacity = v >= 1 ? "" : v; }
    });
  }

  /* ---------- Quadro a quadro ---------- */
  G.quadro.push((now, dt) => {
    letreiros(dt);
    cruzar();
    inclinar(dt);
    trocarCor(now);
    inspecionar();
    cursor(dt);
    magnetismo(dt);
    entrega(now);
    confete(dt);
  });
})();
