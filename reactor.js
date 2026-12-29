// J.A.R.V.I.S. ARC REACTOR MARK VII — Anillos holográficos concéntricos azules y dorados,
// líneas de circuito radiales, centro blanco brillante, onda de voz y mini reactor en dock.
// Renderizado por capas cacheadas en offscreen canvas para nitidez máxima y 60fps en celular.
(() => {
  const TAU = Math.PI * 2;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  // Generador pseudoaleatorio determinista para diseño consistente e intrincado
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  // Destello sutil de 4 puntas (sin shadowBlur)
  function drawStar(ctx, x, y, arm, thick, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(x, y - arm);
    ctx.lineTo(x + thick, y - thick);
    ctx.lineTo(x + arm, y);
    ctx.lineTo(x + thick, y + thick);
    ctx.lineTo(x, y + arm);
    ctx.lineTo(x - thick, y + thick);
    ctx.lineTo(x - arm, y);
    ctx.lineTo(x - thick, y - thick);
    ctx.closePath();
    ctx.fill();
  }

  // Construye una capa circular cacheada de altísima precisión (circuitos azules y dorados)
  function buildRingLayer(sizePx, dpr, layerIndex) {
    const off = document.createElement("canvas");
    off.width = sizePx;
    off.height = sizePx;
    const ctx = off.getContext("2d");
    if (!ctx) return off;

    const c = sizePx * 0.5;
    const R = sizePx * 0.485;
    const rng = makeRng(7007 + layerIndex * 1931);

    ctx.lineCap = "butt";
    ctx.lineJoin = "miter";

    const addArc = (r, a0, a1, lw, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw * dpr;
      ctx.beginPath();
      ctx.arc(c, c, r * R, a0, a1);
      ctx.stroke();
    };

    const addTicks = (r0, r1, count, lw, prob, color, altGold = false) => {
      ctx.lineWidth = lw * dpr;
      for (let i = 0; i < count; i++) {
        if (rng() > prob) continue;
        const a = (i / count) * TAU;
        const cos = Math.cos(a), sin = Math.sin(a);
        const lenMod = 0.6 + rng() * 0.8;
        const rr1 = r0 + (r1 - r0) * lenMod;
        ctx.strokeStyle = altGold && rng() < 0.34
          ? `rgba(224, 176, 98, ${0.42 + rng() * 0.46})`
          : color;
        ctx.beginPath();
        ctx.moveTo(c + cos * r0 * R, c + sin * r0 * R);
        ctx.lineTo(c + cos * rr1 * R, c + sin * rr1 * R);
        ctx.stroke();
      }
    };

    const addCircuits = (rStart, rEnd, count, isGoldBias) => {
      for (let i = 0; i < count; i++) {
        const a = rng() * TAU;
        const midR = rStart + (rEnd - rStart) * (0.3 + rng() * 0.45);
        const bend = (rng() < 0.5 ? 1 : -1) * (0.04 + rng() * 0.14);
        const isGold = rng() < isGoldBias;
        const alpha = 0.28 + rng() * 0.52;
        const col = isGold
          ? `rgba(232, 184, 102, ${alpha})`
          : `rgba(82, 206, 255, ${alpha})`;

        ctx.strokeStyle = col;
        ctx.lineWidth = (0.55 + rng() * 0.65) * dpr;
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a) * rStart * R, c + Math.sin(a) * rStart * R);
        ctx.lineTo(c + Math.cos(a) * midR * R, c + Math.sin(a) * midR * R);
        ctx.lineTo(c + Math.cos(a + bend) * midR * R, c + Math.sin(a + bend) * midR * R);
        ctx.lineTo(c + Math.cos(a + bend) * rEnd * R, c + Math.sin(a + bend) * rEnd * R);
        ctx.stroke();

        // Pequeño nodo / vía de circuito
        if (rng() < 0.65) {
          const nx = c + Math.cos(a + bend) * rEnd * R;
          const ny = c + Math.sin(a + bend) * rEnd * R;
          ctx.fillStyle = isGold
            ? `rgba(255, 224, 152, ${Math.min(1, alpha + 0.25)})`
            : `rgba(195, 244, 255, ${Math.min(1, alpha + 0.28)})`;
          ctx.beginPath();
          ctx.arc(nx, ny, (0.9 + rng() * 1.1) * dpr, 0, TAU);
          ctx.fill();
        }
      }
    };

    if (layerIndex === 0) {
      // CAPA 0 (EXTERIOR): Anillos perimetrales dorados/azules, segmentos de telemetría y micro-circuitos
      const bands = [0.975, 0.945, 0.915, 0.878, 0.84, 0.805, 0.768];
      for (const r of bands) {
        addArc(r, 0, TAU, 0.5, "rgba(48, 130, 198, 0.16)");
        const segs = 7 + Math.floor(rng() * 10);
        for (let i = 0; i < segs; i++) {
          const a0 = rng() * TAU;
          const span = 0.08 + rng() * 0.58;
          const roll = rng();
          if (roll < 0.34) {
            addArc(r, a0, a0 + span, 0.9 + rng() * 0.8, `rgba(218, 168, 86, ${0.34 + rng() * 0.44})`);
          } else if (roll < 0.52) {
            // Segmento azul brillante tipo HUD
            addArc(r, a0, a0 + span * 0.55, 3.2, `rgba(0, 178, 255, ${0.22 + rng() * 0.18})`);
            addArc(r, a0, a0 + span * 0.55, 1.35, `rgba(145, 236, 255, ${0.7 + rng() * 0.28})`);
          } else {
            addArc(r, a0, a0 + span, 0.75 + rng() * 0.9, `rgba(54, 184, 255, ${0.3 + rng() * 0.42})`);
          }
        }
      }
      // Arcos exteriores gruesos de acento (similar a los arcos celestes de la esquina inf-der y sup-izq)
      const heroArcs = [
        [0.915, 0.06, 0.62, "cyan"],
        [0.878, 0.1, 0.54, "cyan"],
        [0.915, 3.28, 3.84, "cyan"],
        [0.84, 3.35, 3.74, "cyan"],
        [0.805, 1.05, 1.65, "gold"],
        [0.878, 4.3, 4.95, "gold"]
      ];
      for (const [r, a0, a1, tone] of heroArcs) {
        if (tone === "cyan") {
          addArc(r, a0, a1, 5.2, "rgba(0, 165, 255, 0.26)");
          addArc(r, a0, a1, 2.2, "rgba(72, 224, 255, 0.85)");
          addArc(r, a0 + 0.04, a1 - 0.04, 0.8, "rgba(235, 252, 255, 0.95)");
        } else {
          addArc(r, a0, a1, 3.4, "rgba(180, 128, 48, 0.24)");
          addArc(r, a0, a1, 1.15, "rgba(242, 196, 118, 0.78)");
        }
      }

      addTicks(0.922, 0.968, 220, 0.7, 0.68, "rgba(110, 212, 255, 0.58)", true);
      addTicks(0.812, 0.87, 180, 0.65, 0.55, "rgba(76, 196, 255, 0.45)", true);
      addCircuits(0.76, 0.95, 58, 0.42);
    } else if (layerIndex === 1) {
      // CAPA 1 (MEDIA-EXTERIOR): Anillos de circuito finos muy densos azul + oro
      const bands = [0.745, 0.71, 0.678, 0.642, 0.608, 0.576];
      for (const r of bands) {
        addArc(r, 0, TAU, 0.5, "rgba(38, 126, 200, 0.2)");
        const segs = 9 + Math.floor(rng() * 12);
        for (let i = 0; i < segs; i++) {
          const a0 = rng() * TAU;
          const span = 0.06 + rng() * 0.45;
          const roll = rng();
          if (roll < 0.36) {
            addArc(r, a0, a0 + span, 0.85 + rng() * 0.9, `rgba(222, 174, 92, ${0.36 + rng() * 0.46})`);
          } else if (roll < 0.55) {
            addArc(r, a0, a0 + span, 2.8, "rgba(0, 172, 255, 0.25)");
            addArc(r, a0, a0 + span, 1.1, "rgba(155, 238, 255, 0.85)");
          } else {
            addArc(r, a0, a0 + span, 0.7 + rng() * 0.85, `rgba(48, 186, 255, ${0.34 + rng() * 0.48})`);
          }
        }
      }

      // Pistas punteadas de precisión (datos holográficos)
      ctx.save();
      ctx.setLineDash([2.2 * dpr, 3.8 * dpr]);
      addArc(0.728, 0, TAU, 1.0, "rgba(116, 214, 255, 0.48)");
      ctx.setLineDash([1.5 * dpr, 5.2 * dpr]);
      addArc(0.66, 0, TAU, 1.1, "rgba(232, 186, 108, 0.52)");
      ctx.setLineDash([6 * dpr, 4 * dpr, 1.5 * dpr, 4 * dpr]);
      addArc(0.592, 0, TAU, 0.95, "rgba(96, 216, 255, 0.55)");
      ctx.restore();

      addTicks(0.682, 0.742, 190, 0.7, 0.62, "rgba(108, 214, 255, 0.58)", true);
      addTicks(0.578, 0.638, 160, 0.68, 0.58, "rgba(96, 210, 255, 0.52)", true);
      addCircuits(0.56, 0.755, 76, 0.38);

      // Pequeñas placas/bloques HUD distribuidos en los anillos
      for (let i = 0; i < 42; i++) {
        const r = 0.585 + rng() * 0.155;
        const a = rng() * TAU;
        const span = 0.02 + rng() * 0.065;
        const gold = rng() < 0.3;
        addArc(
          r, a, a + span,
          2.2 + rng() * 1.4,
          gold ? `rgba(236, 192, 114, ${0.42 + rng() * 0.34})` : `rgba(82, 218, 255, ${0.48 + rng() * 0.42})`
        );
      }
    } else {
      // CAPA 2 (MEDIA-INTERIOR): Anillos azules intensos con detalles dorados sutiles alrededor del núcleo
      const bands = [0.548, 0.515, 0.482, 0.448, 0.415, 0.382, 0.35, 0.318];
      for (const r of bands) {
        addArc(r, 0, TAU, 0.6, "rgba(48, 172, 255, 0.28)");
        const segs = 10 + Math.floor(rng() * 10);
        for (let i = 0; i < segs; i++) {
          const a0 = rng() * TAU;
          const span = 0.07 + rng() * 0.52;
          const roll = rng();
          if (roll < 0.2) {
            addArc(r, a0, a0 + span, 0.9, `rgba(226, 182, 102, ${0.38 + rng() * 0.4})`);
          } else if (roll < 0.58) {
            addArc(r, a0, a0 + span, 3.0, "rgba(0, 178, 255, 0.26)");
            addArc(r, a0, a0 + span, 1.25, `rgba(170, 240, 255, ${0.7 + rng() * 0.28})`);
          } else {
            addArc(r, a0, a0 + span, 0.85, `rgba(68, 206, 255, ${0.42 + rng() * 0.44})`);
          }
        }
      }

      // Corona interior súper nítida de marcas radiales tipo reactor ARC
      addTicks(0.322, 0.412, 144, 0.85, 0.84, "rgba(155, 235, 255, 0.72)", false);
      addTicks(0.45, 0.542, 128, 0.72, 0.65, "rgba(102, 212, 255, 0.56)", true);
      addCircuits(0.33, 0.55, 48, 0.22);

      // Eje sutil doble brillante cerca del núcleo
      addArc(0.382, 0, TAU, 3.6, "rgba(0, 195, 255, 0.28)");
      addArc(0.382, 0, TAU, 1.35, "rgba(218, 249, 255, 0.92)");
      addArc(0.318, 0, TAU, 4.4, "rgba(0, 205, 255, 0.34)");
      addArc(0.318, 0, TAU, 1.6, "rgba(240, 253, 255, 0.95)");
    }

    return off;
  }

  // Renderiza el mini reactor ARC en el botón central elevado de la barra inferior
  function initMiniArc() {
    const miniCanvas = document.getElementById("mini-arc-canvas");
    if (!miniCanvas) return;
    const mctx = miniCanvas.getContext("2d");
    if (!mctx) return;

    const size = 128;
    miniCanvas.width = size;
    miniCanvas.height = size;
    const c = size * 0.5;

    function drawMini(t) {
      mctx.clearRect(0, 0, size, size);

      const g = mctx.createRadialGradient(c, c, 2, c, c, c * 0.95);
      g.addColorStop(0, "rgba(255, 255, 255, 1)");
      g.addColorStop(0.22, "rgba(125, 234, 255, 0.92)");
      g.addColorStop(0.48, "rgba(0, 152, 255, 0.42)");
      g.addColorStop(0.8, "rgba(0, 62, 165, 0.16)");
      g.addColorStop(1, "rgba(0, 20, 60, 0)");
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(c, c, c * 0.95, 0, TAU);
      mctx.fill();

      const rings = [
        { r: 0.84, rot: t * 0.18, dash: [10, 4, 3, 4], col: "rgba(96, 214, 255, 0.72)", lw: 1.6 },
        { r: 0.7, rot: -t * 0.28, dash: [6, 3], col: "rgba(232, 186, 106, 0.75)", lw: 1.4 },
        { r: 0.56, rot: t * 0.4, dash: [12, 5], col: "rgba(148, 236, 255, 0.88)", lw: 1.8 },
        { r: 0.4, rot: -t * 0.5, dash: [4, 2], col: "rgba(225, 250, 255, 0.95)", lw: 1.8 }
      ];
      for (const rg of rings) {
        mctx.save();
        mctx.translate(c, c);
        mctx.rotate(rg.rot);
        mctx.setLineDash(rg.dash);
        mctx.strokeStyle = rg.col;
        mctx.lineWidth = rg.lw;
        mctx.beginPath();
        mctx.arc(0, 0, c * rg.r, 0, TAU);
        mctx.stroke();
        mctx.restore();
      }

      // Centro blanco
      mctx.fillStyle = "#ffffff";
      mctx.beginPath();
      mctx.arc(c, c, c * 0.2, 0, TAU);
      mctx.fill();
      mctx.strokeStyle = "rgba(170, 240, 255, 0.9)";
      mctx.lineWidth = 1.6;
      mctx.beginPath();
      mctx.arc(c, c, c * 0.28, 0, TAU);
      mctx.stroke();
    }

    drawMini(0);
    return drawMini;
  }

  // Visualizador de onda vertical dentro de la barra "Listening..."
  function initWave() {
    const waveCanvas = document.getElementById("wave-canvas");
    if (!waveCanvas) return null;
    const wctx = waveCanvas.getContext("2d");
    if (!wctx) return null;

    let ww = 0, wh = 0, wdpr = 1;
    function resizeWave() {
      const rect = waveCanvas.getBoundingClientRect();
      wdpr = Math.min(window.devicePixelRatio || 1, 2);
      ww = Math.max(80, rect.width || 160);
      wh = Math.max(24, rect.height || 38);
      waveCanvas.width = Math.round(ww * wdpr);
      waveCanvas.height = Math.round(wh * wdpr);
    }
    resizeWave();

    const bars = 46;
    function drawWave(t, level, isLight) {
      wctx.save();
      wctx.setTransform(wdpr, 0, 0, wdpr, 0, 0);
      wctx.clearRect(0, 0, ww, wh);

      const midY = wh * 0.5;
      // Línea base horizontal brillante
      const lineGrad = wctx.createLinearGradient(0, midY, ww, midY);
      lineGrad.addColorStop(0, "rgba(0, 195, 255, 0)");
      lineGrad.addColorStop(0.25, isLight ? "rgba(12, 128, 232, 0.45)" : "rgba(68, 214, 255, 0.5)");
      lineGrad.addColorStop(0.65, isLight ? "rgba(12, 128, 232, 0.72)" : "rgba(170, 240, 255, 0.8)");
      lineGrad.addColorStop(1, isLight ? "rgba(12, 128, 232, 0.1)" : "rgba(68, 214, 255, 0.12)");
      wctx.strokeStyle = lineGrad;
      wctx.lineWidth = 1;
      wctx.beginPath();
      wctx.moveTo(0, midY);
      wctx.lineTo(ww - 8, midY);
      wctx.stroke();

      const usableW = ww - 14;
      const step = usableW / bars;
      for (let i = 0; i < bars; i++) {
        const u = i / (bars - 1);
        // Envolvente ahusada en los bordes + doble pico orgánico
        const env = Math.sin(u * Math.PI) * (0.45 + 0.55 * Math.exp(-Math.pow((u - 0.52) / 0.24, 2)));
        const hOsc = Math.abs(Math.sin(t * 5.2 + i * 0.48)) * 0.6 +
                     Math.abs(Math.sin(t * 9.6 - i * 0.82)) * 0.4;
        const barH = Math.max(1.4, (env * hOsc * (0.34 + level * 0.92)) * (wh * 0.9));
        const x = i * step + step * 0.5;
        const alpha = 0.28 + env * 0.68 * (0.62 + level * 0.38);

        wctx.strokeStyle = isLight
          ? `rgba(10, 118, 224, ${alpha})`
          : barH > wh * 0.42
            ? `rgba(218, 250, 255, ${Math.min(1, alpha + 0.15)})`
            : `rgba(48, 204, 255, ${alpha})`;
        wctx.lineWidth = Math.max(1.1, step * 0.46);
        wctx.lineCap = "round";
        wctx.beginPath();
        wctx.moveTo(x, midY - barH * 0.5);
        wctx.lineTo(x, midY + barH * 0.5);
        wctx.stroke();
      }

      // Punto luminoso terminal derecho
      drawStar(wctx, ww - 5, midY, 4.2, 0.9, isLight ? "rgba(10, 128, 238, 0.9)" : "rgba(210, 248, 255, 0.98)");
      wctx.restore();
    }

    return { drawWave, resizeWave };
  }

  function initReactor() {
    const canvas = document.getElementById("reactor-canvas");
    const trigger = document.getElementById("reactor-trigger");
    const inicio = document.getElementById("inicio");
    const stateTitle = document.getElementById("listen-title");
    const stateSub = document.getElementById("listen-sub");
    const listenBar = document.getElementById("listen-bar");
    if (!canvas || !trigger || !inicio) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const drawMini = initMiniArc();
    const wave = initWave();

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = 0, vh = 0, cx = 0, cy = 0, baseR = 175;
    let layers = [];
    let layerCssSize = 0;
    let rafId = null;
    let lastTime = performance.now();
    let elapsed = 0;

    // Estados: listening (predeterminado como en la referencia), idle, thinking, speaking
    let mode = "listening";
    let rot0 = 0, rot1 = 0, rot2 = 0;
    let touchGlow = 0;
    let audioCtx = null;

    const MODE_META = {
      idle: { title: "Standby", sub: "tap mic to speak, sir, Jacbil.", speed: 0.45, wave: 0.25, glow: 0.72 },
      listening: { title: "Listening...", sub: "speak now, sir, Jacbil.", speed: 0.85, wave: 0.62, glow: 0.92 },
      thinking: { title: "Processing...", sub: "analyzing request, sir.", speed: 1.65, wave: 0.78, glow: 0.98 },
      speaking: { title: "Speaking...", sub: "responding to you, sir, Jacbil.", speed: 1.45, wave: 1.0, glow: 1.0 }
    };

    function syncUI() {
      const m = MODE_META[mode] || MODE_META.listening;
      inicio.dataset.reactorMode = mode;
      if (stateTitle) stateTitle.textContent = m.title;
      if (stateSub) stateSub.textContent = m.sub;
      if (listenBar) listenBar.dataset.mode = mode;
    }

    function playChime() {
      try {
        if (localStorage.getItem("jp_sonido") === "0") return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(980, now + 0.16);
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.032, now + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0006, now + 0.28);
        osc.connect(g).connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.3);
      } catch (_) {}
    }

    // 48 partículas microscópicas flotantes (polvo holográfico sutil, no explosión)
    const motes = Array.from({ length: 48 }, (_, i) => ({
      angle: Math.random() * TAU,
      r: 0.28 + Math.random() * 0.76,
      speed: (0.04 + Math.random() * 0.08) * (i % 2 === 0 ? 1 : -1),
      size: 0.7 + Math.random() * 1.1,
      phase: Math.random() * TAU,
      gold: i % 4 === 0
    }));

    function rebuildLayers() {
      const targetCss = Math.max(280, Math.round(baseR * 2.25));
      if (Math.abs(targetCss - layerCssSize) < 18 && layers.length === 3) return;
      layerCssSize = targetCss;
      const px = Math.min(960, Math.round(targetCss * dpr));
      layers = [
        buildRingLayer(px, dpr, 0),
        buildRingLayer(px, dpr, 1),
        buildRingLayer(px, dpr, 2)
      ];
    }

    function measure() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      vw = window.innerWidth;
      vh = window.innerHeight;
      canvas.width = Math.round(vw * dpr);
      canvas.height = Math.round(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;

      const rect = trigger.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        cx = rect.left + rect.width * 0.5;
        cy = rect.top + rect.height * 0.5;
        baseR = Math.min(rect.width, rect.height) * 0.5;
      } else {
        cx = vw * 0.5;
        cy = vh * 0.39;
        baseR = Math.min(vw * 0.46, vh * 0.23);
      }
      rebuildLayers();
      wave?.resizeWave();
    }

    let smoothSpeed = MODE_META.listening.speed;
    let smoothWave = MODE_META.listening.wave;
    let smoothGlow = MODE_META.listening.glow;

    function drawFrame(now) {
      if (inicio.hidden || document.hidden) {
        rafId = null;
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!reducedMotion) elapsed += dt;

      const rect = trigger.getBoundingClientRect();
      if (rect.width > 0) {
        cx = rect.left + rect.width * 0.5;
        cy = rect.top + rect.height * 0.5;
        baseR = Math.min(rect.width, rect.height) * 0.5;
      }

      const meta = MODE_META[mode] || MODE_META.listening;
      const ease = 1 - Math.exp(-dt * 4.5);
      smoothSpeed += (meta.speed - smoothSpeed) * ease;
      smoothWave += (meta.wave - smoothWave) * ease;
      smoothGlow += (meta.glow - smoothGlow) * ease;
      touchGlow = Math.max(0, touchGlow - dt * 1.9);

      if (!reducedMotion) {
        rot0 += dt * 0.032 * smoothSpeed;
        rot1 -= dt * 0.058 * smoothSpeed;
        rot2 += dt * 0.088 * smoothSpeed;
      }

      const isLight = document.body.classList.contains("claro");
      const breath = reducedMotion ? 0 : Math.sin(elapsed * (mode === "speaking" ? 6.2 : 1.85)) * (mode === "speaking" ? 0.025 : 0.01);
      const R = baseR * (1 + breath + touchGlow * 0.022);
      const drawSize = R * 2.12;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      // 1) Resplandor atmosférico azul profundo muy contenido (fondo negro nítido)
      if (!isLight) ctx.globalCompositeOperation = "lighter";
      const auraR = R * 1.18;
      const aura = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, auraR);
      if (isLight) {
        aura.addColorStop(0, `rgba(12, 148, 255, ${0.22 * smoothGlow})`);
        aura.addColorStop(0.45, `rgba(38, 174, 255, ${0.08 * smoothGlow})`);
        aura.addColorStop(1, "rgba(180, 224, 255, 0)");
      } else {
        aura.addColorStop(0, `rgba(92, 224, 255, ${0.32 * smoothGlow + touchGlow * 0.16})`);
        aura.addColorStop(0.28, `rgba(0, 146, 255, ${0.22 * smoothGlow})`);
        aura.addColorStop(0.62, `rgba(0, 58, 152, ${0.09 * smoothGlow})`);
        aura.addColorStop(1, "rgba(0, 12, 34, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, TAU);
      ctx.fill();

      // 2) Líneas de mira holográficas horizontal y vertical (como la foto)
      const crossSpan = Math.min(vw * 0.495, R * 1.09);
      const chGrad = ctx.createLinearGradient(cx - crossSpan, cy, cx + crossSpan, cy);
      chGrad.addColorStop(0, "rgba(0, 195, 255, 0)");
      chGrad.addColorStop(0.18, isLight ? "rgba(0, 118, 218, 0.3)" : "rgba(62, 206, 255, 0.36)");
      chGrad.addColorStop(0.5, isLight ? "rgba(0, 118, 218, 0.55)" : "rgba(195, 245, 255, 0.65)");
      chGrad.addColorStop(0.82, isLight ? "rgba(0, 118, 218, 0.3)" : "rgba(62, 206, 255, 0.36)");
      chGrad.addColorStop(1, "rgba(0, 195, 255, 0)");
      ctx.strokeStyle = chGrad;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(cx - crossSpan, cy);
      ctx.lineTo(cx + crossSpan, cy);
      ctx.stroke();

      const cvGrad = ctx.createLinearGradient(cx, cy - R * 1.06, cx, cy + R * 1.06);
      cvGrad.addColorStop(0, "rgba(0, 195, 255, 0)");
      cvGrad.addColorStop(0.2, isLight ? "rgba(0, 118, 218, 0.2)" : "rgba(56, 196, 255, 0.24)");
      cvGrad.addColorStop(0.5, isLight ? "rgba(0, 118, 218, 0.42)" : "rgba(165, 236, 255, 0.46)");
      cvGrad.addColorStop(0.8, isLight ? "rgba(0, 118, 218, 0.2)" : "rgba(56, 196, 255, 0.24)");
      cvGrad.addColorStop(1, "rgba(0, 195, 255, 0)");
      ctx.strokeStyle = cvGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy - R * 1.06);
      ctx.lineTo(cx, cy + R * 1.06);
      ctx.stroke();

      // 3) Composición de las 3 capas cacheadas de anillos azules y dorados rotando contrapuestas
      if (layers.length === 3) {
        const rots = [rot0, rot1, rot2];
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rots[i]);
          ctx.globalAlpha = isLight ? 0.88 : Math.min(1, 0.84 + smoothGlow * 0.14 + touchGlow * 0.12);
          ctx.drawImage(layers[i], -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
          ctx.restore();
        }
      }

      // 4) Micro-partículas sutiles holográficas sobre los anillos
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        if (!reducedMotion) m.angle += m.speed * dt * smoothSpeed;
        const tw = 0.35 + 0.65 * Math.sin(elapsed * 2.6 + m.phase);
        const mx = cx + Math.cos(m.angle) * R * m.r;
        const my = cy + Math.sin(m.angle) * R * m.r;
        ctx.fillStyle = m.gold
          ? `rgba(246, 206, 128, ${tw * 0.55})`
          : isLight
            ? `rgba(0, 128, 232, ${tw * 0.55})`
            : `rgba(182, 242, 255, ${tw * 0.65})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.size, 0, TAU);
        ctx.fill();
      }

      // 5) Anillos concéntricos luminosos del NÚCLEO BLANCO BRILLANTE
      const coreOuter = R * (0.3 + touchGlow * 0.03);
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreOuter);
      if (isLight) {
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
        coreGrad.addColorStop(0.28, "rgba(205, 244, 255, 0.96)");
        coreGrad.addColorStop(0.58, "rgba(24, 158, 255, 0.54)");
        coreGrad.addColorStop(1, "rgba(24, 158, 255, 0)");
      } else {
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
        coreGrad.addColorStop(0.24, "rgba(248, 254, 255, 0.98)");
        coreGrad.addColorStop(0.42, `rgba(140, 232, 255, ${0.82 * smoothGlow + touchGlow * 0.16})`);
        coreGrad.addColorStop(0.68, `rgba(0, 156, 255, ${0.46 * smoothGlow})`);
        coreGrad.addColorStop(1, "rgba(0, 62, 180, 0)");
      }
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreOuter, 0, TAU);
      ctx.fill();

      // Anillos nítidos cristalinos internos del núcleo (como la referencia)
      const innerRings = [
        { r: 0.285, lw: 1.5, a: 0.72 },
        { r: 0.245, lw: 1.0, a: 0.85 },
        { r: 0.205, lw: 2.2, a: 0.92 },
        { r: 0.162, lw: 1.2, a: 0.95 },
        { r: 0.118, lw: 1.6, a: 1.0 }
      ];
      for (const ir of innerRings) {
        ctx.strokeStyle = isLight
          ? `rgba(255, 255, 255, ${ir.a * 0.9})`
          : `rgba(218, 250, 255, ${ir.a * Math.min(1, smoothGlow + 0.12)})`;
        ctx.lineWidth = ir.lw;
        ctx.beginPath();
        ctx.arc(cx, cy, R * ir.r, 0, TAU);
        ctx.stroke();
      }

      // Corazón blanco incandescente
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(cx, cy, R * (0.088 + (mode === "speaking" ? Math.abs(Math.sin(elapsed * 11)) * 0.015 : 0)), 0, TAU);
      ctx.fill();

      // Destellos laterales sutiles en el eje horizontal
      drawStar(ctx, cx - R * 0.92, cy, 6.5, 0.85, "rgba(135, 232, 255, 0.72)");
      drawStar(ctx, cx + R * 0.92, cy, 6.5, 0.85, "rgba(135, 232, 255, 0.72)");
      drawStar(ctx, cx, cy - R * 0.92, 5.2, 0.72, "rgba(135, 232, 255, 0.56)");

      ctx.restore();

      // Actualizar mini reactor del dock y onda de voz
      drawMini?.(elapsed);
      wave?.drawWave(elapsed, smoothWave + touchGlow * 0.35, isLight);

      rafId = requestAnimationFrame(drawFrame);
    }

    function ensureRunning() {
      measure();
      if (!inicio.hidden && !document.hidden && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    // Tocar el reactor produce un pulso limpio de energía + brillo (sin explosión)
    trigger.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      touchGlow = 1.0;
      playChime();
      try {
        if (localStorage.getItem("jp_vibra") !== "0") navigator.vibrate?.(12);
      } catch (_) {}
    });

    trigger.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        touchGlow = 1.0;
        playChime();
      }
    });

    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(measure, 120), { passive: true });
    document.addEventListener("visibilitychange", ensureRunning);

    const obs = new MutationObserver(ensureRunning);
    obs.observe(inicio, { attributes: true, attributeFilter: ["hidden"] });

    window.jarvixReactor = {
      pulse: () => { touchGlow = 1.0; },
      setMode: (m) => {
        mode = MODE_META[m] ? m : "listening";
        syncUI();
        ensureRunning();
      },
      getMode: () => mode,
      refresh: ensureRunning
    };

    syncUI();
    ensureRunning();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initReactor);
  } else {
    initReactor();
  }
})();
