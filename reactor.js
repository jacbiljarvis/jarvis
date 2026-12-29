// REACTOR JARVIX 3D — Esfera holográfica futurista con anillos metálicos 3D,
// núcleo de vidrio con reflejo/sombra, 164 rayos en capas de profundidad y polvo espacial.
// Optimizado para 60fps en celular (Canvas 2D proyectado en perspectiva, sin shadowBlur, cero librerías).
(() => {
  const TAU = Math.PI * 2;
  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
  const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

  const MODE_CONFIG = {
    idle: {
      label: "En descanso",
      energy: 0.0,
      rayScale: 0.66,
      rotYSpeed: 0.24,
      rotXWave: 0.14,
      ringSpeed: 0.34,
      coreGlow: 0.6,
      auraAlpha: 0.48,
      rayAlpha: 0.56,
      dustSpeed: 0.32
    },
    listening: {
      label: "Escuchando",
      energy: 0.62,
      rayScale: 0.9,
      rotYSpeed: 0.62,
      rotXWave: 0.22,
      ringSpeed: 0.95,
      coreGlow: 0.86,
      auraAlpha: 0.78,
      rayAlpha: 0.84,
      dustSpeed: 0.92
    },
    thinking: {
      label: "Procesando",
      energy: 0.8,
      rayScale: 0.98,
      rotYSpeed: 1.05,
      rotXWave: 0.28,
      ringSpeed: 1.75,
      coreGlow: 0.92,
      auraAlpha: 0.84,
      rayAlpha: 0.9,
      dustSpeed: 1.4
    },
    speaking: {
      label: "Hablando",
      energy: 1.0,
      rayScale: 1.18,
      rotYSpeed: 1.25,
      rotXWave: 0.3,
      ringSpeed: 2.05,
      coreGlow: 1.0,
      auraAlpha: 1.0,
      rayAlpha: 1.0,
      dustSpeed: 1.85
    }
  };

  // Utilidades vectoriales / matriz de rotación 3D
  function rotateVec(x, y, z, rx, ry, rz) {
    // Rotación alrededor de Z
    const cz = Math.cos(rz), sz = Math.sin(rz);
    let x1 = x * cz - y * sz;
    let y1 = x * sz + y * cz;
    let z1 = z;

    // Rotación alrededor de Y
    const cy = Math.cos(ry), sy = Math.sin(ry);
    let x2 = x1 * cy + z1 * sy;
    let y2 = y1;
    let z2 = -x1 * sy + z1 * cy;

    // Rotación alrededor de X
    const cx = Math.cos(rx), sx = Math.sin(rx);
    return {
      x: x2,
      y: y2 * cx - z2 * sx,
      z: y2 * sx + z2 * cx
    };
  }

  function makeRotationBasis(rx, ry, rz) {
    return {
      u: rotateVec(1, 0, 0, rx, ry, rz),
      v: rotateVec(0, 1, 0, rx, ry, rz),
      n: rotateVec(0, 0, 1, rx, ry, rz)
    };
  }

  function projectPoint(x, y, z, cx, cy, fov, scaleR) {
    const depth = fov / Math.max(fov * 0.28, fov + z);
    return {
      x: cx + x * scaleR * depth,
      y: cy + y * scaleR * depth,
      z,
      p: depth
    };
  }

  function initReactor() {
    const canvas = document.getElementById("reactor-canvas");
    const trigger = document.getElementById("reactor-trigger");
    const inicio = document.getElementById("inicio");
    const stateBtn = document.getElementById("reactor-state");
    const stateText = document.getElementById("reactor-state-text");
    if (!canvas || !trigger || !inicio) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let vw = 0;
    let vh = 0;
    let cx = 0;
    let cy = 0;
    let baseR = 112;
    let rafId = null;
    let lastTime = performance.now();
    let elapsed = 0;
    let audioCtx = null;

    // Estado 3D y transiciones suaves
    let mode = "idle";
    let wakeTimer = 0;
    let current = { ...MODE_CONFIG.idle };
    let yaw = 0;
    let ringClock = 0;

    // Física de "empuje" 3D al tocar o arrastrar
    let tiltX = 0, tiltY = 0;
    let tiltVelX = 0, tiltVelY = 0;
    let pushZ = 0, pushZVel = 0;
    let isDragging = false;
    let lastPtrX = 0, lastPtrY = 0;
    let dragDist = 0;

    // Estado de pulso / explosión / habla
    let corePulse = 0, corePulseVel = 0;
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

    // ==================== 164 RAYOS EN 3D (DISTRIBUCIÓN ESFÉRICA EN CAPAS) ====================
    const RAY_COUNT = 164;
    const rays = Array.from({ length: RAY_COUNT }, (_, i) => {
      // Distribución Fibonacci esférica para que haya rayos adelante, a los lados y atrás
      const ny = 1 - ((i + 0.5) / RAY_COUNT) * 2;
      const rRing = Math.sqrt(Math.max(0, 1 - ny * ny));
      const theta = GOLDEN_ANGLE * i;

      // Inclinamos ligeramente hacia un ecuador cinematográfico para que se vea explosivo desde el frente
      const rawX = Math.cos(theta) * rRing;
      const rawY = ny;
      const rawZ = Math.sin(theta) * rRing;

      const rand = ((Math.sin(i * 12.9898 + 78.233) * 43758.5453) % 1 + 1) % 1;
      const rand2 = ((Math.sin(i * 93.9898 + 11.733) * 24634.6345) % 1 + 1) % 1;

      const isHero = i % 10 === 0 || i % 17 === 4;
      const isMid = !isHero && (i % 4 === 0 || i % 7 === 2);

      // Armónicos orgánicos para silueta de explosión 3D (no esfera uniforme)
      const burstA = Math.sin(theta * 5 + ny * 3.1) * 0.16;
      const burstB = Math.cos(theta * 9 - ny * 4.2) * 0.11;
      const tierLen = isHero
        ? 0.58 + rand * 0.34
        : isMid
          ? 0.35 + rand * 0.22
          : 0.19 + rand * 0.18;

      return {
        dx: rawX,
        dy: rawY,
        dz: rawZ,
        theta,
        layer: isHero ? 2 : isMid ? 1 : 0,
        innerFactor: isHero ? 0.32 : 0.34 + rand2 * 0.05,
        lengthFactor: Math.max(0.14, tierLen + burstA + burstB),
        halfWidth: isHero ? 2.15 + rand * 0.65 : isMid ? 1.3 + rand * 0.35 : 0.72 + rand * 0.26,
        alphaBase: isHero ? 0.96 : isMid ? 0.76 + rand * 0.15 : 0.44 + rand * 0.28,
        phase: rand * TAU,
        speed: 1.2 + rand2 * 2.0,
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

    // ==================== ANILLOS METÁLICOS 3D (GIMBALS ESTILO IRON MAN FUTURISTA) ====================
    const RINGS = [
      {
        radius: 0.62,
        thickness: 5.4,
        segments: 52,
        baseRx: 0.52,
        baseRy: 0.15,
        baseRz: 0.0,
        speedX: 0.18,
        speedY: 0.68,
        speedZ: 0.36,
        style: "armored",
        accentArcs: 3,
        ticks: 24,
        hasNodes: true
      },
      {
        radius: 0.76,
        thickness: 4.0,
        segments: 54,
        baseRx: -0.68,
        baseRy: 0.42,
        baseRz: 0.24,
        speedX: -0.24,
        speedY: -0.52,
        speedZ: 0.48,
        style: "conduit",
        accentArcs: 4,
        ticks: 27,
        hasNodes: false
      },
      {
        radius: 0.9,
        thickness: 2.8,
        segments: 56,
        baseRx: 1.05,
        baseRy: -0.28,
        baseRz: -0.18,
        speedX: 0.15,
        speedY: 0.34,
        speedZ: -0.28,
        style: "precision",
        accentArcs: 6,
        ticks: 28,
        hasNodes: true
      },
      {
        radius: 1.02,
        thickness: 1.8,
        segments: 48,
        baseRx: -0.22,
        baseRy: 0.95,
        baseRz: 0.62,
        speedX: -0.19,
        speedY: 0.26,
        speedZ: 0.22,
        style: "holo",
        accentArcs: 2,
        ticks: 0,
        hasNodes: false
      }
    ];

    // Pre-cálculo de malla holográfica interna (octaedro/icosaedro simplificado)
    const phi = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
    ].map(([x, y, z]) => {
      const m = Math.hypot(x, y, z);
      return { x: x / m, y: y / m, z: z / m };
    });
    const icoEdges = [];
    for (let i = 0; i < rawVerts.length; i++) {
      for (let j = i + 1; j < rawVerts.length; j++) {
        const d = Math.hypot(
          rawVerts[i].x - rawVerts[j].x,
          rawVerts[i].y - rawVerts[j].y,
          rawVerts[i].z - rawVerts[j].z
        );
        if (d < 1.12) icoEdges.push([i, j]);
      }
    }

    // ==================== POLVO ESPACIAL 3D (PARTÍCULAS BRILLANTES) ====================
    const DUST_COUNT = 78;
    const dust = Array.from({ length: DUST_COUNT }, (_, i) => {
      const a = Math.random() * TAU;
      const elev = (Math.random() - 0.5) * Math.PI;
      const dist = 0.58 + Math.random() * 1.12;
      return {
        angle: a,
        elev,
        dist,
        speedAngle: (0.14 + Math.random() * 0.34) * (Math.random() < 0.5 ? 1 : -1),
        speedElev: (Math.random() - 0.5) * 0.14,
        size: Math.random() < 0.2 ? 1.85 + Math.random() * 1.2 : 0.72 + Math.random() * 1.0,
        twinklePhase: Math.random() * TAU,
        twinkleSpeed: 2.0 + Math.random() * 3.8,
        white: i % 3 === 0,
        star: i % 5 === 0
      };
    });

    // Destello afilado de 4 puntas (sin blur, ultra rápido)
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
        oscLow.frequency.setValueAtTime(132, now);
        oscLow.frequency.exponentialRampToValueAtTime(46, now + 0.4);
        gainLow.gain.setValueAtTime(0.001, now);
        gainLow.gain.linearRampToValueAtTime(0.08, now + 0.02);
        gainLow.gain.exponentialRampToValueAtTime(0.0008, now + 0.5);
        oscLow.connect(gainLow).connect(audioCtx.destination);
        oscLow.start(now);
        oscLow.stop(now + 0.54);

        const oscHigh = audioCtx.createOscillator();
        const gainHigh = audioCtx.createGain();
        oscHigh.type = "triangle";
        oscHigh.frequency.setValueAtTime(780, now);
        oscHigh.frequency.exponentialRampToValueAtTime(1780, now + 0.24);
        gainHigh.gain.setValueAtTime(0.001, now);
        gainHigh.gain.linearRampToValueAtTime(0.018, now + 0.015);
        gainHigh.gain.exponentialRampToValueAtTime(0.0005, now + 0.36);
        oscHigh.connect(gainHigh).connect(audioCtx.destination);
        oscHigh.start(now);
        oscHigh.stop(now + 0.4);
      } catch (_) {}
    }

    function emitShockwave(radius, speed, alpha, width, maxR, rx = 0.4, ry = 0.2) {
      shockwaves.push({ radius, speed, alpha, width, maxR, rx, ry });
    }

    // Reacción de empuje 3D + explosión de energía al tocar
    function triggerExplosion(clientX, clientY, silent = false) {
      explodeWave = 1;
      wakeTimer = Math.max(wakeTimer, 2.2);
      corePulseVel += 8.4;

      // Empujón físico 3D según dónde tocaste el reactor
      if (typeof clientX === "number" && typeof clientY === "number") {
        const nx = Math.max(-1, Math.min(1, (clientX - cx) / Math.max(40, baseR)));
        const ny = Math.max(-1, Math.min(1, (clientY - cy) / Math.max(40, baseR)));
        tiltVelY += nx * 4.8;
        tiltVelX += -ny * 4.8;
        pushZVel += 2.6;
      } else {
        tiltVelX += (Math.random() - 0.5) * 3.2;
        tiltVelY += (Math.random() - 0.5) * 3.2;
        pushZVel += 2.2;
      }

      if (!silent) {
        try {
          if (localStorage.getItem("jp_vibra") !== "0") {
            navigator.vibrate?.([14, 18, 10]);
          }
        } catch (_) {}
        playPulseSound();
      }

      // Ondas de choque inclinadas en 3D
      emitShockwave(0.36, 2.4, 0.92, 1.8, 1.85, tiltX + 0.42, tiltY - 0.25);
      emitShockwave(0.34, 1.6, 0.62, 1.0, 1.55, tiltX - 0.55, tiltY + 0.35);

      const origin = {
        x: Math.random() - 0.5,
        y: Math.random() - 0.5,
        z: Math.random() - 0.5
      };
      const om = Math.hypot(origin.x, origin.y, origin.z) || 1;
      origin.x /= om; origin.y /= om; origin.z /= om;

      for (let i = 0; i < rays.length; i++) {
        const ray = rays[i];
        const dot = ray.dx * origin.x + ray.dy * origin.y + ray.dz * origin.z;
        ray.delay = (1 - dot) * 0.04 + Math.random() * 0.016;
        const power = (ray.isHero ? 6.6 : ray.isMid ? 5.0 : 3.8) + Math.random() * 2.8;
        ray.pendingImpulse = Math.min(10.5, ray.pendingImpulse + power);
      }

      // Chispas 3D lanzadas hacia afuera
      const count = reducedMotion ? 16 : 48;
      for (let i = 0; i < count; i++) {
        const u = Math.random() * 2 - 1;
        const a = Math.random() * TAU;
        const rr = Math.sqrt(Math.max(0, 1 - u * u));
        const vx = Math.cos(a) * rr;
        const vy = u;
        const vz = Math.sin(a) * rr;
        const speed = 1.15 + Math.random() * 2.75;
        burstSparks.push({
          x: vx * 0.32,
          y: vy * 0.32,
          z: vz * 0.32,
          vx: vx * speed,
          vy: vy * speed,
          vz: vz * speed,
          size: 0.9 + Math.random() * 1.45,
          life: 0,
          maxLife: 0.58 + Math.random() * 0.92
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
        corePulseVel += 4.6;
        pushZVel -= 0.9;
        emitShockwave(0.36, 1.85, 0.72, 1.25, 1.6, 0.5, -0.3);
      } else if (mode === "idle") {
        wakeTimer = Math.min(wakeTimer, 0.25);
      }
      syncStateUI();
      ensureRunning();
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
        cy = vh * 0.44;
        baseR = Math.min(vw * 0.36, vh * 0.2);
      }
    }

    function heartbeat(t, slow) {
      const period = slow ? 3.2 : 1.9;
      const cycle = (t % period) / period;
      const b1 = Math.exp(-Math.pow((cycle - 0.12) / 0.048, 2));
      const b2 = Math.exp(-Math.pow((cycle - 0.27) / 0.062, 2)) * 0.55;
      const breath = Math.sin(cycle * TAU) * 0.06;
      return (b1 + b2 + breath) * (slow ? 0.48 : 0.92);
    }

    // Dibuja un rayo 3D proyectado con filo cristalino
    function drawRayItem(item, isLight) {
      const { x0, y0, x1, y1, hw, alpha, isHero, flash, speechSpike, zMid } = item;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const lenPx = Math.hypot(dx, dy);
      if (lenPx < 1.5) return;

      const px = -dy / lenPx;
      const py = dx / lenPx;

      const grad = ctx.createLinearGradient(x0, y0, x1, y1);
      if (isLight) {
        grad.addColorStop(0, `rgba(0, 74, 178, ${Math.min(1, alpha * 0.95)})`);
        grad.addColorStop(0.35, `rgba(12, 134, 238, ${alpha * 0.78})`);
        grad.addColorStop(0.78, `rgba(38, 174, 255, ${alpha * 0.36})`);
        grad.addColorStop(1, "rgba(38, 174, 255, 0)");
      } else {
        const whiteStop = zMid < 0 ? 0.98 : 0.72;
        grad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(1, alpha * whiteStop)})`);
        grad.addColorStop(0.2, `rgba(165, 236, 255, ${Math.min(1, alpha * 0.9)})`);
        grad.addColorStop(0.56, `rgba(28, 152, 255, ${alpha * 0.56})`);
        grad.addColorStop(0.88, `rgba(8, 86, 236, ${alpha * 0.22})`);
        grad.addColorStop(1, "rgba(0, 48, 180, 0)");
      }

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x0 + px * hw, y0 + py * hw);
      ctx.lineTo(x1, y1);
      ctx.lineTo(x0 - px * hw, y0 - py * hw);
      ctx.closePath();
      ctx.fill();

      // Filo axial blanco cristalino en rayos delanteros / principales
      if (!isLight && (isHero || flash > 0.16 || speechSpike > 0.2) && zMid < 0.45) {
        const sx = x0 + dx * 0.78;
        const sy = y0 + dy * 0.78;
        const sa = Math.min(1, alpha * (isHero ? 0.78 : 0.48) + flash * 0.32);
        const sg = ctx.createLinearGradient(x0, y0, sx, sy);
        sg.addColorStop(0, `rgba(255, 255, 255, ${sa})`);
        sg.addColorStop(0.65, `rgba(182, 238, 255, ${sa * 0.52})`);
        sg.addColorStop(1, "rgba(182, 238, 255, 0)");
        ctx.strokeStyle = sg;
        ctx.lineWidth = isHero ? 0.85 : 0.55;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(sx, sy);
        ctx.stroke();

        if (isHero || flash > 0.32) {
          const starArm = (isHero ? 2.5 : 1.7) + flash * 2.1 + speechEnv * 1.1;
          drawStar(x1, y1, starArm, 0.42, `rgba(242, 252, 255, ${Math.min(0.95, alpha * 0.82)})`);
        }
      }
    }

    // Dibuja la mitad trasera (isFront = false) o delantera (isFront = true) de un anillo metálico 3D
    function drawRingHalf(ring, rx, ry, rz, isFront, fov, scaleR, isLight, energy, beat) {
      const { u, v } = makeRotationBasis(rx, ry, rz);
      const r = ring.radius * (1 + beat * 0.018);
      const segs = ring.segments;
      const pts = new Array(segs + 1);

      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * TAU;
        const ca = Math.cos(a), sa = Math.sin(a);
        const wx = (u.x * ca + v.x * sa) * r;
        const wy = (u.y * ca + v.y * sa) * r;
        const wz = (u.z * ca + v.z * sa) * r;
        pts[i] = projectPoint(wx, wy, wz, cx, cy, fov, scaleR);
      }

      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      ctx.lineCap = "butt";

      // Agrupar segmentos del mismo lado Z para menos draw calls y máximo rendimiento en celular
      for (let i = 0; i < segs; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const zAvg = (p0.z + p1.z) * 0.5;
        const frontSeg = zAvg <= 0;
        if (frontSeg !== isFront) continue;

        const ang = (i / segs) * TAU;
        // Sombreado metálico especular basado en la orientación 3D y luz superior-izquierda
        const dirY = (p0.y - cy) / Math.max(1, scaleR);
        const dirX = (p0.x - cx) / Math.max(1, scaleR);
        const spec = Math.max(0, 1 - Math.hypot(dirX + 0.52, dirY + 0.52) * 0.92);
        const depthFade = frontSeg ? 0.92 + Math.min(0.18, -zAvg * 0.25) : Math.max(0.28, 0.72 - zAvg * 0.42);
        const lw = ring.thickness * ((p0.p + p1.p) * 0.5);

        const isGap = ring.style === "precision" && (i % 8 === 0 || i % 8 === 1);
        const isAccent = ring.accentArcs > 0 && Math.sin(ang * ring.accentArcs) > 0.58;

        // 1) Cuerpo metálico (titanio oscuro azulado con brillo cromado)
        if (!isGap && ring.style !== "holo") {
          if (isLight) {
            const lum = Math.round(62 + spec * 120);
            ctx.strokeStyle = `rgba(${lum - 24}, ${lum + 10}, ${lum + 52}, ${0.88 * depthFade})`;
          } else {
            const rC = Math.round(30 + spec * 135 + energy * 18);
            const gC = Math.round(62 + spec * 145 + energy * 32);
            const bC = Math.round(98 + spec * 148 + energy * 30);
            ctx.strokeStyle = `rgba(${Math.min(255, rC)}, ${Math.min(255, gC)}, ${Math.min(255, bC)}, ${0.9 * depthFade})`;
          }
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // 2) Filo especular plateado/celeste en el borde exterior
          if (frontSeg || spec > 0.25) {
            ctx.strokeStyle = isLight
              ? `rgba(210, 240, 255, ${0.55 * spec * depthFade})`
              : `rgba(215, 246, 255, ${(0.22 + spec * 0.68) * depthFade})`;
            ctx.lineWidth = Math.max(0.7, lw * 0.24);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }

        // 3) Conductos de energía neón celeste sobre el anillo
        if (ring.style === "holo" || isAccent) {
          ctx.save();
          if (!isLight) ctx.globalCompositeOperation = "lighter";
          const neonAlpha = (ring.style === "holo" ? 0.36 : 0.62) * depthFade * (0.62 + energy * 0.52);
          // Aura ancha neón sin shadowBlur
          ctx.strokeStyle = isLight
            ? `rgba(0, 148, 255, ${neonAlpha * 0.45})`
            : `rgba(0, 188, 255, ${neonAlpha * 0.45})`;
          ctx.lineWidth = Math.max(1.2, lw * (ring.style === "holo" ? 2.1 : 1.55));
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          // Núcleo celeste incandescente
          ctx.strokeStyle = isLight
            ? `rgba(10, 128, 232, ${neonAlpha})`
            : `rgba(210, 248, 255, ${Math.min(1, neonAlpha * 1.2)})`;
          ctx.lineWidth = Math.max(0.75, lw * 0.34);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 4) Marcas / muescas metálicas de ingeniería y nodos de energía
      if (ring.ticks > 0) {
        const step = Math.floor(segs / ring.ticks);
        for (let i = 0; i < segs; i += step) {
          const p = pts[i];
          if ((p.z <= 0) !== isFront) continue;
          const a = (i / segs) * TAU;
          const ca = Math.cos(a), sa = Math.sin(a);
          const nx = u.x * ca + v.x * sa;
          const ny = u.y * ca + v.y * sa;
          const nz = u.z * ca + v.z * sa;
          const pOut = projectPoint(nx * (r + 0.045), ny * (r + 0.045), nz * (r + 0.045), cx, cy, fov, scaleR);
          const pIn = projectPoint(nx * (r - 0.045), ny * (r - 0.045), nz * (r - 0.045), cx, cy, fov, scaleR);
          const alpha = (isFront ? 0.52 : 0.2) * (0.6 + energy * 0.45);
          ctx.strokeStyle = isLight ? `rgba(10, 96, 185, ${alpha})` : `rgba(140, 230, 255, ${alpha})`;
          ctx.lineWidth = 0.85 * p.p;
          ctx.beginPath();
          ctx.moveTo(pIn.x, pIn.y);
          ctx.lineTo(pOut.x, pOut.y);
          ctx.stroke();
        }
      }

      if (ring.hasNodes) {
        ctx.save();
        if (!isLight) ctx.globalCompositeOperation = "lighter";
        for (let n = 0; n < 3; n++) {
          const idx = Math.floor(((n / 3) * segs) % segs);
          const p = pts[idx];
          if ((p.z <= 0) !== isFront) continue;
          const s = (isFront ? 4.4 : 2.8) * p.p * (0.85 + energy * 0.4);
          drawStar(p.x, p.y, s, s * 0.22, isLight ? "rgba(0, 128, 240, 0.72)" : "rgba(220, 250, 255, 0.92)");
        }
        ctx.restore();
      }

      ctx.restore();
    }

    // Esfera de vidrio 3D brillante con reflejo especular, sombra Fresnel y núcleo holográfico
    function drawGlassCore(R, fov, rx, ry, rz, isLight, beat, energy) {
      const coreZ = 0;
      const center = projectPoint(0, 0, coreZ, cx, cy, fov, R);
      const sphereR = R * (0.335 + beat * 0.02 + speechEnv * 0.04 + corePulse * 0.055);

      // 1) Resplandor volumétrico interno
      ctx.save();
      if (!isLight) ctx.globalCompositeOperation = "lighter";
      const glowR = sphereR * (1.85 + energy * 0.35 + speechEnv * 0.25);
      const innerGlow = ctx.createRadialGradient(center.x, center.y, sphereR * 0.05, center.x, center.y, glowR);
      if (isLight) {
        innerGlow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
        innerGlow.addColorStop(0.32, `rgba(60, 190, 255, ${0.42 + energy * 0.24})`);
        innerGlow.addColorStop(0.7, "rgba(18, 130, 240, 0.12)");
        innerGlow.addColorStop(1, "rgba(18, 130, 240, 0)");
      } else {
        innerGlow.addColorStop(0, "rgba(255, 255, 255, 1)");
        innerGlow.addColorStop(0.24, `rgba(170, 240, 255, ${0.72 + energy * 0.24})`);
        innerGlow.addColorStop(0.54, `rgba(0, 168, 255, ${0.38 * current.coreGlow + speechEnv * 0.2})`);
        innerGlow.addColorStop(0.82, `rgba(0, 82, 224, ${0.14 * current.coreGlow})`);
        innerGlow.addColorStop(1, "rgba(0, 32, 128, 0)");
      }
      ctx.fillStyle = innerGlow;
      ctx.beginPath();
      ctx.arc(center.x, center.y, glowR, 0, TAU);
      ctx.fill();
      ctx.restore();

      // 2) Cuerpo esférico 3D con sombra Fresnel (profundidad real de cristal)
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      const offX = -sphereR * 0.28;
      const offY = -sphereR * 0.3;
      const glassGrad = ctx.createRadialGradient(
        center.x + offX,
        center.y + offY,
        sphereR * 0.08,
        center.x,
        center.y,
        sphereR
      );
      if (isLight) {
        glassGrad.addColorStop(0, "rgba(255, 255, 255, 0.94)");
        glassGrad.addColorStop(0.32, "rgba(195, 238, 255, 0.72)");
        glassGrad.addColorStop(0.72, "rgba(22, 128, 224, 0.54)");
        glassGrad.addColorStop(0.92, "rgba(4, 48, 120, 0.72)");
        glassGrad.addColorStop(1, "rgba(120, 214, 255, 0.85)");
      } else {
        glassGrad.addColorStop(0, `rgba(255, 255, 255, ${0.95})`);
        glassGrad.addColorStop(0.24, `rgba(182, 240, 255, ${0.78 + energy * 0.16})`);
        glassGrad.addColorStop(0.56, `rgba(14, 118, 225, ${0.52 + energy * 0.18})`);
        glassGrad.addColorStop(0.84, "rgba(4, 24, 68, 0.72)");
        glassGrad.addColorStop(0.95, `rgba(88, 216, 255, ${0.64 + energy * 0.28})`);
        glassGrad.addColorStop(1, "rgba(220, 248, 255, 0.88)");
      }
      ctx.fillStyle = glassGrad;
      ctx.beginPath();
      ctx.arc(center.x, center.y, sphereR, 0, TAU);
      ctx.fill();

      // 3) Jaula holográfica icosaédrica girando DENTRO del vidrio
      ctx.save();
      ctx.beginPath();
      ctx.arc(center.x, center.y, sphereR * 0.94, 0, TAU);
      ctx.clip();

      const icoScale = sphereR * 0.74;
      const pv = rawVerts.map((v) => {
        const rv = rotateVec(v.x, v.y, v.z, rx * 1.4, ry * 1.8, rz * 0.9);
        return projectPoint(rv.x, rv.y, rv.z, center.x, center.y, 4.2, icoScale);
      });
      ctx.lineWidth = 0.85;
      for (let i = 0; i < icoEdges.length; i++) {
        const [a, b] = icoEdges[i];
        const pa = pv[a], pb = pv[b];
        const front = (pa.z + pb.z) * 0.5 <= 0;
        const alpha = (front ? 0.56 : 0.18) * (0.62 + energy * 0.48);
        ctx.strokeStyle = isLight ? `rgba(255, 255, 255, ${alpha})` : `rgba(205, 248, 255, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }

      // Líneas sutiles de holograma dentro de la esfera
      const scanY = center.y + Math.sin(elapsed * (1.2 + energy * 2.2)) * sphereR * 0.78;
      const scanGrad = ctx.createLinearGradient(center.x - sphereR, scanY, center.x + sphereR, scanY);
      scanGrad.addColorStop(0, "rgba(120, 230, 255, 0)");
      scanGrad.addColorStop(0.5, `rgba(225, 252, 255, ${0.28 + energy * 0.34})`);
      scanGrad.addColorStop(1, "rgba(120, 230, 255, 0)");
      ctx.strokeStyle = scanGrad;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(center.x - sphereR, scanY);
      ctx.lineTo(center.x + sphereR, scanY);
      ctx.stroke();

      // Núcleo incandescente central (corazón de energía)
      const hotR = sphereR * (0.48 + beat * 0.08 + speechEnv * 0.14);
      const hot = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, hotR);
      hot.addColorStop(0, "rgba(255, 255, 255, 1)");
      hot.addColorStop(0.42, "rgba(235, 252, 255, 0.94)");
      hot.addColorStop(0.78, "rgba(72, 210, 255, 0.45)");
      hot.addColorStop(1, "rgba(0, 140, 255, 0)");
      ctx.fillStyle = hot;
      ctx.beginPath();
      ctx.arc(center.x, center.y, hotR, 0, TAU);
      ctx.fill();

      // Cáustica / luz reflejada inferior dentro del vidrio
      const bounceY = center.y + sphereR * 0.62;
      const bounce = ctx.createRadialGradient(center.x + sphereR * 0.12, bounceY, 0, center.x + sphereR * 0.12, bounceY, sphereR * 0.52);
      bounce.addColorStop(0, `rgba(110, 230, 255, ${0.42 + energy * 0.25})`);
      bounce.addColorStop(1, "rgba(110, 230, 255, 0)");
      ctx.fillStyle = bounce;
      ctx.beginPath();
      ctx.arc(center.x + sphereR * 0.12, bounceY, sphereR * 0.52, 0, TAU);
      ctx.fill();

      ctx.restore(); // fin clip esfera

      // 4) Sombra interna del borde + anillo de vidrio Fresnel
      ctx.strokeStyle = isLight ? "rgba(0, 58, 140, 0.35)" : "rgba(180, 240, 255, 0.68)";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(center.x, center.y, sphereR, 0, TAU);
      ctx.stroke();

      // 5) Reflejo curvo especular de cristal 3D (arriba-izquierda)
      ctx.save();
      ctx.translate(center.x - sphereR * 0.36, center.y - sphereR * 0.38);
      ctx.rotate(-0.68);
      const specGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, sphereR * 0.36);
      specGrad.addColorStop(0, "rgba(255, 255, 255, 0.88)");
      specGrad.addColorStop(0.5, "rgba(218, 246, 255, 0.35)");
      specGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = specGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, sphereR * 0.34, sphereR * 0.14, 0, 0, TAU);
      ctx.fill();
      ctx.restore();

      // Punto de brillo secundario en vidrio
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.beginPath();
      ctx.arc(center.x - sphereR * 0.52, center.y - sphereR * 0.1, Math.max(1.2, sphereR * 0.045), 0, TAU);
      ctx.fill();

      // Destello estelar 4 puntas del núcleo
      ctx.globalCompositeOperation = isLight ? "source-over" : "lighter";
      const flareArm = sphereR * (0.9 + beat * 0.16 + speechEnv * 0.45 + explodeWave * 0.55);
      drawStar(center.x, center.y, flareArm, 1.45 + energy * 0.9, `rgba(255, 255, 255, ${0.44 + energy * 0.42})`);

      ctx.restore();
    }

    // Dibuja onda expansiva 3D inclinada
    function drawShockwave3D(sw, fov, scaleR, isLight) {
      const { u, v } = makeRotationBasis(sw.rx, sw.ry, 0);
      const progress = sw.radius / sw.maxR;
      const alpha = sw.alpha * Math.pow(Math.max(0, 1 - progress), 1.6);
      if (alpha < 0.01) return;

      const segs = 48;
      ctx.save();
      if (!isLight) ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = isLight ? `rgba(10, 132, 238, ${alpha * 0.62})` : `rgba(165, 240, 255, ${alpha})`;
      ctx.lineWidth = Math.max(0.6, sw.width * (1 - progress * 0.45));
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * TAU;
        const ca = Math.cos(a), sa = Math.sin(a);
        const pt = projectPoint(
          (u.x * ca + v.x * sa) * sw.radius,
          (u.y * ca + v.y * sa) * sw.radius,
          (u.z * ca + v.z * sa) * sw.radius,
          cx, cy, fov, scaleR
        );
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();
    }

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

      if (wakeTimer > 0) {
        wakeTimer = Math.max(0, wakeTimer - dt);
        if (wakeTimer === 0 && mode === "idle") syncStateUI();
      }

      // Interpolación suave entre DESCANSO y HABLANDO
      const target = MODE_CONFIG[mode];
      const wakeBoost = mode === "idle" ? Math.min(1, wakeTimer * 0.72) : 0;
      const ease = 1 - Math.exp(-dt * (mode === "idle" ? 2.6 : 6.2));

      current.energy += (Math.max(target.energy, wakeBoost * 0.72) - current.energy) * ease;
      current.rayScale += (Math.max(target.rayScale, 0.66 + wakeBoost * 0.36) - current.rayScale) * ease;
      current.rotYSpeed += (target.rotYSpeed + wakeBoost * 0.55 - current.rotYSpeed) * ease;
      current.rotXWave += (target.rotXWave + wakeBoost * 0.08 - current.rotXWave) * ease;
      current.ringSpeed += (target.ringSpeed + wakeBoost * 0.9 - current.ringSpeed) * ease;
      current.coreGlow += (Math.max(target.coreGlow, 0.6 + wakeBoost * 0.34) - current.coreGlow) * ease;
      current.auraAlpha += (Math.max(target.auraAlpha, 0.48 + wakeBoost * 0.42) - current.auraAlpha) * ease;
      current.rayAlpha += (Math.max(target.rayAlpha, 0.56 + wakeBoost * 0.38) - current.rayAlpha) * ease;
      current.dustSpeed += (target.dustSpeed + wakeBoost * 0.9 - current.dustSpeed) * ease;

      if (!reducedMotion) {
        yaw += dt * current.rotYSpeed;
        ringClock += dt * current.ringSpeed;
      }

      // Resortes de empuje 3D táctil (vuelve elásticamente al centro)
      if (!isDragging) {
        tiltVelX += (-18 * tiltX - 4.6 * tiltVelX) * dt;
        tiltVelY += (-18 * tiltY - 4.6 * tiltVelY) * dt;
        tiltX += tiltVelX * dt;
        tiltY += tiltVelY * dt;
      }
      pushZVel += (-32 * pushZ - 6.2 * pushZVel) * dt;
      pushZ += pushZVel * dt;

      // Envolvente de voz realista cuando habla
      if (mode === "speaking" && !reducedMotion) {
        const s1 = Math.abs(Math.sin(elapsed * 9.5));
        const s2 = Math.abs(Math.sin(elapsed * 16.2 + 1.1));
        const s3 = Math.max(0, Math.sin(elapsed * 4.4));
        const targetEnv = 0.24 + (s1 * 0.42 + s2 * 0.24 + s3 * 0.32) * 0.76;
        speechEnv += (targetEnv - speechEnv) * Math.min(1, dt * 16);
        nextSpeechRipple -= dt;
        if (nextSpeechRipple <= 0 && speechEnv > 0.66) {
          emitShockwave(0.36, 1.95, 0.48, 1.1, 1.56, Math.sin(elapsed) * 0.55, Math.cos(elapsed * 0.7) * 0.45);
          nextSpeechRipple = 0.44 + Math.random() * 0.3;
        }
      } else {
        speechEnv += (0 - speechEnv) * Math.min(1, dt * 6);
      }

      // Resorte del núcleo
      corePulseVel += (-42 * corePulse - 7.4 * corePulseVel) * dt;
      corePulse += corePulseVel * dt;
      if (Math.abs(corePulse) < 0.0004 && Math.abs(corePulseVel) < 0.0004) {
        corePulse = 0; corePulseVel = 0;
      }
      explodeWave = Math.max(0, explodeWave - dt * 1.4);

      const isLight = document.body.classList.contains("claro");
      const beat = reducedMotion ? 0.14 : heartbeat(elapsed, mode === "idle" && wakeTimer <= 0.1);
      const R = baseR * (1 + beat * 0.036 + speechEnv * 0.08 + corePulse * 0.1 - Math.max(-0.12, pushZ * 0.08));
      const fov = 3.25;

      const globalRx = tiltX + Math.sin(elapsed * 0.45) * current.rotXWave;
      const globalRy = yaw + tiltY;
      const globalRz = Math.sin(elapsed * 0.28) * 0.08;

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, vw, vh);

      // 0. Sombra proyectada holográfica inferior (ancla la esfera 3D en el espacio)
      const shadowY = cy + R * 1.24;
      const shadowR = R * (0.68 + beat * 0.04);
      ctx.save();
      ctx.translate(cx, shadowY);
      ctx.scale(1, 0.22);
      const shGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, shadowR);
      if (isLight) {
        shGrad.addColorStop(0, `rgba(10, 108, 224, ${0.22 * current.auraAlpha})`);
        shGrad.addColorStop(1, "rgba(10, 108, 224, 0)");
      } else {
        shGrad.addColorStop(0, `rgba(0, 174, 255, ${0.28 * current.auraAlpha})`);
        shGrad.addColorStop(0.5, `rgba(0, 82, 210, ${0.12 * current.auraAlpha})`);
        shGrad.addColorStop(1, "rgba(0, 20, 80, 0)");
      }
      ctx.fillStyle = shGrad;
      ctx.beginPath();
      ctx.arc(0, 0, shadowR, 0, TAU);
      ctx.fill();
      ctx.restore();

      // 1. Halo atmosférico azul/celeste neón detrás del reactor 3D
      ctx.save();
      if (!isLight) ctx.globalCompositeOperation = "lighter";
      const auraR = R * (1.78 + speechEnv * 0.28 + explodeWave * 0.26);
      const aura = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, auraR);
      if (isLight) {
        aura.addColorStop(0, `rgba(12, 148, 255, ${0.22 * current.auraAlpha})`);
        aura.addColorStop(0.42, `rgba(48, 178, 255, ${0.1 * current.auraAlpha})`);
        aura.addColorStop(1, "rgba(180, 225, 255, 0)");
      } else {
        aura.addColorStop(0, `rgba(92, 218, 255, ${0.24 * current.auraAlpha + speechEnv * 0.1 + explodeWave * 0.14})`);
        aura.addColorStop(0.32, `rgba(0, 132, 255, ${0.16 * current.auraAlpha + explodeWave * 0.1})`);
        aura.addColorStop(0.68, `rgba(0, 52, 178, ${0.07 * current.auraAlpha})`);
        aura.addColorStop(1, "rgba(0, 12, 48, 0)");
      }
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, auraR, 0, TAU);
      ctx.fill();
      ctx.restore();

      // 2. Proyectar los 164 rayos 3D y separarlos en CAPA TRASERA y CAPA DELANTERA
      const backRays = [];
      const frontRays = [];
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

        const springK = 28 + (i % 7) * 1.5;
        ray.vel += (-springK * ray.disp - 5.4 * ray.vel) * dt;
        ray.disp += ray.vel * dt;
        ray.flash = Math.max(0, ray.flash - dt * 1.85);
        if (Math.abs(ray.disp) < 0.0004 && Math.abs(ray.vel) < 0.0004) {
          ray.disp = 0; ray.vel = 0;
        }

        const vDir = rotateVec(ray.dx, ray.dy, ray.dz, globalRx, globalRy, globalRz);
        const idleShim = Math.sin(elapsed * ray.speed * (mode === "idle" ? 0.55 : 1.15) + ray.phase) * (mode === "idle" ? 0.025 : 0.068);
        const thinkWave = mode === "thinking" ? Math.pow(Math.max(0, Math.sin(elapsed * 4.8 - ray.theta * 2)), 4) * 0.28 : 0;
        const speechSpike = speechEnv > 0.01 ? speechEnv * (0.14 + 0.34 * Math.abs(Math.sin(elapsed * 12.2 + ray.theta * 5 + ray.phase))) * (ray.isHero ? 1.25 : 0.85) : 0;
        const listenPulse = mode === "listening" ? Math.max(0, Math.sin(elapsed * 4.4 + ray.theta * 3)) * 0.14 : 0;
        const stretch = Math.max(-0.08, ray.disp);

        const r0 = ray.innerFactor + stretch * 0.08 + beat * 0.016;
        const len = Math.max(0.11, (ray.lengthFactor + idleShim + thinkWave + speechSpike + listenPulse) * current.rayScale) + beat * (ray.isHero ? 0.08 : 0.04) + stretch * 0.65;
        const r1 = r0 + len;

        const p0 = projectPoint(vDir.x * r0, vDir.y * r0, vDir.z * r0, cx, cy, fov, R);
        const p1 = projectPoint(vDir.x * r1, vDir.y * r1, vDir.z * r1, cx, cy, fov, R);
        const zMid = (vDir.z * r0 + vDir.z * r1) * 0.5;
        const depthAlpha = zMid > 0 ? Math.max(0.28, 0.72 - zMid * 0.42) : Math.min(1.12, 0.92 - zMid * 0.22);

        const item = {
          x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y,
          hw: ray.halfWidth * p0.p * (1 + ray.flash * 0.4 + speechEnv * 0.16),
          alpha: Math.min(1, (ray.alphaBase * current.rayAlpha + beat * 0.08 + speechEnv * 0.22 + ray.flash * 0.52 + thinkWave * 0.45) * depthAlpha),
          isHero: ray.isHero,
          flash: ray.flash,
          speechSpike,
          zMid
        };

        if (zMid > 0) backRays.push(item);
        else frontRays.push(item);
      }

      // Orden back-to-front para profundidad real
      backRays.sort((a, b) => b.zMid - a.zMid);
      frontRays.sort((a, b) => b.zMid - a.zMid);

      // 3. Polvo espacial 3D proyectado (separado atrás / adelante)
      const backDust = [];
      const frontDust = [];
      for (let i = 0; i < dust.length; i++) {
        const sp = dust[i];
        if (!reducedMotion) {
          sp.angle += sp.speedAngle * dt * (current.dustSpeed + explodeWave * 1.4);
          sp.elev += sp.speedElev * dt * current.dustSpeed;
          if (sp.elev > 1.35 || sp.elev < -1.35) sp.speedElev *= -1;
        }
        const ce = Math.cos(sp.elev);
        const vx = Math.cos(sp.angle) * ce * sp.dist;
        const vy = Math.sin(sp.elev) * sp.dist;
        const vz = Math.sin(sp.angle) * ce * sp.dist;
        const rv = rotateVec(vx, vy, vz, tiltX * 0.7, tiltY * 0.7, 0);
        const pt = projectPoint(rv.x, rv.y, rv.z, cx, cy, fov, R);
        const twinkle = 0.45 + 0.55 * Math.sin(elapsed * sp.twinkleSpeed + sp.twinklePhase);
        const dAlpha = twinkle * (0.4 + current.energy * 0.45 + explodeWave * 0.22) * (pt.z <= 0 ? 1 : 0.48);
        const rec = { x: pt.x, y: pt.y, z: pt.z, s: sp.size * pt.p, a: dAlpha, white: sp.white, star: sp.star };
        if (pt.z > 0) backDust.push(rec);
        else frontDust.push(rec);
      }

      function renderDust(list) {
        ctx.save();
        if (!isLight) ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < list.length; i++) {
          const d = list[i];
          const color = isLight
            ? `rgba(8, 122, 232, ${d.a * 0.65})`
            : d.white
              ? `rgba(240, 252, 255, ${d.a})`
              : `rgba(88, 214, 255, ${d.a})`;
          if (d.star) {
            drawStar(d.x, d.y, d.s * 2.1, Math.max(0.28, d.s * 0.28), color);
          } else {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(d.x, d.y, Math.max(0.65, d.s), 0, TAU);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // ============ RENDER BACK-TO-FRONT ============
      // A) Polvo espacial trasero
      renderDust(backDust);

      // B) Mitad trasera de los anillos metálicos 3D
      for (let i = RINGS.length - 1; i >= 0; i--) {
        const rg = RINGS[i];
        drawRingHalf(
          rg,
          rg.baseRx + tiltX + ringClock * rg.speedX,
          rg.baseRy + tiltY + ringClock * rg.speedY,
          rg.baseRz + ringClock * rg.speedZ,
          false,
          fov, R, isLight, current.energy, beat
        );
      }

      // C) Capa trasera de los 164 rayos 3D (detrás del cristal)
      ctx.save();
      if (!isLight) ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < backRays.length; i++) drawRayItem(backRays[i], isLight);
      ctx.restore();

      // D) Esfera central de vidrio 3D brillante (con reflejo, sombra y jaula holográfica)
      drawGlassCore(R, fov, globalRx, globalRy, globalRz, isLight, beat, current.energy);

      // E) Capa delantera de los 164 rayos 3D (por delante del cristal)
      ctx.save();
      if (!isLight) ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < frontRays.length; i++) drawRayItem(frontRays[i], isLight);
      ctx.restore();

      // F) Mitad delantera de los anillos metálicos 3D (envuelven la esfera)
      for (let i = 0; i < RINGS.length; i++) {
        const rg = RINGS[i];
        drawRingHalf(
          rg,
          rg.baseRx + tiltX + ringClock * rg.speedX,
          rg.baseRy + tiltY + ringClock * rg.speedY,
          rg.baseRz + ringClock * rg.speedZ,
          true,
          fov, R, isLight, current.energy, beat
        );
      }

      // G) Ondas expansivas 3D
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.radius += sw.speed * dt;
        if (sw.radius >= sw.maxR) {
          shockwaves.splice(i, 1);
          continue;
        }
        drawShockwave3D(sw, fov, R, isLight);
      }

      // H) Chispas 3D de la explosión
      ctx.save();
      if (!isLight) ctx.globalCompositeOperation = "lighter";
      for (let i = burstSparks.length - 1; i >= 0; i--) {
        const bp = burstSparks[i];
        bp.life += dt;
        const progress = bp.life / bp.maxLife;
        if (progress >= 1) {
          burstSparks.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-dt * 2.5);
        bp.vx *= drag; bp.vy *= drag; bp.vz *= drag;
        const px0 = bp.x, py0 = bp.y, pz0 = bp.z;
        bp.x += bp.vx * dt; bp.y += bp.vy * dt; bp.z += bp.vz * dt;
        const pHead = projectPoint(bp.x, bp.y, bp.z, cx, cy, fov, R);
        const pTail = projectPoint(px0 - bp.vx * 0.025, py0 - bp.vy * 0.025, pz0 - bp.vz * 0.025, cx, cy, fov, R);
        const alpha = Math.pow(1 - progress, 1.45) * 0.96;

        ctx.strokeStyle = isLight ? `rgba(8, 128, 236, ${alpha * 0.72})` : `rgba(175, 238, 255, ${alpha * 0.9})`;
        ctx.lineWidth = Math.max(0.6, bp.size * pHead.p * 0.65);
        ctx.beginPath();
        ctx.moveTo(pTail.x, pTail.y);
        ctx.lineTo(pHead.x, pHead.y);
        ctx.stroke();

        drawStar(
          pHead.x, pHead.y,
          bp.size * pHead.p * 1.9,
          0.35,
          isLight ? `rgba(0, 88, 198, ${alpha})` : `rgba(255, 255, 255, ${alpha})`
        );
      }
      ctx.restore();

      // I) Polvo espacial delantero
      renderDust(frontDust);

      ctx.restore();
      rafId = requestAnimationFrame(drawFrame);
    }

    function ensureRunning() {
      measure();
      if (!inicio.hidden && !document.hidden && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(drawFrame);
      }
    }

    // Interacción 3D: tocar empuja el reactor y dispara explosión; arrastrar lo gira en 3D
    trigger.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      isDragging = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      dragDist = 0;
      trigger.setPointerCapture?.(e.pointerId);
      triggerExplosion(e.clientX, e.clientY, false);
    });

    trigger.addEventListener("pointermove", (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      dragDist += Math.hypot(dx, dy);
      tiltY = Math.max(-0.95, Math.min(0.95, tiltY + dx * 0.0085));
      tiltX = Math.max(-0.75, Math.min(0.75, tiltX - dy * 0.0085));
      tiltVelY = dx * 0.08;
      tiltVelX = -dy * 0.08;
      if (dragDist > 12) wakeTimer = Math.max(wakeTimer, 1.4);
    });

    const endDrag = () => { isDragging = false; };
    trigger.addEventListener("pointerup", endDrag);
    trigger.addEventListener("pointercancel", endDrag);
    trigger.addEventListener("pointerleave", endDrag);

    trigger.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerExplosion(undefined, undefined, false);
      }
    });

    if (stateBtn) {
      stateBtn.addEventListener("click", () => {
        setMode(mode === "speaking" ? "idle" : "speaking");
      });
    }

    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("orientationchange", () => setTimeout(measure, 120), { passive: true });
    document.addEventListener("visibilitychange", ensureRunning);

    const obs = new MutationObserver(ensureRunning);
    obs.observe(inicio, { attributes: true, attributeFilter: ["hidden"] });

    window.jarvixReactor = {
      pulse: () => triggerExplosion(undefined, undefined, false),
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
