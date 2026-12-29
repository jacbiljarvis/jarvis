// REACTOR JARVIX — Explosión cristalina de 164 rayos afilados sin blur + modo descanso
(() => {
  const TAU = Math.PI * 2;
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  // Estados del reactor: idle (descanso), listening, thinking, speaking
  const MODE_CONFIG = {
    idle: {
      label: "En descanso",
      energy: 0.0,
      rayScale: 0.68,
      rotSpeed: 0.018,
      ringSpeed: 0.055,
      coreGlow: 0.56,
      auraAlpha: 0.38,
      rayAlpha: 0.52,
      sparkSpeed: 0.35
    },
    listening: {
      label: "Escuchando",
      energy: 0.62,
      rayScale: 0.92,
      rotSpeed: 0.05,
      ringSpeed: 0.24,
      coreGlow: 0.85,
      auraAlpha: 0.72,
      rayAlpha: 0.82,
      sparkSpeed: 0.95
    },
    thinking: {
      label: "Procesando",
      energy: 0.78,
      rayScale: 0.98,
      rotSpeed: 0.14,
      ringSpeed: 0.68,
      coreGlow: 0.92,
      auraAlpha: 0.78,
      rayAlpha: 0.88,
      sparkSpeed: 1.35
    },
    speaking: {
      label: "Hablando",
      energy: 1.0,
      rayScale: 1.18,
      rotSpeed: 0.075,
      ringSpeed: 0.42,
      coreGlow: 1.0,
      auraAlpha: 1.0,
      rayAlpha: 1.0,
      sparkSpeed: 1.6
    }
  };

  function initReactor() {
    const canvas = document.getElementById("reactor-canvas");
    const trigger = document.getElementById("reactor-trigger");
    const inicio = document.getElementById("inicio");
    const stateBtn = document.getElementById("reactor-state");
    const stateText = document.getElementById("reactor-state-text");
    if (!canvas || !trigger || !inicio) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 3);
    let vw = 0;
    let vh = 0;
    let cx = 0;
    let cy = 0;
    let baseR = 112;
    let rafId = null;
    let lastTime = performance.now();
    let elapsed = 0;
    let ringPhase = 0;
    let driftPhase = 0;
    let audioCtx = null;

    // Máquina de estados con interpolación suave
    let mode = "idle";
    let wakeTimer = 0; // Despertar breve tras tocar el reactor
    let current = { ...MODE_CONFIG.idle };
    let corePulse = 0;
    let corePulseVel = 0;
    let explodeWave = 0;
    let speechEnv = 0;
    let nextSpeechRipple = 0;

    const shockwaves = [];
    const burstSparks = [];

    function syncStateUI() {
      const cfg = MODE_CONFIG[mode] || MODE_CONFIG.idle;
      const resting = mode === "idle" && wakeTimer <= 0.08 && explodeWave <= 0.08;
      inicio.dataset.reactorMode = mode;
      inicio.classList.toggle("is-resting", resting);
      inicio.classList.toggle("is-speaking", mode === "speaking");
      if (stateText) stateText.textContent = cfg.label;
      if (stateBtn) {
        stateBtn.dataset.mode = mode;
        stateBtn.setAttribute(
          "aria-label",
          `Estado del reactor: ${cfg.label}. Toque para ${mode === "speaking" ? "poner en descanso" : "probar modo hablando"}.`
        );
      }
    }

    // 164 rayos radiales afilados (explosión cristalina, NO círculo uniforme)
    const RAY_COUNT = 164;
    const rays = Array.from({ length: RAY_COUNT }, (_, i) => {
      const baseAngle = (i / RAY_COUNT) * TAU;
      // Armónicos asimétricos para silueta dramática de explosión de energía
      const burstA = Math.sin(baseAngle * 5 + 0.3) * 0.22;
      const burstB = Math.cos(baseAngle * 11 - 0.8) * 0.16;
      const burstC = Math.sin(baseAngle * 19 + 1.4) * 0.1;
      const burstD = Math.cos(baseAngle * 29 - 0.4) * 0.06;
      const jagged = Math.abs(Math.sin(baseAngle * 8 + 0.5)) * 0.14;

      // Jerarquía de picos: hero (lanzas maestras), mid (picos medios), needle (agujas finas)
      const isHero = i % 10 === 0 || i % 17 === 4;
      const isMid = !isHero && (i % 4 === 0 || i % 7 === 2);
      const rand = ((Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1 + 1) % 1;
      const rand2 = ((Math.sin(i * 93.9898 + 11.733) * 24634.6345) % 1 + 1) % 1;

      const tierLen = isHero
        ? 0.62 + rand * 0.34
        : isMid
          ? 0.36 + rand * 0.24
          : 0.18 + rand * 0.2;

      return {
        angle: baseAngle + (rand2 - 0.5) * 0.0085,
        innerFactor: isHero ? 0.17 : 0.19 + rand2 * 0.035,
        lengthFactor: Math.max(0.14, tierLen + burstA * 0.55 + burstB * 0.45 + burstC + burstD + (isHero ? jagged : 0)),
        halfWidth: isHero ? 1.85 + rand * 0.7 : isMid ? 1.15 + rand * 0.38 : 0.62 + rand * 0.28,
        alphaBase: isHero ? 0.94 : isMid ? 0.72 + rand * 0.16 : 0.42 + rand * 0.28,
        phase: rand * TAU,
        speed: 1.15 + rand2 * 2.1,
        isHero,
        isMid,
        // Física de resorte individual
        disp: 0,
        vel: 0,
        flash: 0,
        delay: 0,
        pendingImpulse: 0
      };
    });

    // 72 marcas geométricas de precisión alrededor del núcleo
    const TICK_COUNT = 72;
    const ticks = Array.from({ length: TICK_COUNT }, (_, i) => ({
      angle: (i / TICK_COUNT) * TAU,
      major: i % 6 === 0,
      mid: i % 3 === 0
    }));

    // 68 micro-esquirlas cristalinas flotando (sin blur, puntos/rombos nítidos)
    const AMBIENT_SPARKS = 68;
    const ambientSparks = [];
    function spawnAmbientSpark(randomLife = false) {
      const angle = Math.random() * TAU;
      const startDist = 0.24 + Math.random() * 0.85;
      const maxLife = 3.0 + Math.random() * 4.2;
      return {
        angle,
        dist: randomLife ? startDist * (0.45 + Math.random() * 1.1) : 0.2 + Math.random() * 0.16,
        speedDist: 0.055 + Math.random() * 0.17,
        swirl: (Math.random() - 0.5) * 0.18,
        size: Math.random() < 0.2 ? 1.8 + Math.random() * 1.2 : 0.75 + Math.random() * 1.0,
        life: randomLife ? Math.random() * maxLife : 0,
        maxLife,
        twinklePhase: Math.random() * TAU,
        twinkleSpeed: 2.0 + Math.random() * 3.5,
        white: Math.random() > 0.52,
        diamond: Math.random() < 0.36
      };
    }
    for (let i = 0; i < AMBIENT_SPARKS; i++) {
      ambientSparks.push(spawnAmbientSpark(true));
    }

    // Dibuja un destello de 4 puntas afilado (cero blur)
    function drawStar(x, y, arm, thick, fill) {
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

    function playPulseSound() {
      try {
        if (localStorage.getItem("jp_sonido") === "0") return;
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume();

        const now = audioCtx.currentTime;
        const oscLow = audioCtx.createOscillator();
        const gainLow = audioCtx.createGain();
        oscLow.type = "sine";
        oscLow.frequency.setValueAtTime(126, now);
        oscLow.frequency.exponentialRampToValueAtTime(48, now + 0.38);
        gainLow.gain.setValueAtTime(0.001, now);
        gainLow.gain.linearRampToValueAtTime(0.075, now + 0.02);
        gainLow.gain.exponentialRampToValueAtTime(0.0008, now + 0.48);
        oscLow.connect(gainLow).connect(audioCtx.destination);
        oscLow.start(now);
        oscLow.stop(now + 0.52);

        const oscHigh = audioCtx.createOscillator();
        const gainHigh = audioCtx.createGain();
        oscHigh.type = "triangle";
        oscHigh.frequency.setValueAtTime(760, now);
        oscHigh.frequency.exponentialRampToValueAtTime(1680, now + 0.22);
        gainHigh.gain.setValueAtTime(0.001, now);
        gainHigh.gain.linearRampToValueAtTime(0.018, now + 0.015);
        gainHigh.gain.exponentialRampToValueAtTime(0.0005, now + 0.34);
        oscHigh.connect(gainHigh).connect(audioCtx.destination);
        oscHigh.start(now);
        oscHigh.stop(now + 0.38);
      } catch (_) {}
    }

    function emitShockwave(radius, speed, alpha, width, maxR) {
      shockwaves.push({ radius, speed, alpha, width, maxR });
    }

    function triggerExplosion(silent = false) {
      explodeWave = 1;
      wakeTimer = Math.max(wakeTimer, 1.9);
      corePulseVel += 8.6;

      if (!silent) {
        try {
          if (localStorage.getItem("jp_vibra") !== "0") {
            navigator.vibrate?.([12, 20, 8]);
          }
        } catch (_) {}
        playPulseSound();
      }

      emitShockwave(0.2, 2.75, 0.92, 1.6, 1.9);
      emitShockwave(0.18, 1.68, 0.58, 0.85, 1.52);

      const originAngle = Math.random() * TAU;
      for (let i = 0; i < rays.length; i++) {
        const ray = rays[i];
        const angDiff = Math.abs(Math.sin((ray.angle - originAngle) * 0.5));
        ray.delay = angDiff * 0.055 + Math.random() * 0.018;
        const power = (ray.isHero ? 6.8 : ray.isMid ? 5.1 : 3.9) + Math.random() * 2.8;
        ray.pendingImpulse = Math.min(10.5, ray.pendingImpulse + power);
      }

      const count = reducedMotion ? 16 : 64;
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * TAU;
        const speed = 1.25 + Math.random() * 3.1;
        burstSparks.push({
          x: Math.cos(angle) * (0.2 + Math.random() * 0.09),
          y: Math.sin(angle) * (0.2 + Math.random() * 0.09),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 0.9 + Math.random() * 1.5,
          life: 0,
          maxLife: 0.55 + Math.random() * 0.95
        });
      }

      trigger.classList.remove("is-pulsing");
      void trigger.offsetWidth;
      trigger.classList.add("is-pulsing");
      syncStateUI();
    }

    function setMode(nextMode) {
      const normalized = MODE_CONFIG[nextMode] ? nextMode : "idle";
      if (normalized === mode) {
        syncStateUI();
        return;
      }
      mode = normalized;
      if (mode === "speaking") {
        corePulseVel += 4.2;
        emitShockwave(0.21, 1.9, 0.65, 1.15, 1.55);
      } else if (mode === "idle") {
        wakeTimer = Math.min(wakeTimer, 0.25);
      }
      syncStateUI();
      ensureRunning();
    }

    function measure() {
      dpr = Math.min(window.devicePixelRatio || 1, 3);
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
        baseR = Math.min(rect.width, rect.height) * 0.52;
      } else {
        cx = vw * 0.5;
        cy = vh * 0.44;
        baseR = Math.min(vw * 0.36, vh * 0.2);
      }
    }

    function heartbeat(t, slow) {
      const period = slow ? 3.2 : 1.95;
      const cycle = (t % period) / period;
      const b1 = Math.exp(-Math.pow((cycle - 0.12) / 0.048, 2));
      const b2 = Math.exp(-Math.pow((cycle - 0.27) / 0.062, 2)) * 0.55;
      const breath = Math.sin(cycle * TAU) * 0.06;
      return (b1 + b2 + breath) * (slow ? 0.46 : 0.9);
    }

    function drawFrame(now) {
      if (inicio.hidden) {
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
        baseR = Math.min(rect.width, rect.height) * 0.52;
      }

      // Actualizar despertar temporal por toque
      if (wakeTimer > 0) {
        wakeTimer = Math.max(0, wakeTimer - dt);
        if (wakeTimer === 0 && mode === "idle") syncStateUI();
      }

      // Objetivo interpolado según modo actual (descanso vs hablando vs explosión)
      const targetCfg = MODE_CONFIG[mode];
      const wakeBoost = mode === "idle" ? Math.min(1, wakeTimer * 0.8) : 0;
      const ease = 1 - Math.exp(-dt * (mode === "idle" ? 2.4 : 6.0));

      current.energy += (Math.max(targetCfg.energy, wakeBoost * 0.7) - current.energy) * ease;
      current.rayScale += (Math.max(targetCfg.rayScale, 0.68 + wakeBoost * 0.36) - current.rayScale) * ease;
      current.rotSpeed += (targetCfg.rotSpeed + wakeBoost * 0.04 - current.rotSpeed) * ease;
      current.ringSpeed += (targetCfg.ringSpeed + wakeBoost * 0.25 - current.ringSpeed) * ease;
      current.coreGlow += (Math.max(targetCfg.coreGlow, 0.56 + wakeBoost * 0.38) - current.coreGlow) * ease;
      current.auraAlpha += (Math.max(targetCfg.auraAlpha, 0.38 + wakeBoost * 0.45) - current.auraAlpha) * ease;
      current.rayAlpha += (Math.max(targetCfg.rayAlpha, 0.52 + wakeBoost * 0.42) - current.rayAlpha) * ease;
      current.sparkSpeed += (targetCfg.sparkSpeed + wakeBoost * 0.85 - current.sparkSpeed) * ease;

      if (!reducedMotion) {
        driftPhase += dt * current.rotSpeed;
        ringPhase += dt * current.ringSpeed;
      }

      // Modulación rítmica realista cuando está hablando
      if (mode === "speaking" && !reducedMotion) {
        const s1 = Math.abs(Math.sin(elapsed * 9.2));
        const s2 = Math.abs(Math.sin(elapsed * 15.7 + 1.1));
        const s3 = Math.max(0, Math.sin(elapsed * 4.3));
        const targetEnv = 0.22 + (s1 * 0.42 + s2 * 0.24 + s3 * 0.32) * 0.78;
        speechEnv += (targetEnv - speechEnv) * Math.min(1, dt * 16);
        nextSpeechRipple -= dt;
        if (nextSpeechRipple <= 0 && speechEnv > 0.68) {
          emitShockwave(0.2, 1.85, 0.42, 0.9, 1.48);
          nextSpeechRipple = 0.46 + Math.random() * 0.34;
        }
      } else {
        speechEnv += (0 - speechEnv) * Math.min(1, dt * 6);
      }

      const isLight = document.body.classList.contains("claro");
      const beat = reducedMotion ? 0.15 : heartbeat(elapsed, mode === "idle" && wakeTimer <= 0.1);

      // Resorte del núcleo blanco
      const coreAcc = -42 * corePulse - 7.2 * corePulseVel;
      corePulseVel += coreAcc * dt;
      corePulse += corePulseVel * dt;
      if (Math.abs(corePulse) < 0.0004 && Math.abs(corePulseVel) < 0.0004) {
        corePulse = 0;
        corePulseVel = 0;
      }
      explodeWave = Math.max(0, explodeWave - dt * 1.4);

      const R = baseR * (1 + beat * 0.04 + speechEnv * 0.11 + corePulse * 0.13);

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      if (!isLight) {
        ctx.globalCompositeOperation = "lighter";
      }

      // 1. Halo atmosférico contenido (nítido y equilibrado para no lavar los rayos)
      const auraR = R * (1.72 + beat * 0.12 + speechEnv * 0.26 + corePulse * 0.28);
      const aura = ctx.createRadialGradient(cx, cy, R * 0.04, cx, cy, auraR);
      if (isLight) {
        aura.addColorStop(0, `rgba(12, 134, 240, ${0.18 * current.auraAlpha})`);
        aura.addColorStop(0.38, `rgba(38, 162, 255, ${0.08 * current.auraAlpha})`);
        aura.addColorStop(1, "rgba(180, 220, 255, 0)");
      } else {
        aura.addColorStop(0, `rgba(110, 215, 255, ${0.2 * current.auraAlpha + speechEnv * 0.1 + explodeWave * 0.12})`);
        aura.addColorStop(0.28, `rgba(22, 124, 248, ${0.13 * current.auraAlpha + explodeWave * 0.08})`);
        aura.addColorStop(0.62, `rgba(6, 48, 148, ${0.05 * current.auraAlpha})`);
        aura.addColorStop(1, "rgba(0, 12, 42, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, TAU);
      ctx.fill();

      // 2. Anillos y marcas geométricas cristalinas (cero blur)
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ringPhase);

      ctx.strokeStyle = isLight
        ? `rgba(0, 100, 190, ${0.16 + current.energy * 0.16})`
        : `rgba(148, 226, 255, ${0.14 + current.energy * 0.16 + speechEnv * 0.12})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.245, 0, TAU);
      ctx.stroke();

      // Arcos segmentados contrarrotativos
      ctx.rotate(-ringPhase * 2.2);
      ctx.strokeStyle = isLight
        ? `rgba(0, 118, 215, ${0.24 + current.energy * 0.2})`
        : `rgba(195, 242, 255, ${0.22 + current.energy * 0.28 + explodeWave * 0.3})`;
      ctx.lineWidth = 1.05;
      ctx.lineCap = "butt";
      for (let s = 0; s < 4; s++) {
        const a0 = s * (TAU / 4) + 0.16;
        ctx.beginPath();
        ctx.arc(0, 0, R * (0.268 + corePulse * 0.045 + speechEnv * 0.025), a0, a0 + 0.56);
        ctx.stroke();
      }

      // 72 marcas de ingeniería finas
      ctx.rotate(ringPhase * 0.6);
      for (let i = 0; i < ticks.length; i++) {
        const tk = ticks[i];
        const cos = Math.cos(tk.angle);
        const sin = Math.sin(tk.angle);
        const r0 = R * 0.228;
        const r1 = R * (tk.major ? 0.258 : tk.mid ? 0.248 : 0.241);
        const a = (tk.major ? 0.44 : tk.mid ? 0.26 : 0.14) * (0.55 + current.energy * 0.65);
        ctx.strokeStyle = isLight ? `rgba(0, 88, 175, ${a})` : `rgba(182, 236, 255, ${a})`;
        ctx.lineWidth = tk.major ? 0.95 : 0.55;
        ctx.beginPath();
        ctx.moveTo(cos * r0, sin * r0);
        ctx.lineTo(cos * r1, sin * r1);
        ctx.stroke();
      }
      ctx.restore();

      // 3. 164 RAYOS RADIALES AFILADOS — AGUJAS CRISTALINAS (SIN BLUR)
      for (let i = 0; i < rays.length; i++) {
        const ray = rays[i];

        if (ray.pendingImpulse > 0) {
          ray.delay -= dt;
          if (ray.delay <= 0) {
            ray.vel += ray.pendingImpulse;
            ray.flash = Math.min(1, ray.flash + 1);
            ray.pendingImpulse = 0;
          }
        }

        // Física de resorte amortiguado
        const springK = 29 + (i % 7) * 1.6;
        const damping = 5.6;
        const acc = -springK * ray.disp - damping * ray.vel;
        ray.vel += acc * dt;
        ray.disp += ray.vel * dt;
        ray.flash = Math.max(0, ray.flash - dt * 1.9);

        if (Math.abs(ray.disp) < 0.0004 && Math.abs(ray.vel) < 0.0004) {
          ray.disp = 0;
          ray.vel = 0;
        }

        const angle = ray.angle + driftPhase;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const px = -sin;
        const py = cos;

        const idleShimmer = Math.sin(elapsed * ray.speed * (mode === "idle" ? 0.55 : 1.15) + ray.phase) * (mode === "idle" ? 0.025 : 0.065);
        const thinkingWave = mode === "thinking"
          ? Math.pow(Math.max(0, Math.sin(elapsed * 4.6 - ray.angle * 2)), 4) * 0.28
          : 0;
        const speechSpike = speechEnv > 0.01
          ? speechEnv * (0.14 + 0.34 * Math.abs(Math.sin(elapsed * 12.5 + ray.angle * 7 + ray.phase))) * (ray.isHero ? 1.25 : 0.85)
          : 0;
        const listenPulse = mode === "listening"
          ? Math.max(0, Math.sin(elapsed * 4.2 + ray.angle * 4)) * 0.14
          : 0;
        const harmonicBurst = Math.pow(Math.max(0, Math.sin(elapsed * 0.78 + ray.angle * 3)), 6) * (0.04 + current.energy * 0.12);
        const stretchOut = Math.max(-0.08, ray.disp);

        const innerR = R * (ray.innerFactor + stretchOut * 0.12 + beat * 0.018 + speechEnv * 0.02);
        const rawLen = (ray.lengthFactor + idleShimmer + harmonicBurst + thinkingWave + speechSpike + listenPulse) * current.rayScale;
        const len = R * (Math.max(0.11, rawLen) + beat * (ray.isHero ? 0.08 : 0.04) + stretchOut * 0.72);
        const outerR = innerR + len;

        const x0 = cx + cos * innerR;
        const y0 = cy + sin * innerR;
        const x1 = cx + cos * outerR;
        const y1 = cy + sin * outerR;

        // Polígono cónico en lanza afilada (base fina -> punta razor 0px)
        const hw = ray.halfWidth * (1 + ray.flash * 0.42 + speechEnv * 0.18);
        const bx1 = x0 + px * hw;
        const by1 = y0 + py * hw;
        const bx2 = x0 - px * hw;
        const by2 = y0 - py * hw;

        const alpha = Math.min(
          1,
          ray.alphaBase * current.rayAlpha + beat * 0.1 + speechEnv * 0.22 + ray.flash * 0.55 + thinkingWave * 0.5
        );

        const grad = ctx.createLinearGradient(x0, y0, x1, y1);
        if (isLight) {
          grad.addColorStop(0, `rgba(0, 82, 182, ${alpha * 0.92})`);
          grad.addColorStop(0.32, `rgba(12, 132, 232, ${alpha * 0.76})`);
          grad.addColorStop(0.75, `rgba(38, 168, 255, ${alpha * 0.36})`);
          grad.addColorStop(1, "rgba(38, 168, 255, 0)");
        } else {
          grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, alpha * 0.98)})`);
          grad.addColorStop(0.18, `rgba(195, 240, 255, ${Math.min(1, alpha * 0.92)})`);
          grad.addColorStop(0.55, `rgba(48, 162, 255, ${alpha * 0.56})`);
          grad.addColorStop(0.88, `rgba(14, 98, 242, ${alpha * 0.22})`);
          grad.addColorStop(1, "rgba(8, 60, 210, 0)");
        }

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(bx1, by1);
        ctx.lineTo(x1, y1);
        ctx.lineTo(bx2, by2);
        ctx.closePath();
        ctx.fill();

        // Filo axial blanco cristalino para los rayos principales o al destellar
        if ((ray.isHero || ray.flash > 0.16 || speechSpike > 0.22) && !isLight) {
          const sx = cx + cos * (innerR + len * 0.78);
          const sy = cy + sin * (innerR + len * 0.78);
          const spineAlpha = Math.min(1, alpha * (ray.isHero ? 0.72 : 0.45) + ray.flash * 0.35);
          const spineGrad = ctx.createLinearGradient(x0, y0, sx, sy);
          spineGrad.addColorStop(0, `rgba(255, 255, 255, ${spineAlpha})`);
          spineGrad.addColorStop(0.6, `rgba(190, 238, 255, ${spineAlpha * 0.55})`);
          spineGrad.addColorStop(1, "rgba(190, 238, 255, 0)");
          ctx.strokeStyle = spineGrad;
          ctx.lineWidth = ray.isHero ? 0.8 : 0.55;
          ctx.lineCap = "butt";
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          // Destello microscópico afilado en la punta
          if (ray.isHero || ray.flash > 0.35) {
            const starSize = (ray.isHero ? 2.4 : 1.7) + ray.flash * 2.2 + speechEnv * 1.1;
            drawStar(x1, y1, starSize, 0.42, `rgba(240, 252, 255, ${Math.min(0.95, alpha * 0.75)})`);
          }
        }
      }

      // 4. Ondas expansivas ultrafinas y cristalinas
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.radius += sw.speed * dt;
        const progress = sw.radius / sw.maxR;
        const alpha = sw.alpha * Math.pow(Math.max(0, 1 - progress), 1.65);
        if (progress >= 1 || alpha < 0.01) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = isLight
          ? `rgba(12, 128, 235, ${alpha * 0.6})`
          : `rgba(210, 245, 255, ${alpha})`;
        ctx.lineWidth = Math.max(0.55, sw.width * (1 - progress * 0.5));
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * sw.radius, 0, TAU);
        ctx.stroke();
      }

      // 5. Micro-esquirlas ambientales cristalinas (sin blur)
      for (let i = 0; i < ambientSparks.length; i++) {
        const sp = ambientSparks[i];
        sp.life += dt;
        sp.dist += sp.speedDist * dt * (current.sparkSpeed + explodeWave * 1.5);
        sp.angle += sp.swirl * dt * (0.6 + current.energy * 0.8);

        if (sp.life >= sp.maxLife || sp.dist > 1.85) {
          ambientSparks[i] = spawnAmbientSpark(false);
          continue;
        }

        const norm = sp.life / sp.maxLife;
        const fadeIn = Math.min(1, norm * 6);
        const fadeOut = Math.pow(Math.max(0, 1 - norm), 1.4);
        const twinkle = 0.5 + 0.5 * Math.sin(elapsed * sp.twinkleSpeed + sp.twinklePhase);
        const alpha = fadeIn * fadeOut * twinkle * (0.42 + current.energy * 0.45 + explodeWave * 0.25);

        const sx = cx + Math.cos(sp.angle) * baseR * sp.dist;
        const sy = cy + Math.sin(sp.angle) * baseR * sp.dist;
        const color = isLight
          ? `rgba(10, 118, 224, ${alpha * 0.62})`
          : sp.white
            ? `rgba(242, 251, 255, ${alpha})`
            : `rgba(112, 218, 255, ${alpha})`;

        if (sp.diamond) {
          drawStar(sx, sy, sp.size * 1.85, sp.size * 0.28, color);
        } else {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.moveTo(sx, sy - sp.size);
          ctx.lineTo(sx + sp.size * 0.72, sy);
          ctx.lineTo(sx, sy + sp.size);
          ctx.lineTo(sx - sp.size * 0.72, sy);
          ctx.closePath();
          ctx.fill();
        }
      }

      // 6. Chispas de explosión (agujas luminosas afiladas)
      for (let i = burstSparks.length - 1; i >= 0; i--) {
        const bp = burstSparks[i];
        bp.life += dt;
        const progress = bp.life / bp.maxLife;
        if (progress >= 1) {
          burstSparks.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-dt * 2.5);
        bp.vx *= drag;
        bp.vy *= drag;
        const pxPrev = bp.x;
        const pyPrev = bp.y;
        bp.x += bp.vx * dt;
        bp.y += bp.vy * dt;

        const alpha = Math.pow(1 - progress, 1.45) * 0.98;
        const sx = cx + bp.x * baseR;
        const sy = cy + bp.y * baseR;
        const tx = cx + (pxPrev - bp.vx * 0.028) * baseR;
        const ty = cy + (pyPrev - bp.vy * 0.028) * baseR;

        ctx.strokeStyle = isLight
          ? `rgba(12, 128, 232, ${alpha * 0.7})`
          : `rgba(195, 240, 255, ${alpha * 0.92})`;
        ctx.lineWidth = Math.max(0.6, bp.size * 0.65);
        ctx.lineCap = "butt";
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        drawStar(
          sx,
          sy,
          bp.size * 1.9,
          0.35,
          isLight ? `rgba(0, 86, 195, ${alpha})` : `rgba(255, 255, 255, ${alpha})`
        );
      }

      // 7. CENTRO BRILLANTE CRISTALINO
      const coreOuterR = R * (0.29 + beat * 0.045 + speechEnv * 0.075 + corePulse * 0.11);
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, coreOuterR);
      if (isLight) {
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
        coreGrad.addColorStop(0.28, "rgba(218, 244, 255, 0.95)");
        coreGrad.addColorStop(0.56, "rgba(48, 168, 255, 0.5)");
        coreGrad.addColorStop(0.84, "rgba(12, 114, 224, 0.12)");
        coreGrad.addColorStop(1, "rgba(12, 114, 224, 0)");
      } else {
        const g = current.coreGlow;
        coreGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
        coreGrad.addColorStop(0.26, `rgba(255, 255, 255, ${0.88 + g * 0.12})`);
        coreGrad.addColorStop(0.46, `rgba(170, 234, 255, ${0.58 * g + speechEnv * 0.18})`);
        coreGrad.addColorStop(0.74, `rgba(30, 142, 255, ${0.26 * g})`);
        coreGrad.addColorStop(1, "rgba(0, 42, 140, 0)");
      }
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, coreOuterR, 0, TAU);
      ctx.fill();

      // Núcleo incandescente puro + destello estelar afilado
      const hotR = R * (0.145 + beat * 0.024 + speechEnv * 0.042 + corePulse * 0.05);
      const hotGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, hotR);
      hotGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
      hotGrad.addColorStop(0.68, "rgba(246, 253, 255, 0.98)");
      hotGrad.addColorStop(0.92, "rgba(175, 236, 255, 0.6)");
      hotGrad.addColorStop(1, "rgba(130, 218, 255, 0)");
      ctx.fillStyle = hotGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, hotR, 0, TAU);
      ctx.fill();

      // Anillo cristalino doble interior
      ctx.strokeStyle = isLight
        ? "rgba(255, 255, 255, 0.92)"
        : `rgba(255, 255, 255, ${0.52 + current.energy * 0.34 + speechEnv * 0.18})`;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.arc(cx, cy, R * (0.195 + beat * 0.015 + corePulse * 0.04), 0, TAU);
      ctx.stroke();

      // Estrella central cristalina (4 puntas nítidas + diagonal sutil)
      const flareLen = R * (0.28 + beat * 0.05 + speechEnv * 0.16 + explodeWave * 0.22);
      const flareAlpha = isLight ? 0.52 : 0.42 + current.energy * 0.45 + explodeWave * 0.2;
      drawStar(cx, cy, flareLen, 1.4 + current.energy * 0.9, `rgba(255, 255, 255, ${Math.min(0.95, flareAlpha)})`);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4 + driftPhase * 0.5);
      drawStar(0, 0, flareLen * 0.56, 0.9, `rgba(205, 244, 255, ${Math.min(0.8, flareAlpha * 0.65)})`);
      ctx.restore();

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    }

    function ensureRunning() {
      measure();
      if (!inicio.hidden && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    trigger.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      triggerExplosion();
    });

    trigger.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerExplosion();
      }
    });

    // Tocar la etiqueta de estado permite previsualizar modo hablando / volver a descanso
    if (stateBtn) {
      stateBtn.addEventListener("click", () => {
        setMode(mode === "speaking" ? "idle" : "speaking");
      });
    }

    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(measure, 120), { passive: true });

    const obs = new MutationObserver(ensureRunning);
    obs.observe(inicio, { attributes: true, attributeFilter: ["hidden"] });

    window.jarvixReactor = {
      pulse: () => triggerExplosion(false),
      setMode,
      getMode: () => mode,
      refresh: ensureRunning
    };

    syncStateUI();
    ensureRunning();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initReactor);
  } else {
    initReactor();
  }
})();
