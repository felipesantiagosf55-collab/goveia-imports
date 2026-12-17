/* =========================================================
   Goveia Express & Imports — motor da história em rolagem

   Seções 1 → 2 → 3: rolagem normal (Lenis). A moldura com as fotos
   fica parada e cada seção revela uma foto nova.
   Seções 3 → 4 → 5: etapas com tempo. Um gesto = uma transição.
   ========================================================= */
(() => {
  "use strict";

  /* ---------- Configuração da loja ---------- */
  const WHATSAPP = "554399301558"; // DDI + DDD + número, só dígitos

  /* ---------- Utilidades ---------- */
  const $ = (s) => document.querySelector(s);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ss = (t) => t * t * (3 - 2 * t);
  const eo3 = (t) => 1 - Math.pow(1 - t, 3);
  const eio = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const reduz = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  /* ---------- Links do WhatsApp ---------- */
  document.querySelectorAll(".js-zap").forEach((a) => {
    a.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(a.dataset.msg || "Olá, Goveia! Vim pelo site e gostaria de saber quais iPhones e Xiaomis vocês têm disponíveis, lacrados e seminovos.")}`;
    a.target = "_blank";
    a.rel = "noopener";
  });

  /* ---------- Elementos ---------- */
  const nav = $("#nav"), spacer = $("#spacer"), stage = $("#stage");
  const bg = [null, $(".bg1"), $(".bg2"), $(".bg3"), $(".bg4")];
  const tx = [null, $("#t1"), $("#t2"), $("#t3"), $("#t4")];
  const g4 = $("#g4"), g5 = $("#g5"), h5a = $("#h5a"), h5b = $("#h5b");
  const chev = $("#chev");
  const el = {
    moldura: $(".moldura"),
    foto: {
      iphone: $(".foto--iphone"), lacrado: $(".foto--lacrado"), seminovo: $(".foto--seminovo"),
      xiaomi: $(".foto--xiaomi"), moto: $(".foto--moto"), porta: $(".foto--porta"),
    },
    bat: $(".cartao--bat"), anel: $(".bt-valor"), pct: $(".bt-pct"),
    checks: [...document.querySelectorAll(".bt-lista li")],
    notif: $(".cartao--notif"), ntA: $(".nt-a"), ntB: $(".nt-b"),
    rotaLinha: $("#rota-linha"), rotaRevela: $("#rota-revela"), pino: $("#rota-pino"),
  };

  /* ---------- Rolagem suave ---------- */
  let lenis = null;
  if (window.Lenis) {
    lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true, wheelMultiplier: 1, autoRaf: false,
    });
  }
  const rolagem = {
    get y() { return lenis ? lenis.scroll : scrollY; },
    get vel() { return lenis ? lenis.velocity : 0; },
    parar() { lenis ? lenis.stop() : root.classList.add("travado"); },
    soltar() { lenis ? lenis.start() : root.classList.remove("travado"); },
    ir(y, dur) {
      if (lenis) lenis.scrollTo(y, { duration: reduz ? 0.01 : dur, force: true });
      else scrollTo({ top: y, behavior: reduz ? "auto" : "smooth" });
    },
  };
  rolagem.parar();
  history.scrollRestoration = "manual";
  scrollTo(0, 0);

  /* ---------- Geometria ---------- */
  let W, H, u, mob, NAVH, H2, MAXA;
  let cx, cy, fs, rotaLen = 1, rotaFim = [0, 0];

  function vars(painel, v) {
    for (const k in v) painel.style.setProperty("--" + k, Math.round(v[k]));
  }

  function layout() {
    W = innerWidth; H = innerHeight;
    u = Math.min(W / 1440, H / 900);
    mob = W <= 820 || (H > W && W <= 1100);
    root.classList.toggle("mob", mob);
    root.style.setProperty("--u", u + "px");
    NAVH = mob ? 64 : Math.round(74 * u);
    H2 = mob ? H : Math.round(H * 0.65);
    MAXA = H + H2;
    spacer.style.height = MAXA + H + "px";
    bg[2].style.height = tx[2].style.height = H2 + "px";

    if (mob) {
      const v = { hy: Math.max(84, H * .115), cb: H * .095, db: H * .045, chb: H * .03, cy: H * .5 - 24 };
      [1, 2, 3, 4].forEach((i) => vars(tx[i], v));
      vars(document.body, v);
    } else {
      const v = { hy: H * .165, cb: 53 * u + H * .02, db: 42 * u, chb: 26 * u + H * .02, cy: H * .165 + 160 * u - 24 * u };
      [1, 3, 4].forEach((i) => vars(tx[i], v));
      vars(tx[2], { hy: H2 * .2 + NAVH * .2, cb: H2 * .085, db: H2 * .045, chb: H2 * .045, cy: H2 * .2 + NAVH * .2 + 136 * u });
      vars(document.body, v);
    }

    // Moldura: 15em x 20em (retrato 3:4)
    let fh;
    if (mob) {
      // A foto ocupa a faixa livre entre o título mais baixo e o texto mais alto
      // de todas as seções, para nunca encostar neles quando a seção está parada.
      const v = { hy: Math.max(84, H * .115), cb: H * .095 }, folga = 18;
      let topo = 0, base = H;
      [["#t1 h1", "#t1 .copy"], ["#t2 h2", "#t2 .copy"], ["#t3 h2", "#t3 .copy"], ["#g4 h2", "#g4 .copy"], ["#h5a", "#g5 .copy"]]
        .forEach(([h, c]) => {
          topo = Math.max(topo, v.hy + $(h).offsetHeight + folga);
          base = Math.min(base, H - v.cb - $(c).offsetHeight - folga);
        });
      fh = Math.max(H * .2, Math.min(H * .35, W * .8 * 4 / 3, base - topo));
      cx = W * .5;
      cy = base - topo >= fh ? (topo + base) / 2 : H * .47;
    }
    else { fh = Math.min(H * .54, W * .4); cx = W * .47; cy = H * .53; }
    fs = fh / 20;
    stage.style.fontSize = fs + "px";

    // Rota da moldura até a porta do cliente
    const sx = cx + 7.5 * fs, sy = cy + 2 * fs;
    const ex = mob ? W - 28 : W * .84, ey = mob ? cy + 9 * fs : H * .64;
    const d = `M${sx} ${sy} C ${sx + (ex - sx) * .4} ${sy + fs * 5}, ${ex - (ex - sx) * .3} ${ey + fs * 5}, ${ex} ${ey}`;
    el.rotaLinha.setAttribute("d", d);
    el.rotaRevela.setAttribute("d", d);
    rotaLen = el.rotaRevela.getTotalLength();
    el.rotaRevela.style.strokeDasharray = rotaLen;
    rotaFim = [ex, ey];
  }
  layout();
  addEventListener("resize", layout);
  if (document.fonts) document.fonts.ready.then(layout);   // medidas finais com a fonte carregada

  /* ---------- Estado da história ---------- */
  let state = 3;           // 3 = rolagem livre (seções 1–3); 4 e 5 = etapas
  let P3 = 0, P4 = 0;      // progresso das etapas
  let Q1 = 0, Q2 = 0;      // batidas da rolagem livre (vira a tela / bateria)
  let anim = null, lastStep = -1e9, pend = 0, pendTimer = null, atBottomSince = 0;
  let introT0 = 0, introL = reduz ? 1 : 0, introDone = false;
  let alvoSec = 0, indo = false;

  const DUR = { P3: 1.75, P4: 3.4 };
  const atBottom = () => !anim && rolagem.y >= MAXA - 2 && Math.abs(rolagem.vel) < 0.5;
  const restante = () => (anim ? Math.max(0, anim.ini + anim.dur - performance.now()) : 0);

  function fila(dir, ms) {
    pend = dir;
    clearTimeout(pendTimer);
    pendTimer = setTimeout(() => { pendTimer = null; const d = pend; pend = 0; step(d); }, ms);
  }

  function step(dir) {
    const now = performance.now();
    if (!dir) return;
    if (state === 3 && dir < 0) return;      // a rolagem da página cuida disso
    if (state === 5 && dir > 0) return;
    if (state === 3) {
      const pronto = introDone && Q2 >= 1 && atBottomSince && now - atBottomSince > 250;
      if (!pronto) { if (rolagem.y >= MAXA - 2) fila(dir, 150); return; }
    }
    const espera = Math.max(lastStep + 1100 - now, restante());
    if (espera > 0) { fila(dir, Math.max(espera, 120)); return; }

    lastStep = now;
    const chave = (dir > 0 ? state : state - 1) === 3 ? "P3" : "P4";
    const atual = chave === "P3" ? P3 : P4;
    const alvo = dir > 0 ? 1 : 0;
    const dur = reduz ? 500 : DUR[chave] * Math.abs(alvo - atual) * (dir < 0 ? 0.7 : 1) * 1000;
    anim = { chave, de: atual, para: alvo, ini: now, dur: Math.max(dur, 1) };
    state += dir;
    if (state > 3) rolagem.parar();
  }

  function proxima() {
    if (!introDone) return;
    const y = rolagem.y;
    if (state >= 4) step(1);
    else if (y < H - NAVH - 4) rolagem.ir(mob ? H : H - Math.round(H * .28), 1.3);
    else if (y < MAXA - 4) rolagem.ir(MAXA, 1.1);
    else step(1);
  }
  chev.addEventListener("click", proxima);
  document.querySelectorAll(".js-prox").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); proxima(); }));
  document.querySelectorAll("[data-ir]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    alvoSec = +a.dataset.ir; indo = false;   // se a abertura ainda estiver rodando, vai assim que ela terminar
  }));

  /* ---------- Entrada: roda do mouse ---------- */
  let lastEvt = 0, hist = [], armed = true;
  addEventListener("wheel", (e) => {
    if (state > 3 || !introDone) e.preventDefault();
    let d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (e.deltaMode === 1) d *= 33; else if (e.deltaMode === 2) d *= innerHeight;
    const now = performance.now(), gap = now - lastEvt;
    lastEvt = now;
    const a = Math.abs(d);
    if (a < 1) return;
    if (gap > 180) { hist = []; armed = true; }
    const prev = hist.slice(-4);
    const avg = prev.length ? prev.reduce((x, y) => x + y, 0) / prev.length : 0;
    const ultimo = hist.length ? hist[hist.length - 1] : 0;
    hist.push(a); if (hist.length > 8) hist.shift();
    if (ultimo && a < ultimo * 0.97) armed = true;
    const impulso = armed && (!prev.length || a > avg * 1.35 + 2);
    if (impulso) armed = false;
    const continuo = prev.length >= 2 && a >= avg * 0.98 && a >= 8 && now - lastStep >= 1100;
    if (!introDone) return;
    alvoSec = 0;
    if (state === 3) { if (d > 0 && impulso && rolagem.y >= MAXA - 2) step(1); }
    else if (impulso || continuo) step(Math.sign(d));
  }, { passive: false });

  /* ---------- Entrada: toque ---------- */
  let t0x = 0, t0y = 0;
  addEventListener("touchstart", (e) => { t0x = e.touches[0].clientX; t0y = e.touches[0].clientY; }, { passive: true });
  addEventListener("touchmove", (e) => { if (state > 3 || !introDone) e.preventDefault(); }, { passive: false });
  addEventListener("touchend", (e) => {
    if (!introDone) return;
    const t = e.changedTouches[0];
    const dy = t0y - t.clientY, dx = t0x - t.clientX;
    if (Math.abs(dy) < 40 || Math.abs(dy) < Math.abs(dx)) return;
    const dir = Math.sign(dy);
    alvoSec = 0;
    if (state > 3) step(dir);
    else if (dir > 0 && rolagem.y >= MAXA - 2) step(1);
  }, { passive: true });

  /* ---------- Entrada: teclado ---------- */
  addEventListener("keydown", (e) => {
    if (!introDone || e.target.closest("input, textarea")) return;
    const frente = ["ArrowDown", "PageDown", " "].includes(e.key);
    const tras = ["ArrowUp", "PageUp"].includes(e.key);
    if (!frente && !tras) return;
    if (state > 3) { e.preventDefault(); step(frente ? 1 : -1); }
    else if (frente && rolagem.y >= MAXA - 2) { e.preventDefault(); step(1); }
  });

  /* ---------- Abertura ---------- */
  const revelar = () => document.querySelectorAll("#t1 .reveal").forEach((r, i) => {
    r.style.animationDelay = 120 + i * 70 + "ms";
    r.classList.add("in");
  });
  let introIniciada = false;
  const iniciarIntro = () => {
    if (introIniciada) return;
    introIniciada = true;
    revelar();
    introT0 = performance.now();
  };
  const primeira = $(".foto--iphone");
  Promise.all([
    document.fonts ? document.fonts.ready : null,
    primeira.decode ? primeira.decode().catch(() => {}) : null,
  ]).then(iniciarIntro);
  setTimeout(iniciarIntro, 2500);   // se a foto demorar (rede lenta), a abertura começa mesmo assim

  /* ---------- Títulos que se desdobram como papel ----------
     Versão em JS puro do efeito FoldText (estilo "paper", por letra,
     dobradiça no topo). Cada letra começa dobrada a 92° e abre em
     cascata; perto do cursor as letras dobram um pouco e voltam. */
  const FOLD = { angulo: 92, dur: 650, stagger: 45, refoldRaio: 140, refoldAngulo: 45, vinco: .55 };
  const titulos = {};

  document.querySelectorAll(".fold").forEach((h) => {
    const linhas = h.innerHTML.split(/<br\s*\/?>/i).map((l) => l.trim());
    const texto = linhas.join(" ");
    const pecas = [];
    const visual = linhas.map((linha) => linha.split(/\s+/).map((palavra) =>
      `<span class="fold-palavra">${Array.from(palavra).map((ch) =>
        `<span class="fold-seg"><span class="fold-peca" data-t="${ch}">${ch}</span></span>`).join("")}</span>`
    ).join(" ")).join("<br>");
    h.innerHTML = `<span class="sr-only">${texto}</span><span class="fold-visual" aria-hidden="true">${visual}</span>`;
    h.querySelectorAll(".fold-peca").forEach((el) => pecas.push({ el, r: 0, alvo: 0 }));
    // O texto de apoio da mesma seção entra junto com o título
    const copy = h.dataset.fold === "5b" ? null : h.parentElement.querySelector(".copy");
    titulos[h.dataset.fold] = { h, pecas, t0: -1, ativo: false, copy };
  });

  /* Texto de apoio: cada palavra sobe e perde o desfoque, em cascata */
  document.querySelectorAll(".copy p:not(.credito)").forEach((p) => {
    let i = 0;
    [...p.childNodes].forEach((n) => {
      if (n.nodeType !== 3) return;
      const frag = document.createDocumentFragment();
      n.textContent.split(/(\s+)/).forEach((parte) => {
        if (!parte) return;
        if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(parte)); return; }
        const s = document.createElement("span");
        s.className = "w";
        s.style.setProperty("--i", i++);
        s.textContent = parte;
        frag.appendChild(s);
      });
      n.replaceWith(frag);
    });
  });

  function foldTocar(id, now) {
    const t = titulos[id];
    if (!t || t.ativo) return;
    t.ativo = true;
    t.t0 = reduz ? now - 1e5 : now;
    if (t.copy) t.copy.classList.add("ativa");
  }
  function foldResetar(id) {
    const t = titulos[id];
    if (!t || !t.ativo) return;
    t.ativo = false;
    t.t0 = -1;
    if (t.copy) t.copy.classList.remove("ativa");
  }

  let ponteiro = null;
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") ponteiro = { x: e.clientX, y: e.clientY }; }, { passive: true });
  document.documentElement.addEventListener("pointerleave", () => { ponteiro = null; });

  function foldDesenhar(now, dt) {
    for (const id in titulos) {
      const t = titulos[id];
      const visivel = t.h.offsetParent !== null && getComputedStyle(t.h).visibility !== "hidden";
      // Mira do cursor: só mede quando o cursor está perto do título
      let perto = false, caixa = null;
      if (ponteiro && visivel && t.ativo && !reduz) {
        caixa = t.h.getBoundingClientRect();
        const R = FOLD.refoldRaio;
        perto = ponteiro.x > caixa.left - R && ponteiro.x < caixa.right + R && ponteiro.y > caixa.top - R && ponteiro.y < caixa.bottom + R;
      }
      t.pecas.forEach((p, i) => {
        let alvo = 0;
        if (perto) {
          const b = p.el.parentElement.getBoundingClientRect();
          const d = Math.hypot(b.left + b.width / 2 - ponteiro.x, b.top + b.height / 2 - ponteiro.y) / FOLD.refoldRaio;
          if (d < 1) alvo = 1 - d * d * (3 - 2 * d);
        }
        const taxa = alvo > p.r ? 14 : 6;
        p.r += (alvo - p.r) * (1 - Math.exp(-taxa * dt));
        if (Math.abs(alvo - p.r) < .001) p.r = alvo;

        const prog = t.t0 < 0 ? 0 : eo3(clamp((now - t.t0 - i * FOLD.stagger) / FOLD.dur));
        const tilt = p.r * FOLD.refoldAngulo;
        const chave = prog.toFixed(4) + "|" + tilt.toFixed(2);
        if (p.ultimo === chave) return;     // nada mudou: não toca no DOM
        p.ultimo = chave;
        p.el.style.transform = `rotateX(${-((1 - prog) * FOLD.angulo + tilt)}deg)`;
        p.el.style.opacity = prog;
        p.el.style.setProperty("--vinco", FOLD.vinco * clamp(1 - prog + tilt / 90));
      });
    }
  }

  /* ---------- Desenho ---------- */
  const mostra = (n, y, vis) => {
    const t = `translate3d(0,${y}px,0)`;
    bg[n].style.transform = tx[n].style.transform = t;
    bg[n].style.visibility = tx[n].style.visibility = vis ? "visible" : "hidden";
  };

  function desenhar() {
    const sc = rolagem.y;
    const top2 = H - sc, top3 = H + H2 - sc;
    const c = eio(seg(P3, 0, .38));

    mostra(1, -sc, sc < H);
    mostra(2, top2, top2 < H && top2 > -H2);
    mostra(3, top3 + c * H, top3 < H && c < 1);
    mostra(4, -H + c * H, c > 0);

    // Barra: troca de cor instantânea
    const navEscura = c * H > NAVH * .5;
    nav.style.background = navEscura ? "#141a26" : top3 < NAVH ? "#f3f5f9" : "#ebeff5";
    nav.style.color = navEscura ? "#eef1f8" : "#172033";

    // Tom do chevron conforme a seção no meio da tela
    let tom;
    if (c > .5) tom = "#eef1f8";
    else if (top3 < H * .5) tom = "#172033";
    else if (top2 < H * .5 && top2 + H2 > H * .5) tom = "#eef1f8";
    else tom = "#172033";
    root.style.setProperty("--tom", tom);
    chev.style.visibility = state === 5 ? "hidden" : "visible";

    // Textos das seções 4 e 5
    const xo = seg(P4, 0, .15), xi = seg(P4, .09, .2);
    g4.style.opacity = 1 - ss(xo);
    g4.style.transform = `translateY(${-xo * xo * H * .3}px)`;
    g4.style.visibility = xo >= 1 ? "hidden" : "visible";
    g5.style.opacity = ss(xi);
    g5.style.transform = `translateY(${(1 - eo3(xi)) * H * .06}px)`;
    g5.style.visibility = xi > 0 ? "visible" : "hidden";
    const y5 = ss(seg(P4, .92, 1));
    h5a.style.opacity = 1 - y5;
    h5b.style.opacity = y5;

    // Quando cada título se desdobra (e quando volta a ficar dobrado, já fora da tela)
    const agora = performance.now();
    const regra = (id, tocar, resetar) => { if (tocar) foldTocar(id, agora); else if (resetar) foldResetar(id); };
    regra("1", introIniciada && sc < H * .6, sc >= H);
    regra("2", top2 < H * .72 && top2 > -H2 * .5, top2 >= H || top2 <= -H2);
    regra("3", top3 < H * .72 && c < .5, top3 >= H || c >= 1);
    regra("4", c > .6 && P4 < .1, c <= 0 || P4 >= .15);
    regra("5a", P4 > .12 && P4 < .92, P4 <= .09);
    regra("5b", P4 >= .93, P4 < .92);

    /* --- A moldura e as fotos --- */
    stage.style.transform = `translate3d(${cx - 7.5 * fs}px,${cy - 10 * fs}px,0)`;

    // Abertura: a moldura se abre do centro mostrando o iPhone
    const L = introL;
    el.moldura.style.opacity = seg(L, 0, .15);
    // --rx/--ry: inclinação 3D controlada pelo efeitos.js (cursor e velocidade da rolagem)
    el.moldura.style.transform = `scale(${lerp(.9, 1, eo3(L))}) rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))`;
    const f = el.foto;
    f.iphone.style.clipPath = `inset(${(1 - L) * 50}% ${(1 - L) * 50}%)`;
    f.iphone.style.transform = `translate(var(--px, 0em), var(--py, 0em)) scale(${lerp(1.25, 1.04, eo3(L))})`;

    // Cada etapa revela a próxima foto como uma cortina
    const rev = cena.rev;
    rev.iphone = L;
    rev.lacrado = eio(seg(Q1, 0, .75));
    rev.seminovo = eio(seg(Q2, 0, .6));
    rev.xiaomi = eio(seg(P3, .38, .85));
    rev.moto = eio(seg(P4, .18, .5));
    rev.porta = eio(seg(P4, .8, .98));
    cortina(f.lacrado, rev.lacrado, "sobe");
    cortina(f.seminovo, rev.seminovo, "sobe");
    cortina(f.xiaomi, rev.xiaomi, "desce");
    cortina(f.moto, rev.moto, "sobe");
    cortina(f.porta, rev.porta, "sobe");

    // Seminovos: cartão com a saúde da bateria e a revisão
    const bIn = seg(Q2, .35, .6);
    el.bat.style.opacity = ss(bIn) * (1 - seg(P3, .38, .55));
    el.bat.style.transform = `translate(var(--qx, 0em), var(--qy, 0em)) translateY(${(1 - eo3(bIn)) * 1.5}em)`;
    const carga = 100 * eo3(seg(Q2, .45, .85));
    el.anel.style.strokeDashoffset = 264 * (1 - carga / 100);
    el.pct.textContent = Math.round(carga) + "%";
    el.checks.forEach((li, i) => li.style.setProperty("--ok", seg(Q2, .6 + i * .08, .7 + i * .08)));

    // Entrega: aviso de saída, rota até a porta, aviso de entregue
    const nIn = seg(P4, .45, .58);
    el.notif.style.opacity = ss(nIn);
    el.notif.style.transform = `translate(var(--qx, 0em), var(--qy, 0em)) translateY(${-(1 - eo3(nIn)) * 2}em)`;
    el.ntA.style.opacity = 1 - seg(P4, .84, .9);
    el.ntB.style.opacity = seg(P4, .88, .94);

    const r = seg(P4, .55, .8), pin = seg(P4, .72, .82);
    el.rotaRevela.style.strokeDashoffset = rotaLen * (1 - r);
    el.pino.style.opacity = pin;
    el.pino.setAttribute("transform", `translate(${rotaFim[0]} ${rotaFim[1]}) scale(${lerp(.4, 1, eo3(pin))})`);
  }

  function cortina(img, r, sentido) {
    img.style.visibility = r > 0 ? "visible" : "hidden";
    const resto = (1 - r) * 100;
    img.style.clipPath = sentido === "sobe" ? `inset(${resto}% 0 0 0)` : `inset(0 0 ${resto}% 0)`;
    img.style.transform = `translate(var(--px, 0em), var(--py, 0em)) scale(${lerp(1.15, 1.04, eo3(r))})`;
  }

  /* ---------- Ponte para o efeitos.js ----------
     Os efeitos extras leem o estado da história por aqui e
     registram funções que rodam a cada quadro. */
  const cena = { rev: {} };
  window.Goveia = {
    cena,
    quadro: [],
    get g() {
      return {
        W, H, H2, NAVH, mob, cx, cy, fs, state, P3, P4, Q1, Q2,
        introL, introDone, vel: rolagem.vel, sc: rolagem.y, rotaFim, rotaLen,
      };
    },
  };

  /* ---------- Laço principal ---------- */
  let ultimo = performance.now();
  function frame(now) {
    if (lenis) lenis.raf(now);
    const dt = Math.min(.1, (now - ultimo) / 1000);
    ultimo = now;

    // Abertura: segura 0,35 s e abre a caixa em 1,6 s
    if (!introDone && introIniciada) {
      introL = reduz ? 1 : eio(seg(now - introT0, 350, 1950));
      if (introL >= 1) { introDone = true; rolagem.soltar(); }
    }

    // Etapas com tempo
    if (anim) {
      const t = seg(now, anim.ini, anim.ini + anim.dur);
      const v = lerp(anim.de, anim.para, t);
      if (anim.chave === "P3") P3 = v; else P4 = v;
      if (t >= 1) { anim = null; if (state === 3) rolagem.soltar(); }
    }

    // Batidas da rolagem livre
    if (introDone && state === 3 && !anim) {
      const sc = rolagem.y, top2 = H - sc, top3 = H + H2 - sc;
      const quer1 = top2 < H * .5, quer2 = top3 < H * .45;
      if (reduz) {
        Q1 = quer1 ? 1 : 0;
        Q2 = quer1 && quer2 ? 1 : 0;
      } else {
        if (quer1 && Q1 < 1 && Q2 <= 0) Q1 += dt / 1.4;
        if (!quer1 && Q2 <= 0 && Q1 > 0) Q1 -= dt / (1.4 * .6);
        if (quer2 && Q1 >= 1 && Q2 < 1) Q2 += dt / 1.8;
        if (!quer2 && Q2 > 0 && P3 <= 0) Q2 -= dt / (1.8 * .6);
        Q1 = clamp(Q1); Q2 = clamp(Q2);
      }
    }

    // Fundo da página
    if (atBottom()) { if (!atBottomSince) atBottomSince = now; } else atBottomSince = 0;

    // Navegação pelos links da barra
    if (alvoSec && introDone) {
      const quer = alvoSec <= 3 ? 3 : alvoSec;
      if (state > quer) { if (!anim && !pendTimer) step(-1); }
      else if (state < quer) {
        if (!indo) { rolagem.ir(MAXA, 1.1); indo = true; }
        if (!anim && !pendTimer) step(1);
      } else if (!anim) {
        if (quer === 3) rolagem.ir(alvoSec === 1 ? 0 : alvoSec === 2 ? (mob ? H : H - Math.round(H * .28)) : MAXA, 1.2);
        alvoSec = 0; indo = false;
      }
    }

    desenhar();
    foldDesenhar(now, dt);
    for (const fn of window.Goveia.quadro) fn(now, dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
