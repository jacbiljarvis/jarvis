/* HUD principal y módulos de las ventanas 1 a 3 */
      (() => {
        'use strict';

        /* =========================================================
           1. PERSISTENT STATE
        ========================================================= */
        const STORAGE_KEY = 'jarvis_hud_state_v1';
        const defaultState = {
          dinero: 0,
          dineroHoy: 0,
          dineroHoyDay: '',
          meta: 25000,
          ventas: 0,
          ventasMeta: 60,
          energia: 92,
          tokens: 84200,
          tokensMax: 100000,
          alertManual: false,
          sound: true,
          currency: 'USD',
          exchangeRate: 36.5,
          proGoalUsd: 500,
          expenseUsd: 0,
          proSales: [],
        };

        let state = { ...defaultState };
        try {
          const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
          if (saved && typeof saved === 'object') {
            state = { ...defaultState, ...saved };
          }
        } catch (_) {}

        function saveState() {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
          } catch (_) {}
        }

        /* =========================================================
           2. SYNTHESIZED WEB AUDIO (ZERO EXTERNAL FILES)
        ========================================================= */
        let audioCtx = null;
        function playTone(freq, duration = 0.08, type = 'sine', vol = 0.06) {
          if (!state.sound) return;
          try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            if (!audioCtx) audioCtx = new Ctx();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(freq * 1.35, audioCtx.currentTime + duration);
            gain.gain.setValueAtTime(vol, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + duration);
          } catch (_) {}
        }

        function playAlertBeep() {
          playTone(540, 0.09, 'sawtooth', 0.05);
          setTimeout(() => playTone(420, 0.12, 'sawtooth', 0.05), 110);
        }

        /* =========================================================
           3. DOM REFERENCES & RENDERING
        ========================================================= */
        const el = {
          alertChip: document.getElementById('alert-chip'),
          alertChipText: document.getElementById('alert-chip-text'),
          btnSound: document.getElementById('btn-sound'),
          btnCurrency: document.getElementById('btn-currency'),
          btnInstallTop: document.getElementById('btn-install-top'),
          btnInstallGiant: document.getElementById('btn-install-giant'),
          installCtaRow: document.getElementById('install-cta-row'),
          valDinero: document.getElementById('val-dinero'),
          subDinero: document.getElementById('sub-dinero'),
          microDinero: document.getElementById('micro-dinero'),
          valMeta: document.getElementById('val-meta'),
          subMeta: document.getElementById('sub-meta'),
          tagMetaPct: document.getElementById('tag-meta-pct'),
          microMeta: document.getElementById('micro-meta'),
          valVentas: document.getElementById('val-ventas'),
          subVentas: document.getElementById('sub-ventas'),
          microVentas: document.getElementById('micro-ventas'),
          valSistema: document.getElementById('val-sistema'),
          subSistema: document.getElementById('sub-sistema'),
          tagNet: document.getElementById('tag-net'),
          panelSistema: document.getElementById('panel-sistema'),
          valTokens: document.getElementById('val-tokens'),
          subTokens: document.getElementById('sub-tokens'),
          tagTokensPct: document.getElementById('tag-tokens-pct'),
          panelTokens: document.getElementById('panel-tokens'),
          valReloj: document.getElementById('val-reloj'),
          subReloj: document.getElementById('sub-reloj'),
          reactorGw: document.getElementById('reactor-gw'),
          reactorStatus: document.getElementById('reactor-status-text'),
          arcReactor: document.getElementById('arc-reactor'),
          reactorTouch: document.getElementById('reactor-touch-zone'),
          barCardEnergia: document.getElementById('bar-card-energia'),
          barValEnergia: document.getElementById('bar-val-energia'),
          barFillEnergia: document.getElementById('bar-fill-energia'),
          barValDinero: document.getElementById('bar-val-dinero'),
          barFillDinero: document.getElementById('bar-fill-dinero'),
          barValVentas: document.getElementById('bar-val-ventas'),
          barFillVentas: document.getElementById('bar-fill-ventas'),
          barCardTokens: document.getElementById('bar-card-tokens'),
          barValTokens: document.getElementById('bar-val-tokens'),
          barFillTokens: document.getElementById('bar-fill-tokens'),
          btnAlerta: document.getElementById('btn-alerta'),
          subBtnAlerta: document.getElementById('sub-btn-alerta'),
          radarCount: document.getElementById('radar-contacts-count'),
          modalBackdrop: document.getElementById('hud-modal-backdrop'),
          modalTitle: document.getElementById('hud-modal-title'),
          modalBody: document.getElementById('hud-modal-body'),
          modalClose: document.getElementById('hud-modal-close'),
        };

        const fmtUsd = (n) => '$' + Math.round(n).toLocaleString('en-US');
        const fmtMoney = (usd) => fmtUsd(usd);
        const fmtBoth = (usd) => fmtUsd(usd);
        const fmtK = (n) => (n >= 1000 ? (n / 1000).toFixed(1) + 'K' : String(Math.round(n)));
        const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

        function isLowEnergy() {
          return state.energia <= 25;
        }
        function isLowTokens() {
          return (state.tokens / state.tokensMax) * 100 <= 20;
        }
        function hasAnyAlert() {
          return state.alertManual || isLowEnergy() || isLowTokens() || !navigator.onLine;
        }

        function renderHUD() {
          const dineroPct = clamp(Math.round((state.dinero / Math.max(1, state.meta)) * 100), 0, 100);
          const ventasPct = clamp(Math.round((state.ventas / Math.max(1, state.ventasMeta)) * 100), 0, 100);
          const energiaPct = clamp(Math.round(state.energia), 0, 100);
          const tokensPct = clamp(Math.round((state.tokens / Math.max(1, state.tokensMax)) * 100), 0, 100);
          const avgTicket = state.ventas > 0 ? Math.round(state.dinero / state.ventas) : 320;
          const remaining = Math.max(0, state.meta - state.dinero);

          // Currency button
          if (el.btnCurrency) {
            el.btnCurrency.textContent = false ? `USD $` : `USD $`;
          }

          // Left panels
          // Right panels
          el.valTokens.textContent = fmtK(state.tokens);
          el.tagTokensPct.textContent = tokensPct + '%';
          el.subTokens.textContent = 'Max ' + fmtK(state.tokensMax);

          // Bottom 4 Neon Bars
          el.barValEnergia.textContent = energiaPct + '%';
          el.barFillEnergia.style.width = energiaPct + '%';

          el.barValTokens.textContent = tokensPct + '%';
          el.barFillTokens.style.width = tokensPct + '%';

          // Reactor power readout
          const gw = (1.8 + (energiaPct / 100) * 2.1).toFixed(2);
          el.reactorGw.textContent = gw + ' GW';

          // Sound button
          el.btnSound.textContent = state.sound ? 'Audio on' : 'Audio off';

          // Orange ONLY for Alerts
          const alertOn = hasAnyAlert();
          document.body.classList.toggle('alert-active', alertOn);
          el.btnAlerta.classList.toggle('active', state.alertManual);
          el.btnAlerta.setAttribute('aria-pressed', String(state.alertManual));
          el.subBtnAlerta.textContent = state.alertManual ? 'ACTIVADA' : 'NORMAL';

          const energiaAlert = state.alertManual || isLowEnergy();
          const tokensAlert = state.alertManual || isLowTokens();
          el.barCardEnergia.classList.toggle('is-alert', energiaAlert);
          el.barCardTokens.classList.toggle('is-alert', tokensAlert);
          el.panelTokens.classList.toggle('is-alert', tokensAlert);
          el.panelSistema.classList.toggle('is-alert', !navigator.onLine || state.alertManual);

          if (alertOn) {
            let reason = 'Alerta táctica';
            if (!navigator.onLine) reason = 'Sin conexión';
            else if (isLowEnergy()) reason = 'Energía crítica';
            else if (isLowTokens()) reason = 'Tokens bajos';
            el.alertChipText.textContent = reason;
            el.reactorStatus.textContent = reason;
            el.radarCount.textContent = 'AMENAZA';
          } else {
            el.reactorStatus.textContent = 'Núcleo estable';
            el.radarCount.textContent = '3 Obj';
          }
        }

        /* =========================================================
           4. LIVE CLOCK & SYSTEM TELEMETRY
        ========================================================= */
        const dias = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];
        const meses = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];

        function updateClock() {
          const now = new Date();
          const hh = String(now.getHours()).padStart(2, '0');
          const mm = String(now.getMinutes()).padStart(2, '0');
          const ss = String(now.getSeconds()).padStart(2, '0');
          el.valReloj.textContent = `${hh}:${mm}:${ss}`;
          el.subReloj.textContent = `${dias[now.getDay()]} ${now.getDate()} ${meses[now.getMonth()]} ${now.getFullYear()}`;
        }

        let batteryLevel = null;
        if (navigator.getBattery) {
          navigator.getBattery().then((bat) => {
            batteryLevel = Math.round(bat.level * 100);
            bat.addEventListener('levelchange', () => {
              batteryLevel = Math.round(bat.level * 100);
            });
          }).catch(() => {});
        }

        function updateSystemTelemetry() {
          const online = navigator.onLine;
          el.tagNet.textContent = online ? 'ONLINE' : 'OFFLINE';
          const cpu = Math.round(18 + Math.sin(Date.now() / 1700) * 6 + (hasAnyAlert() ? 24 : 0));
          const temp = Math.round(32 + Math.cos(Date.now() / 2400) * 3 + (hasAnyAlert() ? 9 : 0));
          const health = batteryLevel !== null ? batteryLevel : Math.max(72, Math.round(98 - cpu * 0.15));
          el.valSistema.textContent = health + '%';
          el.subSistema.textContent = `CPU ${cpu}% · ${temp}°C`;
          renderHUD();
        }

        updateClock();
        setInterval(() => { if (!document.hidden) updateClock(); }, 30000);
        setInterval(() => { if (!document.hidden) updateSystemTelemetry(); }, 60000);
        window.addEventListener('online', updateSystemTelemetry);
        window.addEventListener('offline', updateSystemTelemetry);

        /* =========================================================
           5. SPACE PARTICLES CANVAS & 3D REACTOR INTERACTION
        ========================================================= */
        const spaceCanvas = document.getElementById('space-canvas');
        const sctx = spaceCanvas.getContext('2d');
        let particles = [];
        let shockwaves = [];

        function resizeSpaceCanvas() {
          const dpr = 1;
          spaceCanvas.width = Math.floor(window.innerWidth * dpr);
          spaceCanvas.height = Math.floor(window.innerHeight * dpr);
          sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const count = Math.min(115, Math.max(55, Math.floor((window.innerWidth * window.innerHeight) / 9000)));
          particles = Array.from({ length: count }, () => ({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            vx: (Math.random() - 0.5) * 0.45,
            vy: (Math.random() - 0.5) * 0.45 - 0.08,
            r: Math.random() * 1.9 + 0.6,
            alpha: Math.random() * 0.65 + 0.25,
          }));
        }

        resizeSpaceCanvas();
        window.addEventListener('resize', resizeSpaceCanvas);

        function spawnShockwave() {
          if (document.body.classList.contains('lite-mode')) return;
          const rect = el.arcReactor.getBoundingClientRect();
          shockwaves.push({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            r: rect.width * 0.25,
            maxR: Math.max(window.innerWidth, window.innerHeight) * 0.65,
            alpha: 0.85,
            alert: hasAnyAlert(),
          });
        }

        function animateSpace() {
          if (document.body.classList.contains('lite-mode')) { setTimeout(() => requestAnimationFrame(animateSpace), 800); return; }
          if (document.body.classList.contains('is-scrolling') || document.hidden) { setTimeout(() => requestAnimationFrame(animateSpace), 120); return; }
          const w = window.innerWidth;
          const h = window.innerHeight;
          sctx.clearRect(0, 0, w, h);

          const alertMode = hasAnyAlert();
          for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            if (p.x < -10) p.x = w + 10;
            if (p.x > w + 10) p.x = -10;
            if (p.y < -10) p.y = h + 10;
            if (p.y > h + 10) p.y = -10;

            sctx.beginPath();
            sctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            sctx.fillStyle = alertMode && i % 5 === 0
              ? `rgba(255, 130, 40, ${p.alpha})`
              : `rgba(0, 225, 255, ${p.alpha})`;
            sctx.fill();
          }

          // Shockwaves from reactor taps
          for (let i = shockwaves.length - 1; i >= 0; i--) {
            const sw = shockwaves[i];
            sw.r += 9;
            sw.alpha *= 0.94;
            sctx.beginPath();
            sctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
            sctx.strokeStyle = sw.alert
              ? `rgba(255, 106, 0, ${sw.alpha})`
              : `rgba(0, 240, 255, ${sw.alpha})`;
            sctx.lineWidth = 2.5;
            sctx.stroke();
            if (sw.alpha < 0.03 || sw.r > sw.maxR) shockwaves.splice(i, 1);
          }

          requestAnimationFrame(animateSpace);
        }
        // sin animación de fondo: ahorra batería

        // 3D Reactor Pointer Tilt + Overdrive Tap
        let overdriveTimer = null;
        function triggerReactorPulse() {
          el.arcReactor.classList.add('overdrive');
          clearTimeout(overdriveTimer);
          overdriveTimer = setTimeout(() => el.arcReactor.classList.remove('overdrive'), 850);
          spawnShockwave();
          playTone(620, 0.14, 'triangle', 0.08);
        }

        el.reactorTouch.addEventListener('pointermove', (e) => {
          const rect = el.reactorTouch.getBoundingClientRect();
          const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
          const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
          el.arcReactor.style.setProperty('--tilt-y', `${(nx * 24).toFixed(1)}deg`);
          el.arcReactor.style.setProperty('--tilt-x', `${(12 - ny * 24).toFixed(1)}deg`);
        });

        el.reactorTouch.addEventListener('pointerleave', () => {
          el.arcReactor.style.setProperty('--tilt-y', '0deg');
          el.arcReactor.style.setProperty('--tilt-x', '12deg');
        });

        el.reactorTouch.addEventListener('click', () => {
          state.energia = clamp(state.energia + 4, 0, 100);
          saveState();
          renderHUD();
          triggerReactorPulse();
        });

        el.reactorTouch.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            el.reactorTouch.click();
          }
        });

        /* =========================================================
           6. LIVE RADAR CANVAS
        ========================================================= */
        const radarCanvas = document.getElementById('radar-canvas');
        const rctx = radarCanvas.getContext('2d');
        let radarAngle = 0;
        const blips = [
          { r: 0.48, a: 0.9, threat: false },
          { r: 0.72, a: 2.8, threat: false },
          { r: 0.35, a: 4.5, threat: true },
        ];

        function drawRadar() {
          if (document.hidden || !radarCanvas.offsetParent) { setTimeout(() => requestAnimationFrame(drawRadar), 1500); return; }
          if (document.body.classList.contains('lite-mode')) { setTimeout(() => requestAnimationFrame(drawRadar), 800); return; }
          const w = radarCanvas.width;
          const h = radarCanvas.height;
          const cx = w / 2;
          const cy = h / 2;
          const radius = Math.min(cx, cy) - 6;
          const alertMode = hasAnyAlert();

          rctx.clearRect(0, 0, w, h);

          // Rings
          rctx.strokeStyle = alertMode ? 'rgba(255, 106, 0, 0.32)' : 'rgba(0, 240, 255, 0.28)';
          rctx.lineWidth = 1.2;
          [0.33, 0.66, 1].forEach((f) => {
            rctx.beginPath();
            rctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
            rctx.stroke();
          });

          // Crosshairs
          rctx.beginPath();
          rctx.moveTo(cx - radius, cy);
          rctx.lineTo(cx + radius, cy);
          rctx.moveTo(cx, cy - radius);
          rctx.lineTo(cx, cy + radius);
          rctx.stroke();

          // Sweep Wedge
          radarAngle = (radarAngle + (alertMode ? 0.055 : 0.032)) % (Math.PI * 2);
          const sweepSpan = 0.7;
          const grad = rctx.createRadialGradient(cx, cy, 4, cx, cy, radius);
          if (alertMode) {
            grad.addColorStop(0, 'rgba(255, 106, 0, 0.45)');
            grad.addColorStop(1, 'rgba(255, 106, 0, 0.05)');
          } else {
            grad.addColorStop(0, 'rgba(0, 240, 255, 0.45)');
            grad.addColorStop(1, 'rgba(0, 240, 255, 0.05)');
          }
          rctx.beginPath();
          rctx.moveTo(cx, cy);
          rctx.arc(cx, cy, radius, radarAngle - sweepSpan, radarAngle);
          rctx.closePath();
          rctx.fillStyle = grad;
          rctx.fill();

          // Sweep Lead Line
          rctx.beginPath();
          rctx.moveTo(cx, cy);
          rctx.lineTo(cx + Math.cos(radarAngle) * radius, cy + Math.sin(radarAngle) * radius);
          rctx.strokeStyle = alertMode ? '#ff9e44' : '#98fbff';
          rctx.lineWidth = 2;
          rctx.stroke();

          // Blips
          blips.forEach((b, idx) => {
            b.a += 0.004 * (idx % 2 === 0 ? 1 : -1);
            const bx = cx + Math.cos(b.a) * (radius * b.r);
            const by = cy + Math.sin(b.a) * (radius * b.r);
            const isThreat = b.threat && alertMode;
            rctx.beginPath();
            rctx.arc(bx, by, isThreat ? 4.5 : 3.2, 0, Math.PI * 2);
            rctx.fillStyle = isThreat ? '#ff6a00' : '#00f0ff';
            rctx.shadowColor = isThreat ? '#ff6a00' : '#00f0ff';
            rctx.shadowBlur = 8;
            rctx.fill();
            rctx.shadowBlur = 0;
          });

          requestAnimationFrame(drawRadar);
        }
        // sin animación de fondo: ahorra batería

        document.getElementById('panel-radar').addEventListener('click', () => {
          radarAngle += 1.2;
          playTone(880, 0.08, 'sine', 0.05);
        });

        /* =========================================================
           7. MODALS & QUICK-EDIT CONTROLS
        ========================================================= */
        function openModal(title, htmlContent, setupFn) {
          el.modalTitle.textContent = title;
          el.modalBody.innerHTML = htmlContent;
          el.modalBackdrop.classList.add('open');
          if (setupFn) setupFn();
        }

        function closeModal() {
          el.modalBackdrop.classList.remove('open');
          const next = modalQueue.shift();
          if (next) setTimeout(next, 250);
        }

        el.modalClose.addEventListener('click', closeModal);
        el.modalBackdrop.addEventListener('click', (e) => {
          if (e.target === el.modalBackdrop) closeModal();
        });

        function openDineroModal() {
          openModal(
            'Control de dinero',
            `
              <div>Balance actual: <strong style="color:var(--cyan-bright)">${fmtMoney(state.dinero)}</strong></div>
              <div class="modal-quick-grid">
                <button class="modal-btn" type="button" data-add="100">+$100</button>
                <button class="modal-btn" type="button" data-add="500">+$500</button>
                <button class="modal-btn" type="button" data-add="1000">+$1,000</button>
              </div>
              <input id="input-dinero" class="hud-input" type="number" inputmode="numeric" value="${state.dinero}" aria-label="Nuevo total de dinero" />
              <button class="modal-btn primary" id="save-dinero" type="button">Guardar balance</button>
            `,
            () => {
              el.modalBody.querySelectorAll('[data-add]').forEach((btn) => {
                btn.addEventListener('click', () => {
                  const inc = Number(btn.getAttribute('data-add'));
                  state.dinero += inc;
                  state.dineroHoy += inc;
                  saveState();
                  notifyEarning(inc);
                  renderAllModules();
                  playTone(760, 0.09);
                  closeModal();
                });
              });
              document.getElementById('save-dinero').addEventListener('click', () => {
                const v = Number(document.getElementById('input-dinero').value);
                if (!Number.isNaN(v) && v >= 0) {
                  state.dinero = v;
                  saveState();
                  renderAllModules();
                  playTone(760, 0.09);
                  closeModal();
                }
              });
            }
          );
        }

        function openMetaModal() {
          openModal(
            'Objetivo / meta',
            `
              <div>Meta actual: <strong style="color:var(--cyan-bright)">${fmtMoney(state.meta)}</strong></div>
              <div class="modal-quick-grid">
                <button class="modal-btn" type="button" data-goal="10000">$10K</button>
                <button class="modal-btn" type="button" data-goal="25000">$25K</button>
                <button class="modal-btn" type="button" data-goal="50000">$50K</button>
              </div>
              <input id="input-meta" class="hud-input" type="number" inputmode="numeric" value="${state.meta}" aria-label="Nueva meta" />
              <button class="modal-btn primary" id="save-meta" type="button">Actualizar meta</button>
            `,
            () => {
              el.modalBody.querySelectorAll('[data-goal]').forEach((btn) => {
                btn.addEventListener('click', () => {
                  state.meta = Number(btn.getAttribute('data-goal'));
                  saveState();
                  renderAllModules();
                  playTone(700, 0.09);
                  closeModal();
                });
              });
              document.getElementById('save-meta').addEventListener('click', () => {
                const v = Number(document.getElementById('input-meta').value);
                if (!Number.isNaN(v) && v > 0) {
                  state.meta = v;
                  saveState();
                  renderAllModules();
                  playTone(700, 0.09);
                  closeModal();
                }
              });
            }
          );
        }

        function openVentasModal() {
          openModal(
            'Registro de ventas',
            `
              <div>Ventas registradas: <strong style="color:var(--cyan-bright)">${state.ventas} / ${state.ventasMeta}</strong></div>
              <div class="modal-quick-grid">
                <button class="modal-btn" type="button" id="q-v1">+1 Venta</button>
                <button class="modal-btn" type="button" id="q-v5">+5 Ventas</button>
                <button class="modal-btn" type="button" id="q-vreset">Reiniciar</button>
              </div>
              <input id="input-ventas-meta" class="hud-input" type="number" inputmode="numeric" value="${state.ventasMeta}" aria-label="Meta de ventas" />
              <button class="modal-btn primary" id="save-ventas-meta" type="button">Actualizar meta ventas</button>
            `,
            () => {
              document.getElementById('q-v1').addEventListener('click', () => {
                state.ventas += 1;
                state.dinero += 320;
                state.dineroHoy += 320;
                if (!Array.isArray(state.proSales)) state.proSales = [];
                state.proSales.push({ client: 'Venta HUD', usd: 320, ts: Date.now() });
                saveState();
                renderAllModules();
                playTone(840, 0.09);
                closeModal();
              });
              document.getElementById('q-v5').addEventListener('click', () => {
                state.ventas += 5;
                state.dinero += 1600;
                state.dineroHoy += 1600;
                if (!Array.isArray(state.proSales)) state.proSales = [];
                state.proSales.push({ client: 'Paquete HUD x5', usd: 1600, ts: Date.now() });
                saveState();
                renderAllModules();
                playTone(900, 0.1);
                closeModal();
              });
              document.getElementById('q-vreset').addEventListener('click', () => {
                state.ventas = 0;
                saveState();
                renderAllModules();
                closeModal();
              });
              document.getElementById('save-ventas-meta').addEventListener('click', () => {
                const v = Number(document.getElementById('input-ventas-meta').value);
                if (!Number.isNaN(v) && v > 0) {
                  state.ventasMeta = v;
                  saveState();
                  renderAllModules();
                  closeModal();
                }
              });
            }
          );
        }

        function openTokensModal() {
          openModal(
            'Gestión de tokens',
            `
              <div>Tokens disponibles: <strong style="color:var(--cyan-bright)">${state.tokens.toLocaleString('en-US')} / ${state.tokensMax.toLocaleString('en-US')}</strong></div>
              <div class="modal-quick-grid">
                <button class="modal-btn" type="button" id="tok-use">-10K uso</button>
                <button class="modal-btn" type="button" id="tok-add">+25K</button>
                <button class="modal-btn" type="button" id="tok-full">100% Lleno</button>
              </div>
            `,
            () => {
              document.getElementById('tok-use').addEventListener('click', () => {
                state.tokens = clamp(state.tokens - 10000, 0, state.tokensMax);
                saveState();
                renderHUD();
                if (isLowTokens()) playAlertBeep();
                closeModal();
              });
              document.getElementById('tok-add').addEventListener('click', () => {
                state.tokens = clamp(state.tokens + 25000, 0, state.tokensMax);
                saveState();
                renderHUD();
                playTone(720, 0.08);
                closeModal();
              });
              document.getElementById('tok-full').addEventListener('click', () => {
                state.tokens = state.tokensMax;
                saveState();
                renderHUD();
                playTone(860, 0.1);
                closeModal();
              });
            }
          );
        }

        function openSistemaModal() {
          openModal(
            'Diagnóstico de sistema',
            `
              <div>Estado de Red: <strong style="color:var(--cyan-bright)">${navigator.onLine ? 'CONECTADO' : 'Sin conexión'}</strong></div>
              <div>Energía del Reactor: <strong style="color:var(--cyan-bright)">${Math.round(state.energia)}%</strong></div>
              <div class="modal-quick-grid">
                <button class="modal-btn" type="button" id="sys-drain">-30% Energía</button>
                <button class="modal-btn" type="button" id="sys-charge">100% Reactor</button>
                <button class="modal-btn" type="button" id="sys-reset">Reset datos</button>
              </div>
            `,
            () => {
              document.getElementById('sys-drain').addEventListener('click', () => {
                state.energia = clamp(state.energia - 30, 5, 100);
                saveState();
                renderHUD();
                if (isLowEnergy()) playAlertBeep();
                closeModal();
              });
              document.getElementById('sys-charge').addEventListener('click', () => {
                state.energia = 100;
                saveState();
                renderHUD();
                triggerReactorPulse();
                closeModal();
              });
              document.getElementById('sys-reset').addEventListener('click', () => {
                state = { ...defaultState, proSales: [...defaultState.proSales] };
                state.dineroHoyDay = localDayKey();
                saveState();
                renderAllModules();
                closeModal();
              });
            }
          );
        }

        document.getElementById('panel-dinero')?.addEventListener('click', openDineroModal);
        document.getElementById('panel-meta')?.addEventListener('click', openMetaModal);
        document.getElementById('panel-ventas')?.addEventListener('click', openVentasModal);
        document.getElementById('panel-tokens').addEventListener('click', openTokensModal);
        document.getElementById('panel-sistema').addEventListener('click', openSistemaModal);

        /* =========================================================
           8. GIANT MOBILE ACTION BUTTONS
        ========================================================= */
        document.getElementById('btn-add-venta')?.addEventListener('click', () => {
          state.ventas += 1;
          state.dinero += 320;
          state.dineroHoy += 320;
          state.tokens = clamp(state.tokens - 450, 0, state.tokensMax);
          if (!Array.isArray(state.proSales)) state.proSales = [];
          state.proSales.push({ client: 'Venta HUD', usd: 320, ts: Date.now() });
          saveState();
          renderAllModules();
          spawnShockwave();
          playTone(840, 0.09, 'triangle', 0.07);
        });

        document.getElementById('btn-add-dinero')?.addEventListener('click', () => {
          playTone(680, 0.06);
          openDineroModal();
        });

        document.getElementById('btn-impulso').addEventListener('click', () => {
          state.energia = clamp(state.energia + 15, 0, 100);
          saveState();
          renderHUD();
          triggerReactorPulse();
        });

        el.btnAlerta.addEventListener('click', () => {
          state.alertManual = !state.alertManual;
          saveState();
          renderHUD();
          if (state.alertManual) {
            playAlertBeep();
            spawnShockwave();
          } else {
            playTone(640, 0.08);
          }
        });

        el.btnSound.addEventListener('click', () => {
          state.sound = !state.sound;
          saveState();
          renderHUD();
          if (state.sound) playTone(740, 0.08);
        });

        /* =========================================================
           9. PWA INSTALL FLOW (ANDROID / CHROMIUM / IOS SAFARI)
        ========================================================= */
        let deferredPrompt = null;
        const isStandalone =
          window.matchMedia('(display-mode: standalone)').matches ||
          window.navigator.standalone === true;
        const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

        function syncInstallButtons() {
          const standaloneNow =
            window.matchMedia('(display-mode: standalone)').matches ||
            window.navigator.standalone === true;
          el.btnInstallTop.classList.toggle('hidden-installed', standaloneNow);
          el.installCtaRow.classList.toggle('hidden-installed', standaloneNow);
        }

        window.addEventListener('beforeinstallprompt', (e) => {
          e.preventDefault();
          deferredPrompt = e;
          syncInstallButtons();
        });

        window.addEventListener('appinstalled', () => {
          deferredPrompt = null;
          el.btnInstallTop.classList.add('hidden-installed');
          el.installCtaRow.classList.add('hidden-installed');
          playTone(960, 0.14);
        });

        async function handleInstallClick() {
          playTone(720, 0.08);
          if (deferredPrompt) {
            await deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice && choice.outcome === 'accepted') {
              deferredPrompt = null;
              el.btnInstallTop.classList.add('hidden-installed');
              el.installCtaRow.classList.add('hidden-installed');
            }
            return;
          }

          if (isIOS) {
            openModal(
              'Instalar en iphone / ipad',
              `
                <p>1. Toque el botón <strong>Compartir</strong> en la barra inferior de Safari.</p>
                <p>2. Deslice hacia abajo y seleccione <strong>Agregar a pantalla de inicio</strong>.</p>
                <p>3. Toque <strong>Agregar</strong> para iniciar J.A.R.V.I.S. HUD en pantalla completa.</p>
              `
            );
            return;
          }

          openModal(
            'Instalar j.A.R.V.I.S. app',
            `
              <p>Para instalar este HUD como aplicación nativa en su celular o navegador:</p>
              <p>1. Abra esta página directamente en una pestaña de <strong>Chrome / Edge / Safari</strong>.</p>
              <p>2. Toque el menú del navegador (<strong>⋮</strong>) y seleccione <strong>Instalar aplicación</strong> o <strong>Agregar a pantalla de inicio</strong>.</p>
              <button class="modal-btn primary" id="copy-app-url" type="button">Copiar enlace de la app</button>
            `,
            () => {
              document.getElementById('copy-app-url').addEventListener('click', async () => {
                try {
                  await navigator.clipboard.writeText(window.location.href);
                  document.getElementById('copy-app-url').textContent = 'Enlace copiado';
                } catch (_) {
                  document.getElementById('copy-app-url').textContent = window.location.href;
                }
              });
            }
          );
        }

        el.btnInstallTop.addEventListener('click', handleInstallClick);
        el.btnInstallGiant.addEventListener('click', handleInstallClick);

        if (isStandalone) {
          syncInstallButtons();
        }

        /* =========================================================
           10. SISTEMA DE 3 LLAVES GEMINI + FETCH CON FALLBACK
        ========================================================= */
        // UN SOLO MODELO: Gemini 3 Flash ("gemini-3.0-flash"). NUNCA 2.0 ni 2.5.
        // Google publica este modelo en la API con el código 'gemini-3-flash-preview'.
        const GEMINI_MODEL = 'gemini-3-flash-preview';
        const GEMINI_MODEL_LABEL = 'gemini-3.0-flash';
        const GEMINI_KEYS_STORAGE = 'jarvis_gemini_keys_v1';
        const keyInputs = [
          document.getElementById('gemini-key-1'),
          document.getElementById('gemini-key-2'),
          document.getElementById('gemini-key-3'),
          document.getElementById('gemini-key-4'),
          document.getElementById('gemini-key-5'),
        ];
        const keysBar = document.getElementById('gemini-keys-bar');
        const btnSaveKeys = document.getElementById('btn-save-keys');
        const queryForm = document.getElementById('gemini-query-form');
        const promptInput = document.getElementById('gemini-prompt');
        const btnAskGemini = document.getElementById('btn-ask-gemini');

        const connStatusEl = document.getElementById('gemini-conn-status');

        function setConnStatus(text, mode) {
          connStatusEl.textContent = text;
          connStatusEl.classList.remove('is-connected', 'is-error');
          if (mode === 'connected') connStatusEl.classList.add('is-connected');
          if (mode === 'error') connStatusEl.classList.add('is-error');
        }

        function loadGeminiKeys() {
          try {
            const raw = JSON.parse(localStorage.getItem(GEMINI_KEYS_STORAGE) || 'null');
            if (Array.isArray(raw)) {
              keyInputs.forEach((inp, idx) => {
                inp.value = typeof raw[idx] === 'string' ? raw[idx] : '';
              });
              const count = raw.filter((k) => typeof k === 'string' && k.trim().length > 0).length;
              if (count > 0) {
                setConnStatus(`${count} llave(s) guardada(s) · Pulse GUARDAR para probar`, 'idle');
              }
            }
          } catch (_) {}
        }

        function getGeminiKeys() {
          return keyInputs.map((inp) => inp.value.trim());
        }

        function getSavedGeminiKeysFromStorage() {
          try {
            const raw = JSON.parse(localStorage.getItem(GEMINI_KEYS_STORAGE) || 'null');
            if (Array.isArray(raw)) {
              return [0, 1, 2, 3, 4].map((idx) => (typeof raw[idx] === 'string' ? raw[idx].trim() : ''));
            }
          } catch (_) {}
          return ['', '', '', '', ''];
        }

        async function saveGeminiKeys() {
          const keys = getGeminiKeys();
          try {
            await window.JARVIS_LLAVES.guardar(keys.filter((k) => k && k !== 'llave-en-boveda'));
          } catch (_) {}
          const activeCount = keys.filter((k) => k.length > 0).length;
          keysBar.classList.remove('is-alert');

          if (activeCount === 0) {
            setConnStatus('Modo offline (sin llave guardada)', 'idle');
            btnSaveKeys.textContent = 'Guardado (0/3)';
            playTone(720, 0.08);
            setTimeout(() => {
              btnSaveKeys.textContent = 'GUARDAR';
            }, 1200);
            return;
          }

          btnSaveKeys.disabled = true;
          btnSaveKeys.textContent = 'PROBANDO...';
          setConnStatus(`Guardadas (${activeCount}/3) · Probando conexión con Gemini...`, 'idle');

          try {
            const testResult = await queryGeminiFromBrowser('Responde únicamente: OK');
            keysBar.classList.remove('is-alert');
            setConnStatus(`Conectado · ${testResult.keyLabel} (${testResult.model})`, 'connected');
            btnSaveKeys.textContent = 'CONECTADO';
            playTone(920, 0.1);
          } catch (err) {
            const msg = err && err.message ? err.message : String(err);
            keysBar.classList.add('is-alert');
            setConnStatus(`Error Google: ${msg}`, 'error');
            btnSaveKeys.textContent = 'ERROR';
            playAlertBeep();
          } finally {
            btnSaveKeys.disabled = false;
            setTimeout(() => {
              btnSaveKeys.textContent = 'GUARDAR';
            }, 1800);
          }
        }

        btnSaveKeys.addEventListener('click', saveGeminiKeys);

        function buildOfflineJarvisResponse(promptText) {
          const q = promptText.toLowerCase();
          const dineroPct = clamp(Math.round((state.dinero / Math.max(1, state.meta)) * 100), 0, 100);
          const remaining = Math.max(0, state.meta - state.dinero);
          const hasUnsavedInput = getGeminiKeys().some((k) => k.length > 0);
          const hint = hasUnsavedInput
            ? 'Nota: Tiene texto en los campos superiores; presiona GUARDAR para activar sus llaves.'
            : 'Agregue una o más llaves arriba y presione GUARDAR para activar respuestas con Gemini.';

          let summary = `Sistemas nominales. Energía del Reactor ARC al ${Math.round(state.energia)}%, Dinero en ${fmtMoney(state.dinero)} (${dineroPct}% de la meta de ${fmtMoney(state.meta)}), Ventas: ${state.ventas}/${state.ventasMeta}, Tokens locales: ${fmtK(state.tokens)}.`;
          if (q.includes('dinero') || q.includes('meta') || q.includes('venta')) {
            summary = `Resumen financiero offline: Dinero actual ${fmtMoney(state.dinero)} (hoy +${fmtMoney(state.dineroHoy)}). Meta ${fmtMoney(state.meta)} (${dineroPct}% completado, resta ${fmtMoney(remaining)}). Ventas registradas: ${state.ventas} de ${state.ventasMeta}.`;
          } else if (q.includes('energ') || q.includes('reactor') || q.includes('sistema')) {
            summary = `Diagnóstico offline del Reactor ARC: Energía al ${Math.round(state.energia)}%, estado ${hasAnyAlert() ? 'En alerta' : 'ESTABLE'}, hora local ${el.valReloj.textContent}.`;
          } else if (q.includes('hora') || q.includes('reloj') || q.includes('fecha')) {
            summary = `Reloj táctico local: ${el.valReloj.textContent} · ${el.subReloj.textContent}.`;
          }

          return {
            text: `${summary}\n\n[Modo offline] ${hint}`,
            keyLabel: 'Modo offline',
            model: 'LOCAL',
            tokensUsed: 0,
            offline: true,
          };
        }

        async function callGeminiDirect(model, apiKey, promptText, systemText) {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
          return fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: {
                parts: [
                  {
                    text: systemText || 'Es J.A.R.V.I.S., el asistente táctico de IA del HUD de Iron Man. Responda en español de forma clara, concisa y útil.',
                  },
                ],
              },
              contents: [{ parts: [{ text: promptText }] }],
            }),
          });
        }

        async function queryGeminiFromBrowser(promptText, systemText) {
          const savedKeys = getSavedGeminiKeysFromStorage();
          const configured = savedKeys
            .map((key, idx) => ({ key, label: `Llave ${idx + 1}` }))
            .filter((item) => item.key.length > 0);

          if (configured.length === 0) {
            return buildOfflineJarvisResponse(promptText);
          }

          let lastError = 'Error desconocido al conectar con Google Gemini.';

          for (const item of configured) {
            try {
              const usedModel = GEMINI_MODEL_LABEL;
              const res = await callGeminiDirect(GEMINI_MODEL, item.key, promptText, systemText);

              if (!res.ok) {
                let detail = `HTTP ${res.status}`;
                try {
                  const errJson = await res.json();
                  if (errJson && errJson.error) {
                    const gStatus = errJson.error.status ? ` ${errJson.error.status}` : '';
                    const gMsg = errJson.error.message || '';
                    detail = `HTTP ${res.status}${gStatus}: ${gMsg}`;
                  }
                } catch (_) {}
                lastError = `${item.label} (${usedModel}) -> ${detail}`;
                continue;
              }

              const data = await res.json();
              const parts = data?.candidates?.[0]?.content?.parts || [];
              const text = parts.map((p) => p.text || '').join('\n').trim();
              const tokensUsed = Number(data?.usageMetadata?.totalTokenCount || 350);

              return {
                text: text || 'Respuesta vacía recibida del modelo.',
                keyLabel: item.label.toUpperCase(),
                model: usedModel,
                tokensUsed,
                offline: false,
              };
            } catch (err) {
              lastError = `${item.label} -> ${err && err.message ? err.message : 'Error de red'}`;
            }
          }

          throw new Error(lastError);
        }

        function escapeHtml(str) {
          return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
        }

        queryForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const promptText = promptInput.value.trim();
          if (!promptText) return;
          if (handleLocalCommand(promptText)) { promptInput.value = ''; return; }

          btnAskGemini.disabled = true;
          btnAskGemini.textContent = 'PROCESANDO';
          keysBar.classList.remove('is-alert');
          playTone(620, 0.07);

          try {
            const result = await queryGeminiFromBrowser(promptText);
            if (!result.offline && result.tokensUsed > 0) {
              state.tokens = clamp(state.tokens - result.tokensUsed, 0, state.tokensMax);
              saveState();
              renderHUD();
            }
            triggerReactorPulse();

            const metaText = result.offline
              ? 'Modo offline · sin llaves guardadas · 0 tokens'
              : `${result.keyLabel} · ${result.model} · -${result.tokensUsed} TOKENS`;

            openModal(
              result.offline ? 'J.A.R.V.I.S. offline' : 'Respuesta j.A.R.V.I.S.',
              `
                <div class="gemini-meta-line">${escapeHtml(metaText)}</div>
                <div class="gemini-response-text">${escapeHtml(result.text)}</div>
              `
            );
            promptInput.value = '';
          } catch (err) {
            keysBar.classList.add('is-alert');
            playAlertBeep();
            openModal(
              'Alerta gemini',
              `
                <div class="gemini-meta-line is-alert">Fallo en llaves gemini</div>
                <div class="gemini-response-text">${escapeHtml(err && err.message ? err.message : String(err))}</div>
              `
            );
          } finally {
            btnAskGemini.disabled = false;
            btnAskGemini.textContent = 'Enviar IA';
          }
        });

        loadGeminiKeys();

        /* =========================================================
           11. 10 MÓDULOS HOLOGRÁFICOS (100% OFFLINE + LOCALSTORAGE)
        ========================================================= */
        const MY_WA_RAW = '50586288595';
        const MY_WA_DISPLAY = '+505 86288595';
        const CONTACTS_STORAGE = 'jarvis_contacts_v1';
        const MEMORY_STORAGE = 'jarvis_memory_v1';
        const STORE_HTML_STORAGE = 'jarvis_last_store_v1';

        function copyTextSafe(text, btnEl, doneLabel = 'COPIADO') {
          const finish = () => {
            if (!btnEl) return;
            const prev = btnEl.dataset.origLabel || btnEl.textContent;
            btnEl.dataset.origLabel = prev;
            btnEl.textContent = doneLabel;
            playTone(880, 0.08);
            setTimeout(() => {
              btnEl.textContent = prev;
            }, 1300);
          };
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(finish).catch(() => {
              fallbackCopy(text);
              finish();
            });
          } else {
            fallbackCopy(text);
            finish();
          }
        }

        function fallbackCopy(text) {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try { document.execCommand('copy'); } catch (_) {}
          document.body.removeChild(ta);
        }

        function buildWaHref(phone, message) {
          const clean = String(phone || MY_WA_RAW).replace(/[^\d]/g, '') || MY_WA_RAW;
          return `https://wa.me/${clean}?text=${encodeURIComponent(message || '')}`;
        }

        /* --- MÓDULO 1: MODO DINERO PRO --- */
        let selectedProClient = 'Farmacia';
        const proRateInput = document.getElementById('pro-rate-input');
        const btnSaveRate = document.getElementById('btn-save-rate');
        const proCustomClient = document.getElementById('pro-custom-client');
        const proCustomAmount = document.getElementById('pro-custom-amount');
        const proCurrencyLabel = document.getElementById('pro-currency-label');
        const proGoalLabel = document.getElementById('pro-goal-label');
        const proGoalPct = document.getElementById('pro-goal-pct');
        const proGoalFill = document.getElementById('pro-goal-fill');
        const proWeekTotalEl = document.getElementById('pro-week-total');
        const proBestClientEl = document.getElementById('pro-best-client');
        const proPredictionEl = document.getElementById('pro-prediction');

        proRateInput.value = Number(state.exchangeRate).toFixed(2);

        document.querySelectorAll('[data-pro-client]').forEach((btn) => {
          btn.addEventListener('click', () => {
            document.querySelectorAll('[data-pro-client]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            selectedProClient = btn.getAttribute('data-pro-client') || 'Farmacia';
            proCustomClient.value = '';
            playTone(680, 0.06);
          });
        });

        document.querySelectorAll('[data-pro-usd]').forEach((btn) => {
          btn.addEventListener('click', () => {
            document.querySelectorAll('[data-pro-usd]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            const usdVal = Number(btn.getAttribute('data-pro-usd') || 120);
            proCustomAmount.value = false
              ? String(Math.round(usdVal * state.exchangeRate))
              : String(usdVal);
            playTone(720, 0.06);
          });
        });

        btnSaveRate.addEventListener('click', () => {
          const val = Number(proRateInput.value);
          if (!Number.isNaN(val) && val > 0) {
            state.exchangeRate = Number(val.toFixed(2));
            saveState();
            playTone(860, 0.08);
            renderAllModules();
          }
        });

        function computeProStats() {
          const now = Date.now();
          const weekAgo = now - 7 * 86400000;
          const sales = Array.isArray(state.proSales) ? state.proSales : [];
          const weekSales = sales.filter((s) => s.ts >= weekAgo);
          const weekUsd = weekSales.reduce((acc, s) => acc + Number(s.usd || 0), 0);

          const byClient = {};
          sales.forEach((s) => {
            const c = s.client || 'Cliente';
            byClient[c] = (byClient[c] || 0) + Number(s.usd || 0);
          });
          let bestClient = 'Farmacia';
          let bestTotal = -1;
          Object.entries(byClient).forEach(([name, total]) => {
            if (total > bestTotal) {
              bestTotal = total;
              bestClient = name;
            }
          });

          const monthlyPredictionUsd = Math.round((weekUsd / 7) * 30);
          return { weekUsd, bestClient, monthlyPredictionUsd };
        }

        function renderDineroPro() {
          const { weekUsd, bestClient, monthlyPredictionUsd } = computeProStats();
          proCurrencyLabel.textContent = false ? 'Dólares USD $' : 'Dólares USD $';
          [40, 120, 350, 500].forEach((usd, idx) => {
            const btn = document.getElementById(`pro-amt-${idx + 1}`);
            if (btn) btn.textContent = fmtMoney(usd);
          });
          const pct = clamp(Math.round((weekUsd / Math.max(1, state.proGoalUsd)) * 100), 0, 100);
          proGoalLabel.textContent = `META ${fmtMoney(state.proGoalUsd)}`;
          proGoalPct.textContent = `${pct}%`;
          proGoalFill.style.width = `${pct}%`;
          proWeekTotalEl.textContent = fmtMoney(weekUsd);
          proBestClientEl.textContent = bestClient;
          proPredictionEl.textContent = `Si sigue así cierra el mes en ${fmtMoney(monthlyPredictionUsd)} (${fmtBoth(monthlyPredictionUsd)}).`;
        }

        document.getElementById('btn-pro-register').addEventListener('click', () => {
          const clientName = proCustomClient.value.trim() || selectedProClient;
          const rawAmount = Number(proCustomAmount.value);
          if (Number.isNaN(rawAmount) || rawAmount <= 0) return;

          const usdAmount = false
            ? Number((rawAmount / state.exchangeRate).toFixed(2))
            : rawAmount;

          if (!Array.isArray(state.proSales)) state.proSales = [];
          state.proSales.push({ client: clientName, usd: usdAmount, ts: Date.now(), phrase: (document.getElementById('pro-phrase') ? document.getElementById('pro-phrase').value.trim() : '') });
          state.dinero += usdAmount;
          state.dineroHoy += usdAmount;
          state.ventas += 1;
          saveState();
          proCustomClient.value = '';
          if (document.getElementById('pro-phrase')) document.getElementById('pro-phrase').value = '';
          spawnShockwave();
          triggerReactorPulse();
          playTone(920, 0.12, 'triangle', 0.08);
          renderAllModules();
        });

        /* --- MÓDULO 2: COTIZADOR 5 SEG --- */
        let selectedQuotePlan = 'basica';
        const quoteClientInput = document.getElementById('quote-client');
        const quotePreviewEl = document.getElementById('quote-preview');
        const btnWaQuote = document.getElementById('btn-wa-quote');

        function renderQuote() {
          const rate = state.exchangeRate;
          const plans = {
            basica: { name: 'Tienda Básica', usd: 120, desc: 'Catálogo web rápido, botón de pedidos a WhatsApp y diseño móvil.' },
            completa: { name: 'Tienda Completa', usd: 350, desc: 'Tienda online completa, categorías, carrito directo a WhatsApp y optimización.' },
            mensual: { name: 'Mantenimiento Mensual', usd: 40, desc: 'Actualización de productos, soporte prioritario y respaldos mensuales.' },
          };
          const plan = plans[selectedQuotePlan] || plans.basica;
          const cVal = Math.round(plan.usd * rate);
          const client = quoteClientInput.value.trim() || 'Estimado Cliente';

          document.querySelectorAll('[data-quote-plan]').forEach((btn) => {
            const key = btn.getAttribute('data-quote-plan');
            const p = plans[key];
            btn.innerHTML = `${key.toUpperCase()}<br>${false ? '$' + p.usd : '$' + p.usd}`;
            btn.classList.toggle('active', key === selectedQuotePlan);
          });

          const text =
            `Cotización oficial · j.A.R.V.I.S. digital\n` +
            `Cliente: ${client}\n` +
            `Plan: ${plan.name}\n` +
            `Inversión: $${plan.usd} USD\n` +
            `Incluye: ${plan.desc}\n` +
            `Contacto directo: ${MY_WA_DISPLAY}`;

          quotePreviewEl.textContent = text;
          btnWaQuote.href = buildWaHref(MY_WA_RAW, text);
        }

        document.querySelectorAll('[data-quote-plan]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedQuotePlan = btn.getAttribute('data-quote-plan') || 'basica';
            playTone(720, 0.06);
            renderQuote();
          });
        });
        quoteClientInput.addEventListener('input', renderQuote);
        document.getElementById('btn-copy-quote').addEventListener('click', (e) => {
          copyTextSafe(quotePreviewEl.textContent, e.currentTarget);
        });

        /* --- MÓDULO 3: CREADOR DE TIENDAS HTML --- */
        const storeNameInput = document.getElementById('store-name');
        const storeWaInput = document.getElementById('store-wa');
        const storePreviewCode = document.getElementById('store-preview-code');
        let generatedStoreHtml = localStorage.getItem(STORE_HTML_STORAGE) || '';

        function buildStoreHtml(bizName, waNumber) {
          const cleanName = bizName || 'Mi Tienda Online';
          const cleanWa = String(waNumber || MY_WA_RAW).replace(/[^\d]/g, '') || MY_WA_RAW;
          const items = [
            { name: 'Producto Estrella', usd: 15 },
            { name: 'Combo Especial', usd: 28 },
            { name: 'Oferta del Día', usd: 10 },
          ];
          const cardsHtml = items
            .map(
              (it) => `
      <div style="background:#071828;border:1px solid #00e5ff;border-radius:12px;padding:16px;">
        <h3 style="margin:0 0 8px;color:#9ffcff;">${escapeHtml(it.name)}</h3>
        <p style="margin:0 0 12px;font-size:18px;font-weight:bold;">$${it.usd} USD</p>
        <a href="https://wa.me/${cleanWa}?text=${encodeURIComponent(`Hola ${cleanName}, quiero pedir: ${it.name}`)}" target="_blank" rel="noopener noreferrer" style="display:block;text-align:center;padding:12px;background:#00e5ff;color:#02050a;font-weight:bold;border-radius:8px;text-decoration:none;">Pedir por whatsapp</a>
      </div>`
            )
            .join('');

          return `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(cleanName)} · Catálogo Online</title>
</head>
<body style="margin:0;background:#030812;color:#e6fbff;font-family:system-ui,sans-serif;padding:20px;">
  <header style="text-align:center;padding:20px 0;border-bottom:1px solid rgba(0,229,255,.3);">
    <h1 style="margin:0;color:#00e5ff;">${escapeHtml(cleanName)}</h1>
    <p style="margin:6px 0 0;opacity:.85;">Pedidos directos por WhatsApp al +${cleanWa}</p>
  </header>
  <main style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px;margin-top:20px;">${cardsHtml}
  </main>


  </body>
</html>`;
        }

        if (generatedStoreHtml) {
          storePreviewCode.textContent = `Tienda guardada lista (${generatedStoreHtml.length} caracteres).`;
        }

        document.getElementById('btn-generate-store').addEventListener('click', () => {
          const bizName = storeNameInput.value.trim() || 'Farmacia Central Matagalpa';
          generatedStoreHtml = buildStoreHtml(bizName, storeWaInput.value);
          try { localStorage.setItem(STORE_HTML_STORAGE, generatedStoreHtml); } catch (_) {}
          storePreviewCode.textContent = generatedStoreHtml.slice(0, 420) + '\n... [HTML completo listo]';
          playTone(840, 0.1);
        });

        document.getElementById('btn-copy-store').addEventListener('click', (e) => {
          if (!generatedStoreHtml) {
            generatedStoreHtml = buildStoreHtml(storeNameInput.value.trim() || 'Mi Tienda', storeWaInput.value);
          }
          copyTextSafe(generatedStoreHtml, e.currentTarget);
        });

        document.getElementById('btn-preview-store').addEventListener('click', () => {
          if (!generatedStoreHtml) {
            generatedStoreHtml = buildStoreHtml(storeNameInput.value.trim() || 'Mi Tienda', storeWaInput.value);
          }
          openModal(
            'Vista previa de tienda',
            `<iframe title="Vista previa tienda" style="width:100%;height:52dvh;border:1px solid var(--cyan);border-radius:8px;background:#030812;"></iframe>`,
            () => {
              const frame = el.modalBody.querySelector('iframe');
              if (frame) frame.srcdoc = generatedStoreHtml;
            }
          );
        });

        document.getElementById('btn-download-store').addEventListener('click', () => {
          if (!generatedStoreHtml) {
            generatedStoreHtml = buildStoreHtml(storeNameInput.value.trim() || 'mi-tienda', storeWaInput.value);
          }
          const slug = (storeNameInput.value.trim() || 'mi-tienda').toLowerCase().replace(/[^a-z0-9]+/g, '-');
          const blob = new Blob([generatedStoreHtml], { type: 'text/html;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `tienda-${slug}.html`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          playTone(900, 0.1);
        });

        /* --- MÓDULO 4: CONTACTOS WHATSAPP --- */
        const waNameInput = document.getElementById('wa-name');
        const waPhoneInput = document.getElementById('wa-phone');
        const waMsgInput = document.getElementById('wa-msg');
        const waContactsList = document.getElementById('wa-contacts-list');

        let contacts = [];
        try {
          const savedC = JSON.parse(localStorage.getItem(CONTACTS_STORAGE) || 'null');
          if (Array.isArray(savedC) && savedC.length > 0) contacts = savedC;
        } catch (_) {}

        if (contacts.length === 0) {
          contacts = [
            { id: 'c1', name: 'Mi Número Principal', phone: MY_WA_DISPLAY },
            { id: 'c2', name: 'Farmacia Matagalpa', phone: MY_WA_DISPLAY },
          ];
          try { localStorage.setItem(CONTACTS_STORAGE, JSON.stringify(contacts)); } catch (_) {}
        }

        function renderContacts() {
          const msg = waMsgInput.value.trim() || 'Hola, le saluda J.A.R.V.I.S.';
          waContactsList.innerHTML = '';
          contacts.forEach((c) => {
            const item = document.createElement('div');
            item.className = 'holo-list-item';
            item.innerHTML = `
              <div class="holo-list-top">
                <span>${escapeHtml(c.name)}</span>
                <span class="holo-list-sub">${escapeHtml(c.phone)}</span>
              </div>
              <div class="holo-grid-2">
                <a class="btn-holo-giant" href="${escapeHtml(buildWaHref(c.phone, msg))}" target="_blank" rel="noopener noreferrer">Abrir whatsapp</a>
                <button class="btn-holo-giant secondary" type="button" data-del-contact="${escapeHtml(c.id)}">Borrar</button>
              </div>
            `;
            waContactsList.appendChild(item);
          });

          waContactsList.querySelectorAll('[data-del-contact]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const id = btn.getAttribute('data-del-contact');
              contacts = contacts.filter((x) => x.id !== id);
              try { localStorage.setItem(CONTACTS_STORAGE, JSON.stringify(contacts)); } catch (_) {}
              renderContacts();
            });
          });
        }

        document.getElementById('btn-save-contact').addEventListener('click', () => {
          const name = waNameInput.value.trim();
          const phone = waPhoneInput.value.trim() || MY_WA_DISPLAY;
          if (!name) return;
          contacts.unshift({ id: 'c_' + Date.now(), name, phone });
          try { localStorage.setItem(CONTACTS_STORAGE, JSON.stringify(contacts)); } catch (_) {}
          waNameInput.value = '';
          waPhoneInput.value = '';
          playTone(840, 0.08);
          renderContacts();
        });
        waMsgInput.addEventListener('input', renderContacts);

        /* --- MÓDULO 5: REPORTE DEL DÍA --- */
        const reportExpenseInput = document.getElementById('report-expense');
        const reportOutputEl = document.getElementById('report-output');
        const btnWaReport = document.getElementById('btn-wa-report');
        reportExpenseInput.value = String(state.expenseUsd || 0);

        function renderReport() {
          const { weekUsd, bestClient } = computeProStats();
          const expense = Number(reportExpenseInput.value || 0);
          state.expenseUsd = expense;
          const faltaUsd = Math.max(0, state.proGoalUsd - weekUsd);
          const consejo = faltaUsd > 0
            ? 'Consejo para mañana: visita 2 farmacias y 1 tienda en Matagalpa con su demo lista en el celular.'
            : 'Consejo para mañana: ofrece un plan mensual a sus clientes actuales para ingresos recurrentes.';

          const reportText =
            `Reporte del día · j.A.R.V.I.S.\n` +
            `• Ganó hoy: ${fmtBoth(state.dineroHoy)}\n` +
            `• Gastó: ${fmtBoth(expense)}\n` +
            `• Falta para meta ($500): ${fmtBoth(faltaUsd)}\n` +
            `• Mejor cliente: ${bestClient}\n` +
            `• ${consejo}`;

          reportOutputEl.textContent = reportText;
          btnWaReport.href = buildWaHref(MY_WA_RAW, reportText);
        }

        document.getElementById('btn-gen-report').addEventListener('click', () => {
          saveState();
          playTone(800, 0.08);
          renderReport();
        });
        reportExpenseInput.addEventListener('input', renderReport);
        document.getElementById('btn-copy-report').addEventListener('click', (e) => {
          copyTextSafe(reportOutputEl.textContent, e.currentTarget);
        });

        /* --- MÓDULO 6 & 7: MODO JEFE 6AM + MEMORIA --- */
        let memories = [];
        try {
          const savedM = JSON.parse(localStorage.getItem(MEMORY_STORAGE) || 'null');
          if (Array.isArray(savedM) && savedM.length > 0) memories = savedM;
        } catch (_) {}

        if (memories.length === 0) {
          memories = [
            {
              id: 'm1',
              text: 'La farmacia quiere una cotización',
              amountUsd: 0,
              createdAt: Date.now() - 3 * 86400000,
              done: false,
            },
            {
              id: 'm2',
              text: 'Cobro pendiente tienda local',
              amountUsd: 120,
              createdAt: Date.now() - 1 * 86400000,
              done: false,
            },
          ];
          try { localStorage.setItem(MEMORY_STORAGE, JSON.stringify(memories)); } catch (_) {}
        }

        const jefeOutputEl = document.getElementById('jefe-output');
        const btnWaJefe = document.getElementById('btn-wa-jefe');
        const memoryListEl = document.getElementById('memory-list');
        const memTextInput = document.getElementById('mem-text');
        const memAmountInput = document.getElementById('mem-amount');

        function getJefeBriefingText() {
          const { weekUsd } = computeProStats();
          const faltaUsd = Math.max(0, state.proGoalUsd - weekUsd);
          const pendingCount = memories.filter((m) => !m.done).length;
          return (
            `Buenos días. Revise su horario y sus 3 prioridades de hoy.`
          );
        }

        function renderJefeAndMemory() {
          const briefing = getJefeBriefingText();
          jefeOutputEl.textContent = briefing;
          btnWaJefe.href = buildWaHref(MY_WA_RAW, briefing);

          memoryListEl.innerHTML = '';
          memories.forEach((m) => {
            const days = Math.max(0, Math.floor((Date.now() - m.createdAt) / 86400000));
            const label = days > 0
              ? `Hace ${days} día(s) dijo: ${m.text}${m.amountUsd ? ` (${fmtBoth(m.amountUsd)})` : ''}, ¿ya le cobró?`
              : `Hoy anotó: ${m.text}${m.amountUsd ? ` (${fmtBoth(m.amountUsd)})` : ''}`;

            const item = document.createElement('div');
            item.className = 'holo-list-item';
            item.innerHTML = `
              <div class="holo-list-top">
                <span>${m.done ? 'COBRADO' : 'PENDIENTE'}</span>
                <span class="holo-list-sub">${m.amountUsd ? fmtMoney(m.amountUsd) : ''}</span>
              </div>
              <div class="holo-list-sub" style="color:var(--text-main);">${escapeHtml(label)}</div>
              <div class="holo-grid-2">
                <button class="btn-holo-giant ${m.done ? 'secondary' : ''}" type="button" data-mem-done="${escapeHtml(m.id)}">${m.done ? 'REACTIVAR' : 'Ya cobrado'}</button>
                <button class="btn-holo-giant secondary" type="button" data-mem-del="${escapeHtml(m.id)}">Borrar</button>
              </div>
            `;
            memoryListEl.appendChild(item);
          });

          memoryListEl.querySelectorAll('[data-mem-done]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const id = btn.getAttribute('data-mem-done');
              const target = memories.find((x) => x.id === id);
              if (target) {
                target.done = !target.done;
                if (target.done && target.amountUsd > 0) {
                  state.dinero += target.amountUsd;
                  state.dineroHoy += target.amountUsd;
                  state.ventas += 1;
                  if (!Array.isArray(state.proSales)) state.proSales = [];
                  state.proSales.push({ client: target.text.slice(0, 22), usd: target.amountUsd, ts: Date.now() });
                  saveState();
                  playTone(900, 0.1);
                }
                try { localStorage.setItem(MEMORY_STORAGE, JSON.stringify(memories)); } catch (_) {}
                renderAllModules();
              }
            });
          });

          memoryListEl.querySelectorAll('[data-mem-del]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const id = btn.getAttribute('data-mem-del');
              memories = memories.filter((x) => x.id !== id);
              try { localStorage.setItem(MEMORY_STORAGE, JSON.stringify(memories)); } catch (_) {}
              renderAllModules();
            });
          });
        }

        document.getElementById('btn-save-mem').addEventListener('click', () => {
          const text = memTextInput.value.trim();
          if (!text) return;
          const amountUsd = Number(memAmountInput.value || 0);
          memories.unshift({
            id: 'm_' + Date.now(),
            text,
            amountUsd: Number.isNaN(amountUsd) ? 0 : amountUsd,
            createdAt: Date.now(),
            done: false,
          });
          try { localStorage.setItem(MEMORY_STORAGE, JSON.stringify(memories)); } catch (_) {}
          memTextInput.value = '';
          memAmountInput.value = '';
          playTone(820, 0.08);
          renderAllModules();
        });

        function showJefeBriefingModal() {
          openModal(
            'Modo jefe 6am',
            `<div class="holo-output" style="max-height:50dvh;">${escapeHtml(getJefeBriefingText())}</div>`
          );
        }

        document.getElementById('btn-open-jefe').addEventListener('click', showJefeBriefingModal);

        /* --- MÓDULO 8: CONTRATO TIENDA $350 --- */
        const contractClientInput = document.getElementById('contract-client');
        const contractBizInput = document.getElementById('contract-biz');
        const contractOutputEl = document.getElementById('contract-output');
        const btnWaContract = document.getElementById('btn-wa-contract');

        function renderContract() {
          const client = contractClientInput.value.trim() || 'El cliente';
          const biz = contractBizInput.value.trim() || 'Farmacia / negocio';
          const priceUsd = 350;
          const priceLabel = `$${priceUsd}.00 USD`;
          const halfLabel = '$175.00 USD';
          const fecha = new Date().toLocaleDateString('es-NI');

          const text =
            `Contrato de desarrollo de tienda online\n` +
            `Fecha: ${fecha} · Matagalpa, Nicaragua\n` +
            `Proveedor: Soluciones Digitales J.A.R.V.I.S. (Tel: ${MY_WA_DISPLAY})\n` +
            `Cliente: ${client} · Negocio: ${biz}\n\n` +
            `CLÁUSULA 1 (OBJETO): El Proveedor desarrollará la Tienda Online Completa para "${biz}" optimizada para celular con catálogo y pedidos directos a WhatsApp.\n` +
            `CLÁUSULA 2 (PRECIO Y PAGO): El valor total es de ${priceLabel}, pagadero 50% (${halfLabel}) al iniciar y 50% (${halfLabel}) contra entrega funcional.\n` +
            `CLÁUSULA 3 (PLAZO DE ENTREGA): La entrega se realizará en un plazo máximo de 5 días hábiles tras recibir logotipo y lista de productos.\n` +
            `CLÁUSULA 4 (SOPORTE Y GARANTÍA): Incluye 30 días de garantía técnica sin costo adicional.\n` +
            `CLÁUSULA 5 (ACEPTACIÓN): Ambas partes aceptan los términos.\n` +
            `Firma Proveedor: ______________  Firma Cliente: ______________`;

          contractOutputEl.textContent = text;
          btnWaContract.href = buildWaHref(MY_WA_RAW, text);
        }

        document.getElementById('btn-gen-contract').addEventListener('click', () => {
          playTone(760, 0.08);
          renderContract();
        });
        contractClientInput.addEventListener('input', renderContract);
        contractBizInput.addEventListener('input', renderContract);
        document.getElementById('btn-copy-contract').addEventListener('click', (e) => {
          copyTextSafe(contractOutputEl.textContent, e.currentTarget);
        });

        /* --- MÓDULO 9: VIDEO VIRAL 1 MIN --- */
        const videoNicheInput = document.getElementById('video-niche');
        const videoOutputEl = document.getElementById('video-output');
        let videoVariant = 0;

        function renderVideoScript() {
          const niche = videoNicheInput.value.trim() || 'Farmacias y Tiendas';
          const hooks = [
            `¿Todavía pierdes ventas en su negocio de ${niche} por responder tarde en WhatsApp?`,
            `Si tiene un negocio de ${niche} en Matagalpa, mire cómo vender mientras duerme.`,
            `3 errores que hacen que su negocio de ${niche} pierda clientes todos los días.`,
          ];
          const hook = hooks[videoVariant % hooks.length];

          const script =
            `Guión video viral (1 minuto) · ${niche.toUpperCase()}\n\n` +
            `• 0-3 Seg (gancho): "${hook}"\n` +
            `• 3-20 SEG (PROBLEMA Y SOLUCIÓN): "La gente pregunta precios y se va si no ve un catálogo rápido. Con su propia Tienda Online desde ${fmtMoney(120)}, sus clientes eligen sus productos y le llega el pedido listo a su WhatsApp."\n` +
            `• 20-30 SEG (LLAMADA A LA ACCIÓN): "Escríbame ahora mismo al ${MY_WA_DISPLAY} y le muestro una demo en 5 minutos."\n` +
            `• 30-60 SEG (CIERRE): Muestra la tienda funcionando en su celular, enseña lo fácil que es pedir y repite: ${MY_WA_DISPLAY}.\n\n` +
            `CAPTION: Lleva su negocio de ${niche} al siguiente nivel con su tienda online lista para vender por WhatsApp. Escríbenos al ${MY_WA_DISPLAY}.\n` +
            `HASHTAGS: #Matagalpa #MatagalpaNicaragua #NegociosMatagalpa #EmprendedoresMatagalpa #TiendaOnlineNicaragua #Nicaragua`;

          videoOutputEl.textContent = script;
        }

        document.getElementById('btn-new-video').addEventListener('click', () => {
          videoVariant += 1;
          playTone(760, 0.08);
          renderVideoScript();
        });
        videoNicheInput.addEventListener('input', renderVideoScript);
        document.getElementById('btn-copy-video').addEventListener('click', (e) => {
          copyTextSafe(videoOutputEl.textContent, e.currentTarget);
        });

        /* --- MÓDULO 10: PLANTILLAS --- */
        let selectedTpl = 'oferta';
        const tplOutputEl = document.getElementById('tpl-output');
        const btnWaTpl = document.getElementById('btn-wa-tpl');

        function renderTemplate() {
          const templates = {
            oferta: `OFERTA DE TIENDA ONLINE EN MATAGALPA\n¿Quiere recibir pedidos ordenados directo a su WhatsApp?\nTienda Básica ${fmtBoth(120)} · Tienda Completa ${fmtBoth(350)}.\nEscríbenos hoy al ${MY_WA_DISPLAY}\n#Matagalpa #TiendaOnline #NegociosNicaragua`,
            nuevo: `NUEVO CLIENTE CONECTADO\n¡Bienvenido a la era digital! Otro negocio en Matagalpa ya tiene su catálogo online trabajando 24/7.\nCotice la suya al ${MY_WA_DISPLAY}\n#Matagalpa #ClientesFelices #VentasOnline`,
            testimonio: `TESTIMONIO REAL\n"Antes pasaba horas mandando fotos una por una. Ahora mando el enlace de mi tienda y me llegan los pedidos listos al WhatsApp."\nActive la suya por ${fmtBoth(120)} al ${MY_WA_DISPLAY}\n#Matagalpa #Emprendedores`,
            antesdespues: `ANTES Y DESPUÉS\nANTES: Chats desordenados y ventas perdidas.\nDESPUÉS: Catálogo profesional con botón directo a WhatsApp en menos de 5 días.\nPida su demo al ${MY_WA_DISPLAY}\n#Matagalpa #TransformacionDigital`,
            promo: `PROMO DEL MES\nLlévate su Tienda Completa por ${fmtBoth(350)} o inicia con la Básica por ${fmtBoth(120)} (Mantenimiento ${fmtBoth(40)}/mes).\nCupos limitados en Matagalpa · WhatsApp: ${MY_WA_DISPLAY}\n#Matagalpa #PromoDelMes`,
          };
          document.querySelectorAll('[data-tpl]').forEach((btn) => {
            btn.classList.toggle('active', btn.getAttribute('data-tpl') === selectedTpl);
          });
          const caption = templates[selectedTpl] || templates.oferta;
          tplOutputEl.textContent = caption;
          btnWaTpl.href = buildWaHref(MY_WA_RAW, caption);
        }

        document.querySelectorAll('[data-tpl]').forEach((btn) => {
          btn.addEventListener('click', () => {
            selectedTpl = btn.getAttribute('data-tpl') || 'oferta';
            playTone(740, 0.06);
            renderTemplate();
          });
        });
        document.getElementById('btn-copy-tpl').addEventListener('click', (e) => {
          copyTextSafe(tplOutputEl.textContent, e.currentTarget);
        });


        /* =========================================================
           12. PARTE 3 + 4 · NÚCLEO COMPARTIDO
           (ventanas, voz, modo ligero, IA, ledger del millón)
        ========================================================= */
        const gid = (id) => document.getElementById(id);
        const pad2 = (n) => String(n).padStart(2, '0');
        const nf = (n) => Math.round(Number(n) || 0).toLocaleString('en-US');
        const renderers = [];
        const hooks = {};
        const modalQueue = [];

        function loadJSON(key, fallback) {
          try {
            const v = JSON.parse(localStorage.getItem(key) || 'null');
            return v === null || v === undefined ? fallback : v;
          } catch (_) {
            return fallback;
          }
        }
        function saveJSON(key, val) {
          try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
        }
        function dayStartTs(ts = Date.now()) {
          const d = new Date(ts);
          d.setHours(0, 0, 0, 0);
          return d.getTime();
        }
        function localDayKey(ts = Date.now()) {
          const d = new Date(ts);
          return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
        }
        // Semana que empieza el lunes (5 enero 1970 fue lunes)
        function weekIndex(ts = Date.now()) {
          const d = new Date(ts);
          return Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1970, 0, 5)) / (7 * 86400000));
        }
        function money2(usd) {
          const u = Number(usd) || 0;
          const c = u * state.exchangeRate;
          const f = (n) => n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
          return `$${f(u)}`;
        }
        function waHrefFor(phone, text) {
          const digits = String(phone || '').replace(/\D/g, '');
          const enc = encodeURIComponent(text || '');
          return digits ? `https://wa.me/${digits}?text=${enc}` : `https://wa.me/?text=${enc}`;
        }
        function downloadBlob(blob, filename) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1500);
          playTone(900, 0.1);
        }
        function downloadText(text, filename) {
          downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), filename);
        }
        function slugify(s, fallback = 'archivo') {
          const out = String(s || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
          return out || fallback;
        }
        function setOut(id, text, show) {
          const node = gid(id);
          if (!node) return;
          node.textContent = text;
          if (show) node.style.display = '';
        }
        function isLiteNow() {
          return document.body.classList.contains('lite-mode');
        }

        /* ---------- Toasts ---------- */
        function toast(html, kind = '', ms = 6500) {
          const stack = gid('toast-stack');
          if (!stack) return;
          const t = document.createElement('div');
          t.className = 'toast ' + kind;
          t.innerHTML = window.conSenor ? window.conSenor(html) : html;
          t.addEventListener('click', () => t.remove());
          stack.appendChild(t);
          setTimeout(() => t.remove(), ms);
          while (stack.children.length > 3) stack.firstChild.remove();
        }

        /* ---------- Voz (síntesis) ---------- */
        function pickSpanishVoice() {
          if (!('speechSynthesis' in window)) return null;
          const voices = speechSynthesis.getVoices() || [];
          const order = ['es-ni', 'es-mx', 'es-us', 'es-419', 'es-co', 'es-ar', 'es-es'];
          for (const code of order) {
            const v = voices.find((x) => x.lang && x.lang.replace('_', '-').toLowerCase() === code);
            if (v) return v;
          }
          return voices.find((x) => x.lang && x.lang.toLowerCase().startsWith('es')) || null;
        }

        // Devuelve true si logró encolar la voz. Respeta el botón AUDIO ON/OFF.
        function speakText(text, cb) {
          if (!state.sound) return false;
          if (window.conSenor) text = window.conSenor(text);
          if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') return false;
          try {
            speechSynthesis.cancel();
            const chunks = String(text).replace(/([.!?¿])\s+/g, '$1|').split('|').map((c) => c.trim()).filter(Boolean);
            const voice = (window.JARVIS_CORE && window.JARVIS_CORE.voice()) || pickSpanishVoice();
            chunks.forEach((chunk, idx) => {
              const u = new SpeechSynthesisUtterance(chunk);
              if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = 'es-MX'; }
              u.rate = window.JARVIS_CORE ? window.JARVIS_CORE.rate() : 0.98;
              u.pitch = window.JARVIS_CORE ? window.JARVIS_CORE.pitch() : 0.82;
              u.volume = 1;
              if (cb && idx === 0 && cb.onstart) u.onstart = cb.onstart;
              if (cb && cb.onerror) u.onerror = cb.onerror;
              if (cb && idx === chunks.length - 1 && cb.onend) u.onend = cb.onend;
              speechSynthesis.speak(u);
            });
            return true;
          } catch (_) {
            return false;
          }
        }

        function speechMoney(usd) {
          return `${nf(usd)} dólares`;
        }

        /* ---------- Dictado por voz (micrófono) ---------- */
        function startDictation(onText, btn) {
          const SR = null;
          if (!SR) {
            toast('Su navegador no permite dictado por voz. <strong>Escriba el comando</strong> en la barra.', 'warn');
            return;
          }
          try {
            const rec = new SR();
            rec.lang = 'es-NI';
            rec.interimResults = false;
            rec.maxAlternatives = 1;
            if (btn) btn.classList.add('listening');
            rec.onresult = (ev) => {
              const t = ev.results && ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : '';
              if (t) onText(t);
            };
            rec.onerror = () => {
              toast('No pude escucharle. Revise el permiso del micrófono o escriba el comando.', 'warn');
            };
            rec.onend = () => { if (btn) btn.classList.remove('listening'); };
            rec.start();
          } catch (_) {
            if (btn) btn.classList.remove('listening');
          }
        }

        /* ---------- Ventanas ---------- */
        function showWindow(n, opts) {
          n = Number(n);
          if (n === 3) n = 4;
          if (![1, 2, 4].includes(n)) n = 1;
          document.querySelectorAll('.vent-pane').forEach((pane) => {
            const on = pane.getAttribute('data-vent') === String(n);
            pane.classList.toggle('active', on);
            if (on && !isLiteNow()) {
              pane.classList.remove('vent-enter');
              void pane.offsetWidth;
              pane.classList.add('vent-enter');
            }
          });
          document.querySelectorAll('[data-vent-tab]').forEach((btn) => {
            const on = btn.getAttribute('data-vent-tab') === String(n);
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-pressed', String(on));
          });
          if (!opts || !opts.keepScroll) window.scrollTo(0, 0);
        }

        function goToCard(cardId, ventana) {
          showWindow(ventana, { keepScroll: true });
          const card = gid(cardId);
          if (!card) return;
          setTimeout(() => {
            card.scrollIntoView({ behavior: isLiteNow() ? 'auto' : 'smooth', block: 'start' });
            card.style.outline = '2px solid var(--cyan-bright)';
            setTimeout(() => { card.style.outline = ''; }, 1600);
          }, 80);
        }

        document.querySelectorAll('[data-vent-tab]').forEach((btn) => {
          btn.addEventListener('click', () => {
            playTone(700, 0.06);
            showWindow(btn.getAttribute('data-vent-tab'));
          });
        });

        /* ---------- Modo ligero (batería baja) ---------- */
        const LITE_KEY = 'jarvis_lite_v1';
        let liteSetting = loadJSON(LITE_KEY, 'auto');
        if (!['auto', 'on', 'off'].includes(liteSetting)) liteSetting = 'auto';
        let batInfo = { level: null, charging: null, supported: false };
        let liteWasOn = false;

        function liteShouldBeOn() {
          if (liteSetting === 'on') return true;
          if (liteSetting === 'off') return false;
          return batInfo.level !== null && batInfo.level <= 20 && batInfo.charging === false;
        }

        function renderLiteCard() {
          const bat = gid('lite-bat-val');
          if (!bat) return;
          bat.textContent = batInfo.level === null
            ? 'N/D'
            : `${batInfo.level}%${batInfo.charging ? ' Cargando' : ''}`;
          const on = document.body.classList.contains('lite-mode');
          gid('lite-mode-val').textContent = on ? 'LIGERO' : 'NORMAL';
          document.querySelectorAll('[data-lite]').forEach((b) => {
            b.classList.toggle('active', b.getAttribute('data-lite') === liteSetting);
          });
          let note;
          if (liteSetting === 'on') {
            note = 'MODO LIGERO FORZADO: sin animaciones, sin partículas, sin brillos. Ahorra batería. Toque NORMAL o AUTO para salir.';
          } else if (liteSetting === 'off') {
            note = 'MODO NORMAL FORZADO: todas las animaciones activas aunque la batería esté baja.';
          } else if (!batInfo.supported) {
            note = 'AUTO: este navegador no informa la batería, así que no puede activarse solo. Use el botón LIGERO cuando quiera ahorrar.';
          } else {
            note = `AUTO: cuando la batería llegue a 20% o menos (y no esté cargando) J.A.R.V.I.S. pasa solo a modo ligero. ${on ? 'Ahora está activo.' : 'Ahora está en modo normal.'}`;
          }
          gid('lite-note').textContent = note;
        }

        function applyLite(announce) {
          const on = liteShouldBeOn();
          document.body.classList.toggle('lite-mode', on);
          if (on && !liteWasOn) {
            try { sctx.clearRect(0, 0, window.innerWidth, window.innerHeight); } catch (_) {}
            shockwaves.length = 0;
            if (announce) toast('<strong>Modo ligero activado</strong><br>Batería baja: sin animaciones para ahorrar energía.', 'warn');
          } else if (!on && liteWasOn && announce) {
            toast('<strong>Modo normal</strong> restaurado.');
          }
          liteWasOn = on;
          renderLiteCard();
        }

        document.querySelectorAll('[data-lite]').forEach((btn) => {
          btn.addEventListener('click', () => {
            liteSetting = btn.getAttribute('data-lite') || 'auto';
            saveJSON(LITE_KEY, liteSetting);
            playTone(700, 0.06);
            applyLite(false);
          });
        });
        gid('lite-chip').addEventListener('click', () => {
          liteSetting = 'off';
          saveJSON(LITE_KEY, liteSetting);
          applyLite(true);
        });

        if (navigator.getBattery) {
          navigator.getBattery().then((bat) => {
            const upd = () => {
              batInfo = { level: Math.round(bat.level * 100), charging: !!bat.charging, supported: true };
              applyLite(true);
            };
            upd();
            bat.addEventListener('levelchange', upd);
            bat.addEventListener('chargingchange', upd);
          }).catch(() => {});
        }
        applyLite(false);

        /* ---------- IA: un solo modelo (gemini-3.0-flash) ---------- */
        async function askGemini(promptText, systemText) {
          const saved = getSavedGeminiKeysFromStorage();
          if (!saved.some((k) => k.length > 0)) {
            return { ok: false, text: 'No hay llave Gemini guardada. Escriba una llave arriba (Llave 1 a 5), toque GUARDAR y vuelva a intentar. Mientras tanto, el generador local ya le dio todo lo necesario.' };
          }
          try {
            const r = await queryGeminiFromBrowser(promptText, systemText);
            if (!r.offline && r.tokensUsed > 0) {
              state.tokens = clamp(state.tokens - r.tokensUsed, 0, state.tokensMax);
              saveState();
              renderHUD();
            }
            return { ok: true, text: r.text, meta: `${r.keyLabel} · ${r.model} · -${r.tokensUsed} TOKENS` };
          } catch (err) {
            return { ok: false, text: 'Error Gemini: ' + (err && err.message ? err.message : String(err)) };
          }
        }

        async function runAiInto(btn, outId, promptText, systemText) {
          const out = gid(outId);
          const prev = btn ? btn.textContent : '';
          if (btn) { btn.disabled = true; btn.textContent = 'PENSANDO...'; }
          if (out) { out.style.display = ''; out.textContent = 'Consultando a Gemini...'; }
          const r = await askGemini(promptText, systemText);
          if (out) out.textContent = (r.ok ? `[${r.meta}]\n\n` : '') + r.text;
          if (btn) { btn.disabled = false; btn.textContent = prev; }
          if (r.ok) playTone(920, 0.08); else playAlertBeep();
        }

        const COACH_SYSTEM = 'Es J.A.R.V.I.S., coach de ventas de un emprendedor de Matagalpa, Nicaragua que vende tiendas online por WhatsApp. Responda en español, directo, práctico y en máximo 180 palabras. Use siempre dólares cuando hable de dinero.';

        /* ---------- Cola de ventanas modales ---------- */
        function queueModal(fn) {
          if (el.modalBackdrop.classList.contains('open')) modalQueue.push(fn);
          else fn();
        }

        /* ---------- Aprendizaje: estadísticas (mejora 21) ---------- */
        const LEARN_PHRASES = [
          'Si no le gusta la demo, no paga',
          'Se la muestro en 5 minutos en su celular',
          'Paga la mitad hoy y la otra mitad cuando la vea funcionando',
          'Otros negocios de Matagalpa ya la tienen',
          'Solo quedan 3 cupos esta semana',
          'Se la dejo lista hoy y mañana ya recibe pedidos',
        ];

        function learnStats() {
          const sales = (Array.isArray(state.proSales) ? state.proSales : []).filter((s) => Number(s.usd) > 0);
          const byPrice = {};
          const byPhrase = {};
          const byCombo = {};
          sales.forEach((s) => {
            const price = Math.round(Number(s.usd) * 100) / 100;
            const phrase = String(s.phrase || '').trim();
            byPrice[price] = byPrice[price] || { key: price, n: 0, total: 0 };
            byPrice[price].n += 1;
            byPrice[price].total += price;
            if (phrase) {
              byPhrase[phrase] = byPhrase[phrase] || { key: phrase, n: 0, total: 0 };
              byPhrase[phrase].n += 1;
              byPhrase[phrase].total += price;
              const ck = `${phrase}@@${price}`;
              byCombo[ck] = byCombo[ck] || { phrase, price, n: 0, total: 0 };
              byCombo[ck].n += 1;
              byCombo[ck].total += price;
            }
          });
          const rank = (obj) => Object.values(obj).sort((a, b) => b.n - a.n || b.total - a.total);
          return {
            total: sales.length,
            tagged: sales.filter((s) => String(s.phrase || '').trim()).length,
            prices: rank(byPrice),
            phrases: rank(byPhrase),
            combos: rank(byCombo),
          };
        }

        /* ---------- Ledger del millón (mejoras 30 y 34) ---------- */
        const MILLION_KEY = 'jarvis_million_v1';
        const MILLION_GOAL_USD = 1000000;
        const MILLION_DAYS = 365;
        let booted = false;

        const saleId = (s) => `${s.ts}|${s.usd}|${s.client}`;

        function freshMillion() {
          const m = {
            startDay: dayStartTs(),
            goalUsd: MILLION_GOAL_USD,
            opening: 0,
            ledger: [],
            seen: {},
            lastSyncTs: Date.now(),
            lastEarn: null,
          };
          (Array.isArray(state.proSales) ? state.proSales : []).forEach((s) => { m.seen[saleId(s)] = 1; });
          return m;
        }

        let M = loadJSON(MILLION_KEY, null);
        if (!M || typeof M !== 'object') {
          M = freshMillion();
          saveJSON(MILLION_KEY, M);
        }
        if (!Array.isArray(M.ledger)) M.ledger = [];
        if (!M.seen || typeof M.seen !== 'object') M.seen = {};
        if (!Number.isFinite(M.startDay)) M.startDay = dayStartTs();
        if (!Number.isFinite(M.lastSyncTs)) M.lastSyncTs = Date.now();
        M.goalUsd = MILLION_GOAL_USD;
        M.opening = Number(M.opening) || 0;

        function saveM() { saveJSON(MILLION_KEY, M); }

        // "Dinero de hoy" real: se reinicia cada día y se calcula con lo que de verdad registraste
        function syncDineroHoy() {
          const k = localDayKey();
          if (state.dineroHoyDay === k) return;
          const t0 = dayStartTs();
          state.dineroHoy = M.ledger.reduce((a, e) => (e.ts >= t0 ? a + e.usd : a), 0);
          state.dineroHoyDay = k;
          saveState();
        }

        function addLedger(usd, src) {
          const entry = { id: 'x' + Date.now() + Math.random().toString(36).slice(2, 6), usd: Number(usd) || 0, ts: Date.now(), src };
          M.ledger.push(entry);
          saveM();
          return entry;
        }

        // Toma las ventas nuevas registradas desde cualquier botón de la app
        function syncLedger() {
          const fresh = [];
          (Array.isArray(state.proSales) ? state.proSales : []).forEach((s) => {
            const usd = Number(s.usd) || 0;
            const ts = Number(s.ts) || 0;
            if (usd <= 0 || ts <= M.lastSyncTs) return;
            const id = saleId(s);
            if (M.seen[id]) return;
            M.seen[id] = 1;
            const entry = { id, usd, ts, src: 'venta', client: s.client || '' };
            M.ledger.push(entry);
            fresh.push(entry);
          });
          M.lastSyncTs = Date.now();
          saveM();
          return fresh;
        }

        function millionTotals() {
          const now = Date.now();
          const today0 = dayStartTs(now);
          const goal = M.goalUsd || MILLION_GOAL_USD;
          const sumWhere = (fn) => M.ledger.reduce((acc, e) => (fn(e) ? acc + e.usd : acc), 0);
          const opening = M.opening;
          const earned = opening + sumWhere(() => true);
          const before = (t) => opening + sumWhere((e) => e.ts < t);
          const idx = Math.max(0, Math.round((today0 - M.startDay) / 86400000));
          const over = idx >= MILLION_DAYS;
          const daysLeft = Math.max(1, MILLION_DAYS - idx);
          const earnedBeforeToday = before(today0);
          const soldToday = earned - earnedBeforeToday;
          const targetToday = Math.max(0, (goal - earnedBeforeToday) / daysLeft);
          let yesterday = null;
          if (idx >= 1) {
            const y0 = today0 - 86400000;
            const eBY = before(y0);
            const soldY = sumWhere((e) => e.ts >= y0 && e.ts < today0);
            const targetY = Math.max(0, (goal - eBY) / (daysLeft + 1));
            yesterday = { sold: soldY, target: targetY, shortfall: Math.max(0, targetY - soldY) };
          }
          return {
            goal, earned, remaining: Math.max(0, goal - earned), idx, over, daysLeft,
            earnedBeforeToday, soldToday, targetToday, yesterday, today0,
            baseDaily: goal / MILLION_DAYS,
          };
        }

        function announceEarning(usd, quiet) {
          const v = Number(usd) || 0;
          if (v <= 0) return;
          M.lastEarn = { usd: v, ts: Date.now() };
          saveM();
          const msg = 'Guarde 40% para invertir, 30% para vivir, 30% para reinvertir en anuncios.';
        }

        // Para el botón + DINERO (no pasa por proSales)
        function notifyEarning(usd) {
          const v = Number(usd) || 0;
          if (v <= 0) return;
          addLedger(v, 'dinero');
          announceEarning(v);
        }

        /* ---------- Renderizado de todo lo nuevo ---------- */
        function renderNew() {
          const fresh = syncLedger();
          if (fresh.length && booted) {
            announceEarning(fresh.reduce((a, e) => a + e.usd, 0));
          }
          renderers.forEach((fn) => {
            try { fn(); } catch (err) { console.error('[J.A.R.V.I.S.] módulo con error:', fn && fn.name, err); }
          });
        }

        /* =========================================================
           13. VENTANA 1 · MEJORA 21 APRENDIZAJE
        ========================================================= */
        const WEEK_PLAN = [
          { d: 'LUNES', kind: 'VENTA' },
          { d: 'MARTES', kind: 'TESTIMONIO' },
          { d: 'MIÉRCOLES', kind: 'OFERTA' },
          { d: 'JUEVES', kind: 'TIP' },
          { d: 'VIERNES', kind: 'Detrás de cámaras' },
          { d: 'SÁBADO', kind: 'PROMO' },
          { d: 'DOMINGO', kind: 'DESCANSO' },
        ];
        const todayWeekIdx = () => (new Date().getDay() + 6) % 7;

        function printText(title, text) {
          const frame = document.createElement('iframe');
          frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
          document.body.appendChild(frame);
          const doc = frame.contentWindow.document;
          doc.open();
          doc.write(
            `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>` +
            `<style>body{font-family:Georgia,'Times New Roman',serif;font-size:12pt;line-height:1.5;margin:22mm 20mm;color:#000;white-space:pre-wrap}</style>` +
            `</head><body>${escapeHtml(text)}</body></html>`
          );
          doc.close();
          setTimeout(() => {
            try { frame.contentWindow.focus(); frame.contentWindow.print(); } catch (_) {}
            setTimeout(() => frame.remove(), 2000);
          }, 300);
        }

        {
          const summaryEl = gid('learn-summary');
          const untaggedEl = gid('learn-untagged');
          const chipsEl = gid('learn-phrase-chips');
          const customInput = gid('learn-custom-phrase');
          const datalist = gid('phrase-list');
          let lastReco = '';

          function findUntagged() {
            const arr = Array.isArray(state.proSales) ? state.proSales : [];
            for (let i = arr.length - 1; i >= 0; i--) {
              if (!String(arr[i].phrase || '').trim() && Number(arr[i].usd) > 0) return arr[i];
            }
            return null;
          }

          function tagLatest(phrase) {
            const clean = String(phrase || '').trim();
            if (!clean) { toast('Escriba o elija una frase primero.', 'warn'); return; }
            const target = findUntagged();
            if (!target) { toast('No hay ventas sin frase. Registre una venta y vuelva aquí.', 'warn'); return; }
            target.phrase = clean;
            saveState();
            customInput.value = '';
            playTone(860, 0.09);
            toast(`Frase guardada para la venta de <strong>${escapeHtml(fmtBoth(target.usd))}</strong>. Jarvis aprendió.`, 'money');
            renderAllModules();
          }

          function renderLearning() {
            const st = learnStats();
            const lines = [];
            let reco = '';
            if (st.total === 0) {
              lines.push('Aún no hay ventas registradas. Registre ventas en DINERO PRO (escriba la frase que cerró) y Jarvis le dirá qué precio y qué frase funcionan.');
            } else {
              lines.push(`JARVIS aprende de ${st.total} VENTA(S) · ${st.tagged} Con frase`);
              const topP = st.prices[0];
              const topPh = st.phrases[0];
              if (topPh) {
                lines.push(`• Frase ganadora: "${topPh.key}" → ${topPh.n} venta(s) · ${fmtBoth(topPh.total)}`);
                if (st.phrases[1]) lines.push(`• 2.ª Frase: "${st.phrases[1].key}" → ${st.phrases[1].n} venta(s)`);
              } else {
                lines.push('• FRASE GANADORA: todavía no hay frases. Escriba la frase en DINERO PRO o etiquete sus ventas abajo.');
              }
              lines.push(`• Precio ganador: ${fmtBoth(topP.key)} → ${topP.n} venta(s) · ${fmtBoth(topP.total)}`);
              if (st.prices[1]) lines.push(`• 2.º Precio: ${fmtBoth(st.prices[1].key)} → ${st.prices[1].n} venta(s)`);
              const combo = st.combos[0];
              if (combo) lines.push(`• Combo que más cierra: "${combo.phrase}" a ${fmtBoth(combo.price)} (${combo.n} venta/s)`);
              reco = topPh
                ? `RECOMENDACIÓN: cotice a ${fmtBoth(combo ? combo.price : topP.key)} y diga: "${topPh.key}". Es lo que más le ha cerrado.`
                : `RECOMENDACIÓN: su precio que más cierra es ${fmtBoth(topP.key)}. Empiece a guardar la frase de cada cierre para afinarla.`;
              lines.push('');
              lines.push(reco);
            }
            lastReco = lines.join('\n');
            summaryEl.textContent = lastReco;

            const u = findUntagged();
            if (u) {
              const mins = Math.max(0, Math.round((Date.now() - u.ts) / 60000));
              const ago = mins < 60 ? `${mins} min` : mins < 1440 ? `${Math.round(mins / 60)} h` : `${Math.round(mins / 1440)} d`;
              untaggedEl.textContent = `Última venta sin frase: ${u.client || 'Cliente'} · ${fmtBoth(u.usd)} · hace ${ago}. Toque la frase que usó:`;
            } else {
              untaggedEl.textContent = 'Todas sus ventas ya tienen frase. Cuando registres otra, etiquétala aquí.';
            }

            if (!chipsEl.dataset.built) {
              chipsEl.dataset.built = '1';
              LEARN_PHRASES.forEach((ph) => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'btn-holo-giant secondary small';
                b.textContent = ph;
                b.addEventListener('click', () => tagLatest(ph));
                chipsEl.appendChild(b);
              });
            }

            const all = [...new Set([...LEARN_PHRASES, ...st.phrases.map((p) => p.key)])];
            datalist.innerHTML = '';
            all.forEach((ph) => {
              const o = document.createElement('option');
              o.value = ph;
              datalist.appendChild(o);
            });
          }
          renderers.push(renderLearning);

          gid('btn-learn-tag').addEventListener('click', () => tagLatest(customInput.value));
          gid('btn-learn-copy').addEventListener('click', (e) => copyTextSafe(lastReco, e.currentTarget));
          gid('btn-learn-ai').addEventListener('click', (e) => {
            const st = learnStats();
            if (st.total === 0) { toast('Registra al menos una venta para analizar.', 'warn'); return; }
            const data = {
              ventas: st.total,
              frases: st.phrases.slice(0, 6).map((p) => ({ frase: p.key, ventas: p.n, usd: p.total })),
              precios: st.prices.slice(0, 6).map((p) => ({ precio_usd: p.key, ventas: p.n, usd: p.total })),
            };
            runAiInto(
              e.currentTarget,
              'learn-ai-out',
              `Estos son mis datos reales de ventas cerradas (precio en USD y la frase que usé):\n${JSON.stringify(data)}\nDime: 1) qué frase y qué precio debo usar más, 2) qué debo probar la próxima semana, 3) un guión de 2 líneas para cotizar.`,
              COACH_SYSTEM
            );
          });
        }

        /* =========================================================
           14. Herramientas
        ========================================================= */

        /* --- 30. META 1 MILLÓN --- */
        {
          function renderMillion() {
            const t = millionTotals();
            const rate = state.exchangeRate;
            const pct = Math.min(100, (t.earned / t.goal) * 100);
            const pctTxt = pct < 1 ? pct.toFixed(2) : pct.toFixed(1);

            gid('mil-title').textContent = `META ${nf(t.goal)} Dólares / ${nf(t.goal * rate)} CÓRDOBAS`;
            gid('mil-fill').style.width = pct + '%';
            gid('mil-bar').setAttribute('aria-valuenow', String(Math.round(pct)));
            gid('mil-text').textContent = `${fmtMoney(t.earned)} / ${fmtMoney(t.goal)} · ${pctTxt}%`;
            gid('mil-have').textContent = fmtMoney(t.earned);
            gid('mil-left').textContent = fmtMoney(t.remaining);
            gid('mil-day').textContent = `${Math.min(t.idx + 1, MILLION_DAYS)} / ${MILLION_DAYS}`;
            gid('mil-today').textContent = fmtMoney(t.soldToday);
            gid('mil-per-day').textContent = fmtMoney(t.targetToday);
            gid('mil-per-week').textContent = fmtMoney(t.targetToday * 7);
            gid('mil-per-month').textContent = fmtMoney(t.targetToday * 30);

            const out = gid('mil-recover');
            const lines = [];
            let warn = false;
            if (t.over) {
              lines.push('EL RETO DE 365 DÍAS TERMINÓ. Reinicia el reto abajo para empezar otra vuelta.');
            }
            if (t.yesterday && t.yesterday.shortfall > 0.5) {
              const y = t.yesterday;
              warn = true;
              lines.push(`Ayer vendió ${fmtBoth(y.sold)} Y la meta era ${fmtBoth(y.target)}.`);
              lines.push(`Le faltaron ${fmtBoth(y.shortfall)}.`);
              lines.push(`La meta de hoy subió sola de ${fmtBoth(y.target)} A ${fmtBoth(t.targetToday)}.`);
              lines.push(`Hoy toca recuperar ${fmtBoth(y.shortfall)} (repartido en los ${t.daysLeft} días que quedan).`);
              lines.push(`Para ponerte al día HOY MISMO, vende ${fmtBoth(y.target + y.shortfall)}.`);
            } else if (t.yesterday) {
              lines.push(`AYER CUMPLISTE: vendió ${fmtBoth(t.yesterday.sold)} con meta de ${fmtBoth(t.yesterday.target)}.`);
              lines.push(`Meta de hoy: ${fmtBoth(t.targetToday)}.`);
            } else {
              lines.push(`PRIMER DÍA DEL RETO. Meta de hoy: ${fmtBoth(t.targetToday)}.`);
              lines.push('Si un día vende menos, mañana la meta sube sola y le dirá cuánto toca recuperar.');
            }
            const leftToday = Math.max(0, t.targetToday - t.soldToday);
            if (leftToday <= 0.5 && t.targetToday > 0) {
              lines.push(`Hoy: meta cumplida (${fmtBoth(t.soldToday)}).`);
            } else {
              lines.push(`Hoy lleva ${fmtBoth(t.soldToday)} · Le faltan ${fmtBoth(leftToday)}.`);
            }
            out.textContent = lines.join('\n');
            out.classList.toggle('warn', warn);
            out.classList.toggle('ok', !warn);

            const startTxt = new Date(M.startDay).toLocaleDateString('es-NI');
            gid('mil-note').textContent =
              `Cuenta ventas brutas desde ${startTxt}: Dinero Pro, +VENTA, Ventas, Cobros, +DINERO y los ingresos que sumes aquí. ` +
              `Las ventas anteriores al reto no cuentan: use LLEVO DE ANTES.`;
          }
          renderers.push(renderMillion);

          gid('mil-opening').value = String(M.opening || 0);

          gid('btn-mil-add').addEventListener('click', () => {
            const input = gid('mil-add-amt');
            const v = Number(input.value);
            if (!Number.isFinite(v) || v <= 0) { toast('Escriba un monto en dólares.', 'warn'); return; }
            addLedger(v, 'manual');
            announceEarning(v);
            input.value = '';
            spawnShockwave();
            renderAllModules();
          });

          gid('btn-mil-opening').addEventListener('click', () => {
            const v = Number(gid('mil-opening').value);
            if (!Number.isFinite(v) || v < 0) { toast('Monto inválido.', 'warn'); return; }
            M.opening = v;
            saveM();
            playTone(800, 0.08);
            renderAllModules();
          });

          gid('btn-mil-reset').addEventListener('click', () => {
            if (!window.confirm('¿Reiniciar el reto de 365 días desde hoy? Se borra el avance acumulado del millón (sus ventas y demás módulos NO se borran).')) return;
            M = freshMillion();
            saveM();
            gid('mil-opening').value = '0';
            playTone(640, 0.1);
            renderAllModules();
          });
        }

        /* --- 31. PLAN DE 12 MESES --- */
        {
          const STORE_USD = 350;
          const MINI_USD = 40;
          const OTHER_PCT = 0.10;

          function buildPlan(g, extra) {
            const rows = [];
            let cum = 0;
            let active = 0;
            for (let m = 1; m <= 12; m++) {
              let tiendas = m === 1 ? 5 : m === 2 ? 10 : m === 3 ? 20 : Math.round(20 * Math.pow(g, m - 3));
              const mini = m < 3 ? 0 : m === 3 ? 5 : Math.round(5 * Math.pow(g, m - 3));
              if (m === 12) tiendas += extra;
              active += mini;
              const tiendasUsd = tiendas * STORE_USD;
              const miniUsd = active * MINI_USD;
              const otrosUsd = Math.round(tiendasUsd * OTHER_PCT);
              const total = tiendasUsd + miniUsd + otrosUsd;
              cum += total;
              rows.push({ m, tiendas, mini, active, tiendasUsd, miniUsd, otrosUsd, total, cum });
            }
            return rows;
          }

          function computePlan() {
            let lo = 1;
            let hi = 4;
            for (let i = 0; i < 60; i++) {
              const mid = (lo + hi) / 2;
              if (buildPlan(mid, 0)[11].cum < MILLION_GOAL_USD) lo = mid; else hi = mid;
            }
            let extra = 0;
            let rows = buildPlan(hi, 0);
            while (rows[11].cum < MILLION_GOAL_USD && extra < 500) {
              extra += 1;
              rows = buildPlan(hi, extra);
            }
            return rows;
          }

          const PLAN = computePlan();
          let planText = '';
          let planCsv = '';

          function realForMonth(m) {
            const a = M.startDay + Math.round((m - 1) * 30.4167) * 86400000;
            const b = M.startDay + Math.round(m * 30.4167) * 86400000;
            return M.ledger.reduce((acc, e) => (e.ts >= a && e.ts < b ? acc + e.usd : acc), 0);
          }

          function renderPlan() {
            const t = millionTotals();
            const curMonth = Math.min(12, Math.floor(t.idx / 30.4167) + 1);
            const table = gid('plan-table');
            let html = '<thead><tr><th>Mes</th><th>Tiendas</th><th>Mini nuevos</th><th>Mini activos</th><th>Ingreso mes</th><th>Acumulado</th><th>Tiendas/día</th><th>Real</th></tr></thead><tbody>';
            const txt = ['PLAN DE 12 MESES AL MILLÓN (meta ' + fmtBoth(MILLION_GOAL_USD) + ')'];
            const csv = ['mes,tiendas,mini_nuevos,mini_activos,ingreso_mes_usd,acumulado_usd,tiendas_por_dia'];
            PLAN.forEach((r) => {
              const real = r.m <= curMonth ? fmtMoney(realForMonth(r.m)) : '—';
              html += `<tr class="${r.m === curMonth && !t.over ? 'now' : ''}"><td>MES ${r.m}</td><td>${r.tiendas}</td><td>${r.mini}</td><td>${r.active}</td><td>${fmtMoney(r.total)}</td><td>${fmtMoney(r.cum)}</td><td>${(r.tiendas / 30).toFixed(1)}</td><td>${real}</td></tr>`;
              txt.push(`Mes ${r.m}: ${r.tiendas} tiendas${r.mini ? ` + ${r.mini} Mini-Jarvis nuevos (${r.active} activos)` : ''} → ${fmtBoth(r.total)} · acumulado ${fmtBoth(r.cum)}`);
              csv.push([r.m, r.tiendas, r.mini, r.active, r.total, r.cum, (r.tiendas / 30).toFixed(1)].join(','));
            });
            const last = PLAN[11];
            html += `<tr class="total"><td>Total</td><td>${PLAN.reduce((a, r) => a + r.tiendas, 0)}</td><td>${PLAN.reduce((a, r) => a + r.mini, 0)}</td><td>${last.active}</td><td>—</td><td>${fmtMoney(last.cum)}</td><td>—</td><td>${fmtMoney(t.earned)}</td></tr></tbody>`;
            table.innerHTML = html;

            const note =
              `SUPUESTOS: tienda ${fmtBoth(STORE_USD)} · Mini-Jarvis ${fmtBoth(MINI_USD)}/mes sin cancelaciones · otros negocios (videos, cursos, plantillas) = +10% sobre tiendas.\n` +
              `LA MATEMÁTICA SIN ADORNOS: para cerrar el año en ${fmtBoth(MILLION_GOAL_USD)}, el mes 12 exige ${last.tiendas} tiendas (${(last.tiendas / 30).toFixed(1)} por día) y ${last.active} Mini-Jarvis activos. ` +
              `Eso no se logra solo: por eso existe el MODO ESCALA (vendedores y equipo en Matagalpa y Estelí). El plan es una ruta de cálculo, no una promesa.`;
            gid('plan-note').textContent = note;
            txt.push('', note);
            planText = txt.join('\n');
            planCsv = csv.join('\n');
          }
          renderers.push(renderPlan);

          gid('btn-plan-copy').addEventListener('click', (e) => copyTextSafe(planText, e.currentTarget));
          gid('btn-plan-dl').addEventListener('click', () => {
            downloadBlob(new Blob(['\ufeff' + planCsv], { type: 'text/csv;charset=utf-8' }), 'plan-12-meses-jarvis.csv');
          });
        }

        /* --- 32. CALCULADORA MILLONARIA --- */
        {
          const storeInput = gid('calc-store-price');
          const miniPrice = gid('calc-mini-price');
          const miniGoal = gid('calc-mini-goal');

          function renderCalc() {
            const t = millionTotals();
            const price = Math.max(1, Number(storeInput.value) || 350);
            const need = Math.ceil(t.remaining / price);
            const perDay = Math.ceil(need / t.daysLeft);
            const doneEq = Math.floor(t.earned / price);
            gid('calc-store-out').textContent =
              `Tienda de ${fmtBoth(price)}.\n` +
              `Lleva ${nf(doneEq)} tienda(s) equivalente(s) (${fmtBoth(t.earned)}).\n` +
              `FALTAN ${nf(need)} TIENDAS para el millón.\n` +
              `Son ${nf(perDay)} por día durante ${t.daysLeft} días.`;

            const mp = Math.max(1, Number(miniPrice.value) || 40);
            const mg = Math.max(1, Number(miniGoal.value) || 10000);
            const clients = Math.ceil(mg / mp);
            const yearClients = Math.ceil(MILLION_GOAL_USD / (mp * 12));
            gid('calc-mini-out').textContent =
              `Mini-Jarvis a ${fmtBoth(mp)} al mes.\n` +
              `Para ganar ${fmtBoth(mg)} AL MES necesita ${nf(clients)} CLIENTES.\n` +
              `Eso es ${fmtBoth(mg * 12)} al año de ingreso recurrente (necesita un soporte mínimo, no es 100% sin trabajo).\n` +
              `Con 5 clientes nuevos por semana llegas en ${nf(Math.ceil(clients / 5))} semanas.\n` +
              `Solo con Mini-Jarvis, el millón al año pide ${nf(yearClients)} clientes activos.`;
          }
          renderers.push(renderCalc);
          [storeInput, miniPrice, miniGoal].forEach((inp) => inp.addEventListener('input', renderCalc));
        }

        /* --- 33. MODO ESCALA --- */
        {
          let stage = 1;
          const commInput = gid('esc-comm');
          const quotaInput = gid('esc-quota');
          const candName = gid('esc-cand-name');
          const candCity = gid('esc-city');
          const candPhone = gid('esc-cand-phone');
          let scriptText = '';

          function payNumbers() {
            const comm = clamp(Number(commInput.value) || 20, 1, 60);
            const quota = Math.max(1, Number(quotaInput.value) || 8);
            const perStore = (350 * comm) / 100;
            const sellerMonth = perStore * quota;
            return { comm, quota, perStore, sellerMonth };
          }

          function renderEscala() {
            document.querySelectorAll('[data-esc]').forEach((b) => {
              b.classList.toggle('active', Number(b.getAttribute('data-esc')) === stage);
            });
            const p = payNumbers();
            const plan = {
              1:
                `Etapa 1 · solo (usted)\n` +
                `• Usted vende, cotiza y entrega. Use Aprendizaje para descubrir su frase y su precio ganadores.\n` +
                `• Meta de salida: cerrar sus primeras 10 tiendas con el mismo guión antes de contratar.\n` +
                `• Cuando cierres ${p.quota * 3} tiendas al mes, pasa a la Etapa 2.\n` +
                `• Todo lo que repite (cotizar, contrato, videos) ya está en Jarvis: eso es lo que va a enseñar.`,
              2:
                `Etapa 2 · 3 vendedores (matagalpa)\n` +
                `• Contrata 3 vendedores a comisión. Entrénalos con el módulo EQUIPO (mismos guiones tuyos).\n` +
                `• Cada uno prospecta farmacias, tiendas y boutiques de su zona; usted hace la demo final y entrega.\n` +
                `• Reunión corta cada lunes: números de la semana, qué frase cerró, qué falló.\n` +
                `• Meta del equipo: ${p.quota * 3} tiendas al mes = ${fmtBoth(p.quota * 3 * 350)} en ventas.`,
              3:
                `Etapa 3 · equipo en matagalpa y estelí\n` +
                `• 1 líder por ciudad + 3 vendedores cada uno (3 líderes y 9 vendedores).\n` +
                `• Usted deja de vender de uno en uno: diriges, revisas números y cierras clientes grandes.\n` +
                `• Cada ciudad tiene su meta mensual y su grupo de WhatsApp; el líder entrena con el manual del módulo EQUIPO.\n` +
                `• Meta del equipo: ${p.quota * 9} tiendas al mes = ${fmtBoth(p.quota * 9 * 350)} en ventas.`,
            };
            gid('esc-plan').textContent = plan[stage];

            const s2 = { sales: p.quota * 3 * 350, comm: p.sellerMonth * 3 };
            const s3sales = p.quota * 9 * 350;
            const leaderBase = 0.05 * (p.quota * 3 * 350) + 100;
            const s3 = { sales: s3sales, comm: p.sellerMonth * 9, leaders: leaderBase * 3 };
            gid('esc-pay').textContent =
              `Pago por tienda vendida: ${p.comm}% = ${fmtBoth(p.perStore)}.\n` +
              `PAGO POR MINI-JARVIS: 30% del primer mes (${fmtBoth(12)}) + 10% mensual mientras el cliente siga (${fmtBoth(4)}/mes).\n` +
              `Un vendedor que cierra ${p.quota} tiendas al mes gana ${fmtBoth(p.sellerMonth)}.\n\n` +
              `ETAPA 2 (3 vendedores): ventas ${fmtBoth(s2.sales)} · comisiones ${fmtBoth(s2.comm)} · le quedan ${fmtBoth(s2.sales - s2.comm)}.\n` +
              `ETAPA 3 (9 vendedores + 3 líderes): ventas ${fmtBoth(s3.sales)} · comisiones ${fmtBoth(s3.comm)} · líderes ${fmtBoth(s3.leaders)} (5% de su ciudad + ${fmtBoth(100)} si cumplen la meta) · le quedan ${fmtBoth(s3.sales - s3.comm - s3.leaders)}.\n` +
              `Son cifras de ejemplo: ajusta el % y la cuota arriba.`;

            const name = candName.value.trim() || '[Nombre]';
            const city = candCity.value || 'Matagalpa';
            scriptText =
              `Hola ${name}, le saluda [su nombre] de Soluciones Digitales J.A.R.V.I.S. en Matagalpa.\n` +
              `Estoy armando mi equipo de vendedores en ${city} para vender Tiendas Online a farmacias, tiendas y boutiques.\n` +
              `Lo que ofrezco:\n` +
              `• Gana ${p.comm}% por cada tienda que venda: ${fmtBoth(p.perStore)} por cada tienda de ${fmtBoth(350)}.\n` +
              `• Si vende ${p.quota} al mes gana ${fmtBoth(p.sellerMonth)}.\n` +
              `• Sin horario fijo: trabaja desde su celular, yo le entreno y le doy los guiones, la demo y los videos.\n` +
              `• Yo hago la entrega; usted solo consigue al cliente.\n` +
              `¿Le interesa una reunión de 10 minutos esta semana? Escríbame al ${MY_WA_DISPLAY}.\n\n` +
              `Preguntas para la entrevista:\n` +
              `1) ¿Ha vendido antes? ¿Qué vendía?\n` +
              `2) ¿Conoce dueños de negocios en ${city}? Dígame 5 nombres de negocios.\n` +
              `3) ¿Cuántas horas a la semana puede dedicar?\n` +
              `4) ¿Cómo respondería si un cliente le dice "está caro"?\n` +
              `5) ¿Puede empezar su entrenamiento esta semana?`;
            gid('esc-script').textContent = scriptText;
            gid('btn-esc-wa').href = waHrefFor(candPhone.value, scriptText.split('\n\nPREGUNTAS')[0]);
          }
          renderers.push(renderEscala);

          document.querySelectorAll('[data-esc]').forEach((b) => {
            b.addEventListener('click', () => {
              stage = Number(b.getAttribute('data-esc')) || 1;
              playTone(720, 0.06);
              renderEscala();
            });
          });
          [commInput, quotaInput, candName, candPhone].forEach((i) => i.addEventListener('input', renderEscala));
          candCity.addEventListener('change', renderEscala);
          gid('btn-esc-copy').addEventListener('click', (e) => copyTextSafe(scriptText, e.currentTarget));
        }

        /* --- 34. MODO INVERSIÓN --- */
        {
          function renderInversion() {
            const total = M.ledger.reduce((a, e) => a + e.usd, 0);
            gid('inv-t-invest').textContent = fmtMoney(total * 0.4);
            gid('inv-t-live').textContent = fmtMoney(total * 0.3);
            gid('inv-t-ads').textContent = fmtMoney(total * 0.3);
            const last = M.lastEarn;
            const box = gid('inv-last');
            if (last && last.usd > 0) {
              box.textContent =
                `Última ganancia: ${money2(last.usd)}\n` +
                `Guarde 40% para invertir (${money2(last.usd * 0.4)}), 30% para vivir (${money2(last.usd * 0.3)}), 30% para reinvertir en anuncios (${money2(last.usd * 0.3)}).`;
            } else {
              box.textContent = 'Cada vez que ganes, Jarvis le dirá cómo repartirlo: 40% invertir · 30% vivir · 30% anuncios.';
            }
          }
          renderers.push(renderInversion);

          gid('btn-inv-test').addEventListener('click', () => {
            const v = Number(gid('inv-test').value);
            if (!Number.isFinite(v) || v <= 0) { toast('Escriba un monto en dólares.', 'warn'); return; }
            const msg = 'Guarde 40% para invertir, 30% para vivir, 30% para reinvertir en anuncios.';
            toast(
              `<strong>${escapeHtml(money2(v))}</strong> (simulación)<br>${escapeHtml(msg)}<br>` +
              `INVERTIR ${escapeHtml(money2(v * 0.4))}<br>VIVIR ${escapeHtml(money2(v * 0.3))}<br>ANUNCIOS ${escapeHtml(money2(v * 0.3))}`,
              'money',
              9000
            );
            speakText(msg);
          });
        }

        /* --- 35. 5 NEGOCIOS MILLONARIOS --- */
        {
          const PROD_KEY = 'jarvis_prod_v1';
          const prices = Object.assign({ tiendas: 350, mini: 40, videos: 50, cursos: 35, plantillas: 9 }, loadJSON(PROD_KEY, {}));

          const BIZ = [
            {
              key: 'tiendas', name: '1 · Tiendas online', unit: 'tienda', recurring: false,
              what: 'Tienda online completa con catálogo, categorías y botón de pedidos directo a WhatsApp, lista en 5 días.',
              pitch: (p) =>
                `Hola, le saluda [su nombre] de Soluciones Digitales J.A.R.V.I.S. en Matagalpa.\n` +
                `Armo su Tienda Online completa (catálogo, categorías y botón de pedidos directo a su WhatsApp) por ${fmtBoth(p)}, lista en 5 días hábiles.\n` +
                `Paga 50% al iniciar y 50% cuando la vea funcionando, con 30 días de garantía.\n` +
                `¿Le muestro una demo de 5 minutos hoy? Escríbame al ${MY_WA_DISPLAY}.`,
            },
            {
              key: 'mini', name: '2 · MINI-JARVIS', unit: 'cliente', recurring: true,
              what: 'Asistente de negocio en el celular: recuerda cobros pendientes, arma el reporte del día, deja mensajes de WhatsApp listos y avisa cuánto falta para la meta.',
              pitch: (p) =>
                `Hola, ¿cuántas veces al día se le olvida cobrar o no sabe cuánto ganó?\n` +
                `Mini-Jarvis es su asistente de negocio en el celular: le recuerda los cobros pendientes, le arma el reporte del día y le deja mensajes de WhatsApp listos para enviar.\n` +
                `Cuesta ${fmtBoth(p)} al mes, sin contrato largo.\n` +
                `Escríbame al ${MY_WA_DISPLAY} y se lo activo hoy.`,
            },
            {
              key: 'videos', name: '3 · Videos para negocios', unit: 'video', recurring: false,
              what: 'Videos cortos para TikTok, Instagram y Facebook de cada negocio: guión, caption y hashtags de Matagalpa.',
              pitch: (p) =>
                `Hola, ¿su negocio ya vende con videos? Hoy es lo que más ve la gente en Matagalpa.\n` +
                `Le hago un video corto listo para TikTok, Instagram y Facebook, con guión, caption y hashtags de Matagalpa por ${fmtBoth(p)}.\n` +
                `Si se anima con 4 videos al mes le hago ${fmtBoth(p * 4 * 0.8)} (20% menos).\n` +
                `Escríbame al ${MY_WA_DISPLAY} y empezamos esta semana.`,
            },
            {
              key: 'cursos', name: '4 · Cursos de ventas', unit: 'alumno', recurring: false,
              what: 'Curso "Vende por WhatsApp": saludo, pitch, precios, objeciones, cierre y seguimiento con los mismos guiones que funcionan.',
              pitch: (p) =>
                `¿Quiere vender más por WhatsApp aunque nunca hayas vendido?\n` +
                `El curso "Vende por WhatsApp" le enseña, paso a paso, el saludo, cómo presentar el precio, qué responder cuando dicen "está caro" y cómo cerrar. Son los mismos guiones que uso yo.\n` +
                `Inversión: ${fmtBoth(p)}.\n` +
                `Reserva su cupo al ${MY_WA_DISPLAY}.`,
            },
            {
              key: 'plantillas', name: '5 · Plantillas', unit: 'pack', recurring: false,
              what: 'Pack de plantillas para redes: Oferta, Nuevo cliente, Testimonio, Antes y Después y Promo del mes, listas para copiar.',
              pitch: (p) =>
                `¿Pierdes tiempo pensando qué publicar?\n` +
                `Le vendo un pack de plantillas listas para copiar: Oferta, Nuevo cliente, Testimonio, Antes y Después y Promo del mes, con hashtags de Matagalpa.\n` +
                `Precio: ${fmtBoth(p)}.\n` +
                `Pídelo al ${MY_WA_DISPLAY}.`,
            },
          ];

          const list = gid('biz-list');
          const refs = {};

          function bizLines(b) {
            const p = Math.max(0.5, Number(prices[b.key]) || 1);
            const n = Math.ceil(10000 / p);
            return b.recurring
              ? `Para ganar ${fmtBoth(10000)} al mes necesita ${nf(n)} ${b.unit}s activos.`
              : `Para facturar ${fmtBoth(10000)} al mes necesita vender ${nf(n)} ${b.unit}(s).`;
          }

          function updateBiz() {
            BIZ.forEach((b) => {
              const r = refs[b.key];
              const p = Math.max(0.5, Number(prices[b.key]) || 1);
              r.price.textContent = `${fmtBoth(p)}${b.recurring ? ' / mes' : ''}`;
              r.calc.textContent = bizLines(b);
              r.pitch.textContent = b.pitch(p);
              r.wa.href = buildWaHref(MY_WA_RAW, b.pitch(p));
            });
          }

          BIZ.forEach((b) => {
            const d = document.createElement('details');
            d.className = 'holo-list-item';
            d.innerHTML = `
              <summary class="holo-list-top" style="cursor:pointer;">
                <span>${escapeHtml(b.name)}</span>
                <span class="holo-list-sub" data-r="price"></span>
              </summary>
              <div class="holo-note">${escapeHtml(b.what)}</div>
              <div class="holo-stat-label">PRECIO EN DÓLARES (EDITABLE)${b.recurring ? ' · Por mes' : ''}</div>
              <input class="holo-input" type="number" min="1" step="1" value="${prices[b.key]}" data-r="input" aria-label="Precio de ${escapeHtml(b.name)} en dólares" />
              <div class="holo-output ok" data-r="calc"></div>
              <div class="holo-sub-title">Guión</div>
              <div class="holo-output" data-r="pitch"></div>
              <div class="holo-grid-2">
                <button class="btn-holo-giant secondary" type="button" data-r="copy">Copiar guión</button>
                <a class="btn-holo-giant" data-r="wa" href="https://wa.me/50586288595" target="_blank" rel="noopener noreferrer">Enviar whatsapp</a>
              </div>`;
            list.appendChild(d);
            refs[b.key] = {
              price: d.querySelector('[data-r="price"]'),
              input: d.querySelector('[data-r="input"]'),
              calc: d.querySelector('[data-r="calc"]'),
              pitch: d.querySelector('[data-r="pitch"]'),
              wa: d.querySelector('[data-r="wa"]'),
            };
            refs[b.key].input.addEventListener('input', () => {
              prices[b.key] = Math.max(0.5, Number(refs[b.key].input.value) || 1);
              saveJSON(PROD_KEY, prices);
              updateBiz();
            });
            d.querySelector('[data-r="copy"]').addEventListener('click', (e) => {
              copyTextSafe(refs[b.key].pitch.textContent, e.currentTarget);
            });
          });

          // los otros módulos leen estos precios
          hooks.bizPrice = (key) => Number(prices[key]) || 0;
          renderers.push(updateBiz);
        }

        /* --- 36. DISCIPLINA 6AM --- */
        {
          const TASKS_KEY = 'jarvis_disc_tasks_v1';
          const taskBox = gid('dis-tasks');
          let allDoneAnnounced = false;

          function buildScold(t) {
            if (!t.yesterday) {
              return `Buenos días. Hoy empieza el reto del millón. Meta de hoy: ${fmtBoth(t.targetToday)}. Sin excusas.`;
            }
            const y = t.yesterday;
            if (y.shortfall <= 0.5) {
              return `Buenos días. Ayer cumplió: vendió ${fmtBoth(y.sold)} con meta de ${fmtBoth(y.target)}. No se relaje, hoy la meta es ${fmtBoth(t.targetToday)}.`;
            }
            const pct = y.target > 0 ? Math.round((y.sold / y.target) * 100) : 0;
            return `Ayer NO cumplió la meta. Vendió ${fmtBoth(y.sold)} de ${fmtBoth(y.target)} (${pct}%). Le faltaron ${fmtBoth(y.shortfall)}. ` +
              `Un millón no se gana con días a medias. Hoy la meta sube a ${fmtBoth(t.targetToday)}. Se levanta y empieza hoy mismo.`;
          }

          function buildSpokenScold(t) {
            if (!t.yesterday) return `Buenos días. Hoy empieza el reto del millón. La meta de hoy es ${speechMoney(t.targetToday)}. Sin excusas.`;
            const y = t.yesterday;
            if (y.shortfall <= 0.5) return `Buenos días. Ayer cumplió su meta. Hoy la meta es ${speechMoney(t.targetToday)}. No se relaje.`;
            return `Ayer no cumplió la meta. Vendió ${speechMoney(y.sold)}. Le faltaron ${speechMoney(y.shortfall)}. Un millón no se gana con días a medias. Hoy la meta sube a ${speechMoney(t.targetToday)}. Se levanta y empieza hoy mismo.`;
          }

          function buildTaskTexts(t) {
            const stores = Math.max(1, Math.ceil(t.targetToday / 350));
            const contacts = Math.ceil(stores / 0.2);
            const pending = memories.filter((m) => !m.done).length;
            const w = WEEK_PLAN[todayWeekIdx()];
            return [
              `VENDER: cerrar ${stores} tienda(s) hoy para llegar a la meta de ${fmtBoth(t.targetToday)}.`,
              `PROSPECTAR: escribir a ${contacts} negocios por WhatsApp (calcule que 1 de cada 5 cierra). Empiece por Matagalpa.`,
              `CONTENIDO Y COBROS: publicar el contenido de hoy (${w.d}: ${w.kind}) y cobrar ${pending} pendiente(s).`,
            ];
          }

          function loadTaskState() {
            const s = loadJSON(TASKS_KEY, null);
            const day = localDayKey();
            if (!s || s.day !== day || !Array.isArray(s.done)) return { day, done: [false, false, false] };
            return s;
          }

          function renderDisciplina() {
            const t = millionTotals();
            const scold = gid('dis-scold');
            scold.textContent = buildScold(t);
            const warn = !!(t.yesterday && t.yesterday.shortfall > 0.5);
            scold.classList.toggle('warn', warn);
            scold.classList.toggle('ok', !warn);

            const ts = loadTaskState();
            const texts = buildTaskTexts(t);
            taskBox.innerHTML = '';
            texts.forEach((txt, i) => {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'task-row' + (ts.done[i] ? ' done' : '');
              b.innerHTML = `<span class="box">${ts.done[i] ? '✓' : ''}</span><span>${escapeHtml(txt)}</span>`;
              b.addEventListener('click', () => {
                const cur = loadTaskState();
                cur.done[i] = !cur.done[i];
                saveJSON(TASKS_KEY, cur);
                playTone(cur.done[i] ? 880 : 600, 0.08);
                renderDisciplina();
                if (cur.done.every(Boolean) && !allDoneAnnounced) {
                  allDoneAnnounced = true;
                  toast('<strong>Misión del día cumplida</strong><br>Las 3 tareas están listas. Así se llega al millón.', 'money');
                  speakText('Misión del día cumplida.');
                }
                if (!cur.done.every(Boolean)) allDoneAnnounced = false;
              });
              taskBox.appendChild(b);
            });
          }
          renderers.push(renderDisciplina);

          function disciplineHtml(t) {
            const texts = buildTaskTexts(t);
            return `
              <div class="holo-output warn" style="max-height:none;">${escapeHtml(buildScold(t))}</div>
              <div class="holo-sub-title">Las 3 tareas más importantes de hoy</div>
              <div class="holo-output" style="max-height:none;">${texts.map((x, i) => `${i + 1}. ${escapeHtml(x)}`).join('\n\n')}</div>
              <button class="modal-btn primary" id="dis-modal-listen" type="button">Escuchar a JARVIS</button>`;
          }

          function showDisciplineModal(autoSpeak) {
            const t = millionTotals();
            openModal('Disciplina 6am', disciplineHtml(t), () => {
              const b = document.getElementById('dis-modal-listen');
              if (b) b.addEventListener('click', () => speakText(buildSpokenScold(t) + ' ' + buildTaskTexts(t).map((x, i) => `Tarea ${i + 1}. ${x}`).join(' ').replace(/\$/g, '')));
            });
            if (autoSpeak) speakText(buildSpokenScold(t));
          }

          gid('btn-dis-listen').addEventListener('click', () => {
            const t = millionTotals();
            const ok = speakText(buildSpokenScold(t));
            if (!ok) toast('La voz está apagada (AUDIO OFF) o su navegador no la soporta.', 'warn');
          });
          gid('btn-dis-open').addEventListener('click', () => showDisciplineModal(true));

          hooks.disciplina = () => showDisciplineModal(true);
        }

        /* =========================================================
           15. Herramientas
        ========================================================= */
        {
          const f = {
            client: gid('cf-client'), id: gid('cf-id'), biz: gid('cf-biz'), phone: gid('cf-phone'),
            addr: gid('cf-addr'), provider: gid('cf-provider'), price: gid('cf-price'),
            lawyerName: gid('cf-lawyer-name'), lawyerPhone: gid('cf-lawyer-phone'),
          };
          const outEl = gid('cf-output');
          let contractText = '';

          function dual(usd) {
            const c = `$${nf(usd)}`;
            const d = `$${Number(usd).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
            return `${d} USD`;
          }

          function buildFullContract() {
            const blank = (v, ph) => (v && v.trim() ? v.trim() : ph);
            const client = blank(f.client.value, '____________________');
            const cid = blank(f.id.value, '____________________');
            const biz = blank(f.biz.value, '____________________');
            const phone = blank(f.phone.value, '____________________');
            const addr = blank(f.addr.value, '____________________');
            const provider = blank(f.provider.value, 'Soluciones Digitales J.A.R.V.I.S.');
            const price = Math.max(1, Number(f.price.value) || 350);
            const half = price / 2;
            const maint = 40;
            const rate = state.exchangeRate;
            const fecha = new Date().toLocaleDateString('es-NI', { day: 'numeric', month: 'long', year: 'numeric' });

            return [
              'Contrato de prestación de servicios de desarrollo de tienda online',
              `Matagalpa, Nicaragua, ${fecha}.`,
              '',
              'PARTES',
              `El proveedor: ${provider}, con contacto y WhatsApp ${MY_WA_DISPLAY}, en adelante "EL PROVEEDOR".`,
              `El cliente: ${client}, con cédula de identidad No. ${cid}, propietario(a) o representante del negocio "${biz}", con domicilio en ${addr} y teléfono ${phone}, en adelante "EL CLIENTE".`,
              '',
              'Ambas partes, con capacidad legal para contratar, acuerdan celebrar este contrato bajo las siguientes cláusulas:',
              '',
              'Cláusula 1. objeto.',
              `EL PROVEEDOR desarrollará y entregará a EL CLIENTE una Tienda Online Completa para el negocio "${biz}", optimizada para teléfonos móviles, con catálogo de productos y pedidos directos a WhatsApp.`,
              '',
              'Cláusula 2. alcance y entregables.',
              'Incluye: (a) diseño adaptado a celular con el nombre y logotipo del negocio; (b) catálogo con categorías y hasta la cantidad de productos acordada por escrito; (c) botón de pedido por WhatsApp en cada producto y carrito que envía el pedido listo al WhatsApp de EL CLIENTE; (d) precios en dólares; (e) publicación del sitio; (f) una capacitación de hasta 30 minutos para que EL CLIENTE actualice sus productos. Todo lo que no esté descrito aquí se cotizará por separado.',
              '',
              'Cláusula 3. precio y forma de pago.',
              `El precio total es de ${dual(price)}. Se pagará así: 50% (${dual(half)}) al iniciar el trabajo y 50% (${dual(half)}) contra la entrega funcional de la tienda. Los montos son en dólares. Los pagos pueden hacerse en efectivo o transferencia, y EL PROVEEDOR entregará comprobante de cada pago.`,
              '',
              'Cláusula 4. plazo de entrega.',
              'El plazo máximo de entrega es de 5 días hábiles, contados desde que EL CLIENTE entregue el logotipo, la lista de productos con precios y fotos, y el primer pago. Los atrasos causados por la entrega tardía de materiales amplían el plazo en igual tiempo.',
              '',
              'Cláusula 5. obligaciones de el proveedor.',
              'Ejecutar el trabajo con profesionalismo, cumplir el plazo, mantener informado a EL CLIENTE por WhatsApp, corregir los errores técnicos dentro de la garantía y guardar reserva sobre la información del negocio.',
              '',
              'Cláusula 6. obligaciones de el cliente.',
              'Entregar a tiempo los materiales y la información veraz del negocio; responder y aprobar avances dentro de 48 horas; pagar en las fechas acordadas; y contar con el derecho de usar las marcas, fotos y textos que entregue.',
              '',
              'Cláusula 7. revisiones y aceptación.',
              'EL CLIENTE tiene derecho a dos (2) rondas de cambios menores sin costo. Si EL CLIENTE no hace observaciones dentro de 3 días hábiles después de la entrega, la tienda se entiende aceptada.',
              '',
              'Cláusula 8. garantía y soporte.',
              `EL PROVEEDOR ofrece 30 días de garantía técnica, sin costo, por errores de funcionamiento de lo entregado. Después de ese plazo, el mantenimiento mensual opcional (actualización de productos, soporte prioritario y respaldos) tiene un valor de ${dual(maint)} al mes.`,
              '',
              'Cláusula 9. dominio, hosting y servicios de terceros.',
              'Los costos de dominio, hosting y plataformas de terceros no están incluidos salvo que se acuerde por escrito. EL PROVEEDOR no responde por caídas o cambios de políticas de esos terceros.',
              '',
              'Cláusula 10. propiedad intelectual.',
              'Al recibir el pago total, EL CLIENTE será titular del contenido de su tienda (textos, fotos, marcas y catálogo) y tendrá derecho de uso del sitio entregado. EL PROVEEDOR conserva la propiedad de sus herramientas, plantillas y métodos, y podrá mostrar el trabajo como parte de su portafolio, salvo que EL CLIENTE se oponga por escrito.',
              '',
              'Cláusula 11. confidencialidad y datos personales.',
              'Las partes guardarán reserva de la información no pública que se compartan. EL PROVEEDOR no usará los datos de los clientes de EL CLIENTE para fines propios y cumplirá la legislación nicaragüense aplicable sobre protección de datos personales.',
              '',
              'Cláusula 12. limitación de responsabilidad.',
              'EL PROVEEDOR no garantiza un nivel de ventas determinado. Su responsabilidad total no superará el monto efectivamente pagado por EL CLIENTE bajo este contrato, salvo dolo o culpa grave.',
              '',
              'Cláusula 13. mora e incumplimiento de pago.',
              'Si EL CLIENTE no paga en la fecha acordada, EL PROVEEDOR podrá suspender el trabajo o el servicio hasta que se ponga al día, y podrá cobrar los intereses moratorios que permití la ley aplicable.',
              '',
              'Cláusula 14. cancelación y terminación.',
              'Cualquiera de las partes puede terminar el contrato por incumplimiento grave de la otra, avisando por escrito (WhatsApp es válido). Si EL CLIENTE cancela después de iniciado el trabajo, el primer pago no es reembolsable y cubre el trabajo ya realizado; si EL PROVEEDOR no entrega, devolverá lo recibido en proporción al trabajo no entregado.',
              '',
              'Cláusula 15. fuerza mayor.',
              'Ninguna parte responde por retrasos causados por hechos fuera de su control razonable (desastres naturales, cortes prolongados de energía o internet, disposiciones de autoridad).',
              '',
              'Cláusula 16. comunicaciones.',
              `Las partes aceptan el WhatsApp como medio válido de comunicación: EL PROVEEDOR al ${MY_WA_DISPLAY} y El cliente al ${phone}.`,
              '',
              'Cláusula 17. ley aplicable y solución de conflictos.',
              'Este contrato se rige por las leyes de la República de Nicaragua. Las partes intentarán resolver cualquier diferencia de buena fe y mediante diálogo o mediación; si no es posible, se someten a los tribunales competentes de la ciudad de Matagalpa.',
              '',
              'Cláusula 18. aceptación y firmas.',
              'Leído el contrato, y enteradas las partes de su contenido y alcance, lo aceptan y firman en dos ejemplares del mismo tenor, en el lugar y fecha indicados al inicio.',
              '',
              '',
              'El proveedor: ______________________          el cliente: ______________________',
              `${provider}                         ${client}`,
              `Tel: ${MY_WA_DISPLAY}                               Cédula: ${cid}`,
              '',
              'Anexo a. resumen de pagos',
              `• Precio total: ${dual(price)}`,
              `• Pago 1 (al iniciar, 50%): ${dual(half)}`,
              `• Pago 2 (contra entrega funcional, 50%): ${dual(half)}`,
              `• Mantenimiento mensual opcional: ${dual(maint)} al mes`,
            ].join('\n');
          }

          function renderContratoFull() {
            contractText = buildFullContract();
            outEl.textContent = contractText;
            const lawyerMsg =
              `Buen día${f.lawyerName.value.trim() ? ' ' + f.lawyerName.value.trim() : ''}. Le escribo de Soluciones Digitales J.A.R.V.I.S. (Matagalpa). ` +
              `Quisiera que revise un contrato de venta de tienda online por ${fmtBoth(Math.max(1, Number(f.price.value) || 350))}. ` +
              `Le envío el archivo en seguida. ¿Qué honorarios y tiempo tendría la revisión? Gracias.`;
            gid('btn-cf-wa-lawyer').href = waHrefFor(f.lawyerPhone.value, lawyerMsg);
            gid('cf-lawyer-check').textContent =
              'CHECKLIST PARA Su ABOGADO (pídele que revise estos puntos antes de firmar):\n' +
              '1. Identificación de las partes (cédula o RUC) y capacidad para contratar.\n' +
              '2. ¿Conviene autenticar las firmas ante notario?\n' +
              '3. Cláusula de pago, mora e intereses según la ley aplicable.\n' +
              '4. Propiedad intelectual: cesión del contenido al pagar el 100%.\n' +
              '5. Protección de datos personales de los clientes de la tienda.\n' +
              '6. Límite de responsabilidad y garantía de 30 días.\n' +
              '7. Terminación anticipada y devolución del anticipo.\n' +
              '8. Jurisdicción: tribunales de Matagalpa y mediación previa.\n' +
              '9. Impuestos aplicables y comprobante o factura que corresponda.\n' +
              'AVISO: este modelo es una guía general y no sustituye la asesoría de un abogado.';
          }
          renderers.push(renderContratoFull);

          Object.values(f).forEach((inp) => inp.addEventListener('input', renderContratoFull));
          gid('btn-cf-copy').addEventListener('click', (e) => copyTextSafe(contractText, e.currentTarget));
          gid('btn-cf-dl').addEventListener('click', () => {
            const who = slugify(f.client.value || f.biz.value, 'cliente');
            downloadText(contractText, `contrato-tienda-${who}.txt`);
          });
          gid('btn-cf-print').addEventListener('click', () => printText('Contrato de tienda online', contractText));
          gid('btn-cf-ai').addEventListener('click', (e) => {
            runAiInto(
              e.currentTarget,
              'cf-ai-out',
              `Revise este contrato de venta de una tienda online en Matagalpa, Nicaragua. Enumere: 1) cláusulas débiles o ambiguas, 2) riesgos para el proveedor, 3) mejoras concretas. Recuerde al final que no es asesoría legal y que debe revisarlo un abogado.\n\n${contractText}`,
              'Es un asistente de revisión de contratos en español. Sé claro y breve (máximo 220 palabras). No inventes leyes ni artículos específicos.'
            );
          });
        }

        /* =========================================================
           16. VENTANA 3 · CONTENIDO (MEJORAS 23 A 28) + EXTRAS DE 25
        ========================================================= */
        const HASH_BASE = ['#Matagalpa', '#MatagalpaNicaragua', '#NegociosMatagalpa', '#EmprendedoresMatagalpa', '#PerlaDelSeptentrion', '#Nicaragua'];
        const bizPrice = (key, def) => (hooks.bizPrice && hooks.bizPrice(key)) || def;

        const PRODUCT_INFO = {
          tiendas: {
            name: 'Tiendas online',
            cap: 'Su tienda online lista para vender por WhatsApp.',
            price: () => `${fmtBoth(120)} la Básica o ${fmtBoth(350)} la Completa`,
            tags: ['#TiendaOnlineNicaragua', '#VentasPorWhatsApp'],
            hooks: (n) => [
              `¿Todavía pierdes ventas en su negocio de ${n} por responder tarde en WhatsApp?`,
              `Si tiene un negocio de ${n} en Matagalpa, mire cómo vender mientras duerme.`,
              `3 errores que hacen que su negocio de ${n} pierda clientes todos los días.`,
            ],
            problem: 'La gente pregunta precios y se va si no ve un catálogo rápido.',
            solution: () => `Con su propia Tienda Online desde ${fmtMoney(120)}, sus clientes eligen sus productos y le llega el pedido listo a su WhatsApp.`,
            cta: () => `Escríbame ahora mismo al ${MY_WA_DISPLAY} y le muestro una demo en 5 minutos.`,
            demo: 'Muestra la tienda funcionando en su celular y enseña lo fácil que es pedir.',
            scene: 'a small shop owner in Matagalpa, Nicaragua (green mountains, colonial town) is overwhelmed answering many WhatsApp messages; then her phone shows a clean online store with an "Order on WhatsApp" button and orders arrive',
            sceneEs: 'una dueña de negocio en Matagalpa, Nicaragua (montañas verdes, pueblo colonial) está abrumada respondiendo mensajes de WhatsApp; luego su celular muestra una tienda online limpia con botón "Pedir por WhatsApp" y llegan pedidos',
          },
          mini: {
            name: 'Mini-Jarvis',
            cap: 'Su asistente de negocio en el celular.',
            price: () => `${fmtBoth(bizPrice('mini', 40))} al mes`,
            tags: ['#MiniJarvis', '#NegociosInteligentes'],
            hooks: (n) => [
              `¿Se le olvida cobrar y no sabe cuánto ganó hoy en su negocio de ${n}?`,
              'Su negocio en Matagalpa necesita un asistente que no se olvida de nada.',
              'Así sabes cuánto ganó hoy en 5 segundos.',
            ],
            problem: 'Muchos dueños de negocio pierden plata porque se olvidan de cobrar y no llevan sus números.',
            solution: () => `Mini-Jarvis es su asistente en el celular: le recuerda los cobros pendientes, le arma el reporte del día y le deja mensajes de WhatsApp listos, por ${fmtMoney(bizPrice('mini', 40))} al mes.`,
            cta: () => `Escríbame ahora mismo al ${MY_WA_DISPLAY} y se lo activo hoy.`,
            demo: 'Muestra el reporte del día y el recordatorio de cobros en su celular.',
            scene: 'a shop owner in Matagalpa, Nicaragua checks a clean dashboard on her phone showing today\'s earnings and payment reminders, then smiles relieved',
            sceneEs: 'una dueña de negocio en Matagalpa, Nicaragua revisa en su celular un panel limpio con las ganancias del día y recordatorios de cobro, y sonríe aliviada',
          },
          videos: {
            name: 'Videos para negocios',
            cap: 'Videos cortos para que su negocio venda en redes.',
            price: () => `${fmtBoth(bizPrice('videos', 50))} por video`,
            tags: ['#VideosParaNegocios', '#MarketingDigital'],
            hooks: (n) => [
              `¿Su negocio de ${n} ya vende con videos?`,
              'Hoy la gente compra lo que ve en videos cortos. ¿Y su negocio?',
              'Su competencia ya publica videos. Mire cómo alcanzarla en una semana.',
            ],
            problem: 'La gente decide qué comprar viendo videos cortos, y la mayoría de los negocios no publica nada.',
            solution: () => `Le hago videos cortos listos para TikTok, Instagram y Facebook, con guión, caption y hashtags de Matagalpa, desde ${fmtMoney(bizPrice('videos', 50))} el video.`,
            cta: () => `Escríbame ahora mismo al ${MY_WA_DISPLAY} y empezamos esta semana.`,
            demo: 'Muestra un antes y después de un perfil con videos.',
            scene: 'a young creator in Matagalpa, Nicaragua films a small shop with a phone, then the video appears on a social feed with many likes',
            sceneEs: 'un joven creador en Matagalpa, Nicaragua graba con su celular un negocio pequeño y luego el video aparece en un feed de redes con muchos likes',
          },
          cursos: {
            name: 'Curso de ventas',
            cap: 'Aprende a vender por WhatsApp paso a paso.',
            price: () => `${fmtBoth(bizPrice('cursos', 35))}`,
            tags: ['#CursoDeVentas', '#VendePorWhatsApp'],
            hooks: () => [
              '¿Le dicen "está caro" y se queda sin saber qué responder?',
              'Este es el guión de 4 pasos para vender por WhatsApp.',
              '¿Nunca ha vendido y quiere empezar? Mire esto.',
            ],
            problem: 'Mucha gente tiene un buen producto pero no sabe presentar el precio ni cerrar la venta.',
            solution: () => `El curso "Vende por WhatsApp" le enseña saludo, precio, objeciones y cierre con los mismos guiones que uso yo, por ${fmtMoney(bizPrice('cursos', 35))}.`,
            cta: () => `Escríbame ahora mismo al ${MY_WA_DISPLAY} y reserva su cupo.`,
            demo: 'Muestra una conversación real de ventas (sin datos privados).',
            scene: 'a young seller in Matagalpa, Nicaragua practices a sales conversation on her phone with a notebook, then closes a sale and celebrates',
            sceneEs: 'una joven vendedora en Matagalpa, Nicaragua practica una conversación de ventas en su celular con un cuaderno, cierra una venta y lo celebra',
          },
          plantillas: {
            name: 'Plantillas para redes',
            cap: 'Plantillas listas para copiar y publicar.',
            price: () => `${fmtBoth(bizPrice('plantillas', 9))}`,
            tags: ['#PlantillasRedes', '#ContenidoListo'],
            hooks: () => [
              '¿Pierdes tiempo pensando qué publicar cada día?',
              '5 plantillas que puede copiar y publicar hoy mismo.',
              'Así publica un negocio de Matagalpa sin quedarse sin ideas.',
            ],
            problem: 'Muchos negocios dejan de publicar porque no saben qué decir.',
            solution: () => `Le vendo un pack de plantillas listas: Oferta, Nuevo cliente, Testimonio, Antes y Después y Promo del mes, por ${fmtMoney(bizPrice('plantillas', 9))}.`,
            cta: () => `Escríbame ahora mismo al ${MY_WA_DISPLAY} y le mando el pack hoy.`,
            demo: 'Muestra una plantilla copiada y publicada en 30 segundos.',
            scene: 'hands copy a ready-made post template on a phone and publish it, then a social feed fills with colorful business posts from Matagalpa, Nicaragua',
            sceneEs: 'unas manos copian una plantilla de publicación en un celular y la publican; luego un feed se llena de publicaciones coloridas de negocios de Matagalpa, Nicaragua',
          },
        };

        function buildVideoScript(opts) {
          const P = PRODUCT_INFO[opts.product] || PRODUCT_INFO.tiendas;
          const niche = opts.niche || 'Farmacias y Tiendas';
          const hooks3 = P.hooks(niche);
          const hook = opts.hook || hooks3[(opts.variant || 0) % hooks3.length];
          const body = opts.body || `${P.problem} ${P.solution()}`;
          const cta = P.cta();
          const close = `${P.demo} Repite: ${MY_WA_DISPLAY}.`;
          const text =
            `Guión video 1 minuto · ${P.name.toUpperCase()}\n\n` +
            `• 0-3 Seg (gancho): "${hook}"\n` +
            `• 3-20 Seg (problema y solución): "${body}"\n` +
            `• 20-30 Seg (llamada a la acción): "${cta}"\n` +
            `• 30-60 Seg (cierre): ${close}`;
          return { P, hook, body, cta, close, text };
        }

        function buildSocial(platform, product, variant) {
          const P = PRODUCT_INFO[product] || PRODUCT_INFO.tiendas;
          const vs = buildVideoScript({ product, variant });
          const price = P.price();
          let script;
          let caption;
          let tagList = [...HASH_BASE.slice(0, 5), ...P.tags];
          if (platform === 'estados') {
            script =
              `Whatsapp estados · 3 estados (10-15 seg cada uno) · ${P.name.toUpperCase()}\n\n` +
              `• ESTADO 1 (GANCHO): texto grande: "${vs.hook}"\n` +
              `• Estado 2 (solución): "${P.solution()}"\n` +
              `• Estado 3 (llamada a la acción): "${vs.cta}"\n\n` +
              `TIP: suba los 3 seguidos y repita mañana con otro gancho. Fondo oscuro y letra grande se leen mejor.`;
            caption = `${P.cap} Precio: ${price}. WhatsApp: ${MY_WA_DISPLAY}`;
            tagList = [...HASH_BASE.slice(0, 2), ...P.tags.slice(0, 1)];
          } else {
            const fmtNote = {
              tiktok: 'FORMATO TIKTOK: vertical 9:16, texto grande en el primer segundo, subtítulos y un sonido de moda con volumen bajo para que se escuche su voz.',
              instagram: 'FORMATO REEL: vertical 9:16, portada con texto legible, subtítulos; compártelo también en Historias.',
              facebook: 'FORMATO FACEBOOK: video vertical o cuadrado con subtítulos (muchos lo ven sin sonido); compártelo en su perfil y en grupos de negocios de su zona.',
            }[platform] || '';
            script = `${vs.text}\n\n${fmtNote}`;
            if (platform === 'tiktok') {
              caption = `${P.cap} Escríbame al ${MY_WA_DISPLAY}`;
              tagList = [...tagList, '#fyp', '#ParaTi'];
            } else if (platform === 'instagram') {
              caption = `${P.cap}\nPrecio: ${price}.\nEscríbeme por WhatsApp: ${MY_WA_DISPLAY}\nGuarde este video y compártalo con un dueño de negocio.`;
              tagList = [...tagList, '#ReelsNicaragua', '#Emprendedores'];
            } else {
              caption = `${vs.hook}\n\n${P.problem} ${P.solution()}\n\nPrecio: ${price}.\nPedidos y dudas por WhatsApp: ${MY_WA_DISPLAY}\nComparta esta publicación con un amigo emprendedor de Matagalpa.`;
              tagList = [...tagList, '#NegociosLocales'];
            }
          }
          const tags = [...new Set(tagList)].join(' ');
          return { P, script, caption, tags, hook: vs.hook };
        }

        // Plantillas (mismas frases que el módulo 10) para calendario y descarga
        function tplCaptions() {
          return {
            oferta: `OFERTA DE TIENDA ONLINE EN MATAGALPA\n¿Quiere recibir pedidos ordenados directo a su WhatsApp?\nTienda Básica ${fmtBoth(120)} · Tienda Completa ${fmtBoth(350)}.\nEscríbenos hoy al ${MY_WA_DISPLAY}\n#Matagalpa #TiendaOnline #NegociosNicaragua`,
            nuevo: `NUEVO CLIENTE CONECTADO\n¡Bienvenido a la era digital! Otro negocio en Matagalpa ya tiene su catálogo online trabajando 24/7.\nCotice la suya al ${MY_WA_DISPLAY}\n#Matagalpa #ClientesFelices #VentasOnline`,
            testimonio: `TESTIMONIO REAL\n"Antes pasaba horas mandando fotos una por una. Ahora mando el enlace de mi tienda y me llegan los pedidos listos al WhatsApp."\nActive la suya por ${fmtBoth(120)} al ${MY_WA_DISPLAY}\n#Matagalpa #Emprendedores`,
            antesdespues: `ANTES Y DESPUÉS\nANTES: Chats desordenados y ventas perdidas.\nDESPUÉS: Catálogo profesional con botón directo a WhatsApp en menos de 5 días.\nPida su demo al ${MY_WA_DISPLAY}\n#Matagalpa #TransformacionDigital`,
            promo: `PROMO DEL MES\nLlévate su Tienda Completa por ${fmtBoth(350)} o inicia con la Básica por ${fmtBoth(120)} (Mantenimiento ${fmtBoth(40)}/mes).\nCupos limitados en Matagalpa · WhatsApp: ${MY_WA_DISPLAY}\n#Matagalpa #PromoDelMes`,
          };
        }

        /* --- 24. REDES SOCIALES Y VIRAL --- */
        {
          let platform = 'tiktok';
          let variant = 0;
          let last = null;
          const productSel = gid('social-product');

          function socialAllText() {
            if (!last) return '';
            return `${last.script}\n\nCAPTION:\n${last.caption}\n\nHASHTAGS:\n${last.tags}`;
          }

          function renderSocial() {
            document.querySelectorAll('[data-plat]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-plat') === platform));
            last = buildSocial(platform, productSel.value, variant);
            gid('social-script').textContent = last.script;
            gid('social-caption').textContent = last.caption;
            gid('social-tags').textContent = last.tags + (platform === 'estados' ? '\n(WhatsApp Estados no usa hashtags: úselos solo si reutiliza el texto en otra red.)' : '');
            gid('btn-social-wa').href = buildWaHref(MY_WA_RAW, socialAllText());
          }
          renderers.push(renderSocial);

          document.querySelectorAll('[data-plat]').forEach((b) => {
            b.addEventListener('click', () => {
              platform = b.getAttribute('data-plat') || 'tiktok';
              playTone(720, 0.06);
              renderSocial();
            });
          });
          productSel.addEventListener('change', renderSocial);
          gid('btn-social-gen').addEventListener('click', () => {
            variant += 1;
            playTone(840, 0.09);
            renderSocial();
          });
          gid('btn-social-copy-all').addEventListener('click', (e) => copyTextSafe(socialAllText(), e.currentTarget));
          gid('btn-social-copy-cap').addEventListener('click', (e) => copyTextSafe(`${last.caption}\n\n${last.tags}`, e.currentTarget));
          gid('btn-social-ai').addEventListener('click', (e) => {
            runAiInto(
              e.currentTarget,
              'social-ai-out',
              `Mejore este contenido para ${platform.toUpperCase()}. Mantenga el número de WhatsApp ${MY_WA_DISPLAY} y los precios tal como están, use un tono natural nicaragüense (de Matagalpa), no invente datos ni promociones. Devuelva: GUIÓN, CAPTION y HASHTAGS.\n\n${socialAllText()}`,
              'Es J.A.R.V.I.S., experto en contenido viral para negocios pequeños de Nicaragua. Responda en español y en máximo 220 palabras.'
            );
          });

          const runCmd = () => {
            const input = gid('social-cmd');
            const txt = input.value.trim();
            if (!txt) return;
            if (!handleLocalCommand(txt)) {
              toast('Pruebe con: <strong>"Jarvis, hágame un video para vender tiendas"</strong>', 'warn');
            } else {
              input.value = '';
            }
          };
          gid('btn-social-run').addEventListener('click', runCmd);
          gid('social-cmd').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); runCmd(); } });
          gid('btn-social-mic').addEventListener('click', (e) => {
            startDictation((t) => { gid('social-cmd').value = t; runCmd(); }, e.currentTarget);
          });

          hooks.social = (opts) => {
            platform = opts.platform || platform;
            productSel.value = opts.product || productSel.value;
            variant += 1;
            renderSocial();
            return { ...last, platform, product: productSel.value, all: socialAllText() };
          };
        }

        /* --- 26. VIDEO AUTOMÁTICO · 1 MINUTO + 3 IDEAS POR SEMANA --- */
        {
          const IDEAS = [
            { t: 'Antes y después: negocio sin tienda vs con tienda', product: 'tiendas', hook: 'Mire la diferencia entre un negocio con y sin tienda online.', body: 'Antes: chats desordenados, fotos una por una y ventas perdidas. Después: un catálogo con botón directo a WhatsApp y pedidos listos.' },
            { t: '3 errores que hacen perder clientes por WhatsApp', product: 'tiendas', hook: '3 errores que le hacen perder clientes por WhatsApp.', body: 'Uno: responder tarde. Dos: mandar fotos sin precios. Tres: no tener un catálogo. Con una Tienda Online los tres se arreglan y el pedido le llega listo.' },
            { t: 'Así armo una tienda online en 5 días', product: 'tiendas', hook: 'Así armo una tienda online completa en solo 5 días.', body: 'Me manda su logo y su lista de productos, yo armo el catálogo con botón de pedidos a WhatsApp y al quinto día ya está vendiendo.' },
            { t: '¿Cuánto cuesta una tienda online? (respuesta honesta)', product: 'tiendas', hook: '¿Cuánto cuesta de verdad una tienda online en Matagalpa?', body: `La Básica cuesta ${fmtMoney(120)} y la Completa ${fmtMoney(350)}. Paga la mitad al iniciar y la otra mitad cuando la ve funcionando.` },
            { t: 'Mini-Jarvis: el asistente que le recuerda cobrar', product: 'mini', hook: 'Su asistente que no se olvida de cobrar.' },
            { t: 'Cuánto ganó hoy en 5 segundos', product: 'mini', hook: 'Así sabes cuánto ganó hoy en 5 segundos.' },
            { t: 'Su video de 1 minuto para vender más', product: 'videos', hook: 'Su negocio necesita un video de 1 minuto. Le muestro cómo.' },
            { t: '3 ideas de videos para su negocio esta semana', product: 'videos', hook: '3 ideas de videos que puede grabar hoy con su celular.' },
            { t: 'Qué responder cuando dicen "está caro"', product: 'cursos', hook: 'Cuando le dicen "está caro", responde esto.' },
            { t: 'El guión de 4 pasos para vender por WhatsApp', product: 'cursos', hook: 'El guión de 4 pasos que uso para vender por WhatsApp.' },
            { t: '5 plantillas para sus redes: copia, pega y publica', product: 'plantillas', hook: '5 plantillas para sus redes que puede copiar hoy mismo.' },
            { t: 'La plantilla de testimonio que sí convence', product: 'plantillas', hook: 'La plantilla de testimonio que hace que le compren.' },
          ];
          let selected = todayWeekIdx() % 3;
          let current = '';

          function weeklyIdeas() {
            const w = weekIndex();
            return [0, 1, 2].map((i) => IDEAS[(w * 3 + i) % IDEAS.length]);
          }

          function renderVideoAuto() {
            const ideas = weeklyIdeas();
            const box = gid('vauto-ideas');
            box.innerHTML = '';
            ideas.forEach((idea, i) => {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'btn-holo-giant secondary small' + (i === selected ? ' active' : '');
              b.textContent = `IDEA ${i + 1}: ${idea.t}`;
              b.addEventListener('click', () => { selected = i; playTone(740, 0.06); renderVideoAuto(); });
              box.appendChild(b);
            });
            const idea = ideas[selected];
            const vs = buildVideoScript({ product: idea.product, hook: idea.hook, body: idea.body });
            current = `IDEA: ${idea.t}\n\n${vs.text}\n\nCAPTION: ${vs.P.cap} Escríbame al ${MY_WA_DISPLAY}\nHASHTAGS: ${[...HASH_BASE.slice(0, 5), ...vs.P.tags].join(' ')}`;
            gid('vauto-out').textContent = current;
            hooks.vautoCurrent = { idea, vs };
          }
          renderers.push(renderVideoAuto);

          gid('btn-vauto-copy').addEventListener('click', (e) => copyTextSafe(current, e.currentTarget));
          gid('btn-vauto-ia').addEventListener('click', () => {
            const cur = hooks.vautoCurrent;
            if (cur && hooks.vai) hooks.vai(cur.idea.product);
          });
        }

        /* --- 27. CALENDARIO DE CONTENIDO --- */
        {
          const CAL_KEY = 'jarvis_cal_v1';
          let weekText = '';

          function calState() {
            const s = loadJSON(CAL_KEY, null);
            const w = weekIndex();
            if (!s || s.week !== w || typeof s.done !== 'object') return { week: w, done: {} };
            return s;
          }

          function calEntries() {
            const T = tplCaptions();
            const fmt = ['Reel o TikTok + Estado', 'Estado + Facebook', 'Post con imagen', 'TikTok corto', 'Reel', 'Estado + Facebook', '—'];
            const texts = [
              T.oferta,
              T.testimonio,
              `OFERTA DE LA SEMANA\nTienda Básica ${fmtBoth(120)} · Tienda Completa ${fmtBoth(350)}.\nAgenda su demo sin costo al ${MY_WA_DISPLAY}\n#Matagalpa #OfertaDeLaSemana #TiendaOnline`,
              `TIP DEL JUEVES\n3 cosas que hacen que le compren por WhatsApp: 1) foto clara del producto, 2) precio visible en dólares, 3) responder en menos de 5 minutos.\n¿Quiere su catálogo listo? ${MY_WA_DISPLAY}\n#Matagalpa #TipsDeVentas #NegociosMatagalpa`,
              `DETRÁS DE CÁMARAS\nAsí armo una Tienda Online para un negocio de Matagalpa: del logo al botón de pedidos por WhatsApp.\nUsted también puede tener la suya: ${MY_WA_DISPLAY}\n#Matagalpa #DetrasDeCamaras #EmprendedoresMatagalpa`,
              T.promo,
              'DESCANSO\nHoy no publica. Descanse, revise los números de la semana (Reporte del día), anote qué frase cerró más ventas y deje programados sus 3 estados del lunes.',
            ];
            return WEEK_PLAN.map((w, i) => ({ ...w, fmt: fmt[i], text: texts[i] }));
          }

          function renderCalendario() {
            const entries = calEntries();
            const cs = calState();
            const today = todayWeekIdx();
            const list = gid('cal-list');
            list.innerHTML = '';
            entries.forEach((e, i) => {
              const done = !!cs.done[i];
              const row = document.createElement('div');
              row.className = 'cal-day' + (i === today ? ' today' : '') + (done ? ' done' : '');
              row.innerHTML = `
                <div class="cal-day-top">
                  <span>${escapeHtml(e.d)} · ${escapeHtml(e.kind)}</span>
                  <span>${i === today ? '<span class="tag-pill good">Hoy</span> ' : ''}<span class="tag-pill">${escapeHtml(e.fmt)}</span></span>
                </div>
                <div class="cal-day-text">${escapeHtml(e.text)}</div>
                <div class="holo-grid-3">
                  <button class="btn-holo-giant secondary small" type="button" data-cal-done="${i}">${done ? 'DESHACER' : 'HECHO'}</button>
                  <button class="btn-holo-giant secondary small" type="button" data-cal-copy="${i}">Copiar</button>
                  <a class="btn-holo-giant small" href="${escapeHtml(buildWaHref(MY_WA_RAW, e.text))}" target="_blank" rel="noopener noreferrer">Whatsapp</a>
                </div>`;
              list.appendChild(row);
            });
            list.querySelectorAll('[data-cal-done]').forEach((b) => {
              b.addEventListener('click', () => {
                const i = b.getAttribute('data-cal-done');
                const cur = calState();
                cur.done[i] = !cur.done[i];
                saveJSON(CAL_KEY, cur);
                playTone(cur.done[i] ? 880 : 600, 0.07);
                renderCalendario();
              });
            });
            list.querySelectorAll('[data-cal-copy]').forEach((b) => {
              b.addEventListener('click', (ev) => copyTextSafe(entries[Number(b.getAttribute('data-cal-copy'))].text, ev.currentTarget));
            });
            weekText = 'Calendario de contenido · 7 días\n\n' + entries.map((e) => `== ${e.d} · ${e.kind} (${e.fmt}) ==\n${e.text}`).join('\n\n');
          }
          renderers.push(renderCalendario);

          gid('btn-cal-copy').addEventListener('click', (e) => copyTextSafe(weekText, e.currentTarget));
          gid('btn-cal-dl').addEventListener('click', () => downloadText(weekText, 'calendario-contenido-semana.txt'));
        }

        /* --- 28. VIDEO CON IA GRATIS --- */
        {
          const TOOLS = {
            capcut: {
              name: 'CAPCUT', url: 'https://www.capcut.com',
              steps:
                '1. Abra CapCut (app o capcut.com) e inicie sesión con su cuenta gratis.\n' +
                '2. Cree un proyecto nuevo en formato vertical 9:16.\n' +
                '3. Busque la opción de crear un video con IA o de guion a video (el nombre del menú puede cambiar) y pega la VOZ EN OFF.\n' +
                '4. También puede subir clips o fotos de su negocio, agregar la voz en off con texto a voz y escribir el TEXTO EN PANTALLA de cada escena.\n' +
                '5. Agregue música suave y subtítulos automáticos, y exporte.',
            },
            pika: {
              name: 'PIKA', url: 'https://pika.art',
              steps:
                '1. Entre a pika.art e inicie sesión (el plan gratis trae créditos limitados).\n' +
                '2. Elija texto a video, pega el PROMPT en inglés y seleccione formato vertical 9:16.\n' +
                '3. Genere 3 clips cortos, uno por escena, cambiando solo la escena del prompt.\n' +
                '4. Descargue los clips y únalos en CapCut.\n' +
                '5. En CapCut agregue la voz en off, el texto en pantalla y exporte.',
            },
            kling: {
              name: 'KLING', url: 'https://klingai.com',
              steps:
                '1. Entre a klingai.com e inicie sesión (revise los créditos gratis que ofrezcan hoy).\n' +
                '2. Elija texto a video, pega el PROMPT en inglés y seleccione formato vertical 9:16.\n' +
                '3. Genere un clip por escena y descargue los que le gusten.\n' +
                '4. Únelos en CapCut (gratis) para sumar voz en off, texto y música.\n' +
                '5. Exporte y publique.',
            },
          };
          let tool = 'capcut';
          let pkg = { prompt: '', voice: '', all: '' };
          const productSel = gid('vai-product');

          function buildPackage() {
            const P = PRODUCT_INFO[productSel.value] || PRODUCT_INFO.tiendas;
            const vs = buildVideoScript({ product: productSel.value, variant: 0 });
            const promptEn =
              `Vertical 9:16 short video, 15 seconds, realistic cinematic look, warm natural light. ` +
              `Scene 1: ${P.scene}. ` +
              `Scene 2: close-up of the owner's happy face looking at the phone, soft cyan glow in the background. ` +
              `No on-screen text, no logos, smooth camera movement.`;
            const promptEs =
              `Video vertical 9:16 de 15 segundos, aspecto cinematográfico realista, luz natural cálida. ` +
              `Escena 1: ${P.sceneEs}. ` +
              `Escena 2: primer plano del rostro feliz de la dueña mirando el celular, con un suave brillo cian al fondo. ` +
              `Sin texto en pantalla, sin logos, movimiento de cámara suave.`;
            const voice =
              `Escena 1 (0-3 s)\n  texto en pantalla: "${vs.hook.length > 60 ? vs.hook.slice(0, 57) + '...' : vs.hook}"\n  Voz en off: "${vs.hook}"\n\n` +
              `Escena 2 (3-20 s)\n  texto en pantalla: "${P.cap}"\n  Voz en off: "${vs.body}"\n\n` +
              `ESCENA 3 (20-30 s)\n  TEXTO EN PANTALLA: "Escríbame al ${MY_WA_DISPLAY}"\n  Voz en off: "${vs.cta}"\n\n` +
              `Escena 4 (30-60 s)\n  texto en pantalla: "${MY_WA_DISPLAY}"\n  Voz en off / acción: ${vs.close}`;
            const steps = TOOLS[tool].steps;
            const all =
              `Video con IA gratis · ${TOOLS[tool].name} · ${P.name.toUpperCase()}\n\n` +
              `Prompt (en inglés):\n${promptEn}\n\nPROMPT (En español):\n${promptEs}\n\n${voice}\n\nPASOS En ${TOOLS[tool].name}:\n${steps}\n\n` +
              `Recuerde: J.A.R.V.I.S. no genera el MP4 por sí solo; le deja todo listo para crearlo gratis.`;
            return { promptEn, promptEs, voice, steps, all };
          }

          function renderVideoIa() {
            document.querySelectorAll('[data-vai]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-vai') === tool));
            const p = buildPackage();
            pkg = { prompt: p.promptEn, voice: p.voice, all: p.all };
            gid('vai-prompt').textContent = p.promptEn;
            gid('vai-prompt-es').textContent = p.promptEs;
            gid('vai-voice').textContent = p.voice;
            gid('vai-steps').textContent = p.steps;
            const open = gid('btn-vai-open');
            open.href = TOOLS[tool].url;
            open.textContent = `ABRIR ${TOOLS[tool].name}`;
          }
          renderers.push(renderVideoIa);

          document.querySelectorAll('[data-vai]').forEach((b) => {
            b.addEventListener('click', () => { tool = b.getAttribute('data-vai') || 'capcut'; playTone(720, 0.06); renderVideoIa(); });
          });
          productSel.addEventListener('change', renderVideoIa);
          gid('btn-vai-gen').addEventListener('click', () => { playTone(840, 0.09); renderVideoIa(); });
          gid('btn-vai-copy-prompt').addEventListener('click', (e) => copyTextSafe(pkg.prompt, e.currentTarget));
          gid('btn-vai-copy-voice').addEventListener('click', (e) => copyTextSafe(pkg.voice, e.currentTarget));
          gid('btn-vai-copy-all').addEventListener('click', (e) => copyTextSafe(pkg.all, e.currentTarget));

          hooks.vai = (product) => {
            if (product && PRODUCT_INFO[product]) productSel.value = product;
            renderVideoIa();
            goToCard('mod-videoia', 3);
          };
        }

        /* --- 23. EQUIPO · ENSEÑA A VENDER --- */
        {
          const TEAM_KEY = 'jarvis_team_v1';
          const nameIn = gid('team-name');
          const phoneIn = gid('team-phone');
          const simQ = gid('team-sim-q');
          const simA = gid('team-sim-a');
          const T = loadJSON(TEAM_KEY, { done: {}, name: '', phone: '' });
          if (!T.done || typeof T.done !== 'object') T.done = {};
          nameIn.value = T.name || '';
          phoneIn.value = T.phone || '';
          let lessonId = 1;
          let objIdx = 0;
          let manualText = '';
          let lessons = [];

          const OBJECTIONS = [
            { q: 'Está muy caro.', a: () => `Entiendo. Piénsalo así: la Básica de ${fmtBoth(120)} se paga con los pedidos que hoy pierdes por responder tarde. Además puede pagar 50% al iniciar y 50% cuando la vea funcionando.` },
            { q: 'Lo voy a pensar.', a: () => 'Claro. ¿Qué parte quiere pensar: el precio o cómo funciona? Le mando la demo por WhatsApp para que la vea con calma y le aparto su espacio esta semana.' },
            { q: 'Ya tengo página o Facebook.', a: () => 'Perfecto, eso ayuda. La tienda no lo reemplaza, lo complementa: sus clientes ven el catálogo completo y el pedido le llega listo al WhatsApp.' },
            { q: 'No tengo tiempo ni sé de tecnología.', a: () => 'No tiene que hacer nada técnico: me manda su logo y su lista de productos y yo la armo en 5 días hábiles, con 30 días de garantía.' },
            { q: '¿Y si no funciona?', a: () => 'Primero ve una demo funcionando. Paga 50% al iniciar y 50% contra entrega funcional, y tiene 30 días de garantía técnica.' },
          ];

          function buildLessons() {
            const who = nameIn.value.trim() || '[su nombre]';
            const vs = buildVideoScript({ product: 'tiendas', niche: 'Farmacias y Tiendas', variant: 0 });
            const h3 = PRODUCT_INFO.tiendas.hooks('Farmacias y Tiendas');
            const st = learnStats();
            const winner = st.phrases[0] ? st.phrases[0].key : LEARN_PHRASES[0];
            return [
              {
                id: 1, short: 'SALUDO',
                text:
                  `LECCIÓN 1 · SALUDO Y GANCHO\nObjetivo: que el dueño del negocio quiera seguir leyendo.\n\n` +
                  `Saludo por WhatsApp:\n"Hola, le saluda ${who} de Soluciones Digitales J.A.R.V.I.S. en Matagalpa."\n\n` +
                  `Ganchos (use uno):\n• ${h3[0]}\n• ${h3[1]}\n• ${h3[2]}\n\n` +
                  `Regla: no mandes el precio en el primer mensaje; primero haga una pregunta.`,
              },
              {
                id: 2, short: 'PITCH',
                text:
                  `LECCIÓN 2 · PITCH: PROBLEMA Y SOLUCIÓN\n(Es el mismo guión de nuestros videos)\n\n` +
                  `"${vs.body}"\n\nCierre del pitch:\n"${vs.cta}"\n\n` +
                  `Regla: hable de lo que gana el cliente (pedidos listos, catálogo 24/7), no de la tecnología.`,
              },
              {
                id: 3, short: 'PRECIOS',
                text:
                  `Lección 3 · precios en dólares\n\n` +
                  `• Tienda Básica: ${fmtBoth(120)}\n• Tienda Completa: ${fmtBoth(350)}\n• Mantenimiento mensual: ${fmtBoth(40)}\n\n` +
                  `Forma de pago: 50% al iniciar y 50% contra entrega funcional.\nEntrega: 5 días hábiles desde que el cliente manda logo y productos.\nGarantía: 30 días.\n\n` +
                  `Regla: diga siempre el precio en dólares.`,
              },
              {
                id: 4, short: 'OBJECIONES',
                text:
                  `Lección 4 · objeciones\n\n` +
                  OBJECTIONS.map((o, i) => `${i + 1}) Cliente: "${o.q}"\n   Usted: "${o.a()}"`).join('\n\n') +
                  `\n\nRegla: primero muestre que entendió, luego responda, y termine con una pregunta.`,
              },
              {
                id: 5, short: 'CIERRE',
                text:
                  `Lección 5 · cierre\n\n` +
                  `Frase que más cierra hoy (según Aprendizaje): "${winner}"\n\n` +
                  `Cierre sugerido: "¿Empezamos hoy con el 50%? Con eso arranco y en 5 días hábiles ya está vendiendo."\n\n` +
                  `Pasos al cerrar:\n1) Confirme nombre del negocio y WhatsApp de pedidos.\n2) Pida logo y lista de productos.\n3) Cobre el primer 50%.\n4) Firme el contrato (módulo CONTRATO).\n5) Registre la venta y la frase que cerró.`,
              },
              {
                id: 6, short: 'SEGUIMIENTO',
                text:
                  `Lección 6 · seguimiento y entrega\n\n` +
                  `• A las 24 horas: "¿Pudo ver la demo? ¿Le quedó alguna duda?"\n` +
                  `• A los 3 días: "Le escribo porque esta semana aún tengo espacio para armar su tienda."\n` +
                  `• A los 7 días: "¿Lo dejamos para más adelante o lo retomamos hoy?"\n\n` +
                  `Entrega: muestre la tienda funcionando, cobre el 50% final y pida un testimonio corto.\n` +
                  `Después: ofrece el mantenimiento mensual de ${fmtBoth(40)}.`,
              },
            ];
          }

          function saveTeam() {
            T.name = nameIn.value.trim();
            T.phone = phoneIn.value.trim();
            saveJSON(TEAM_KEY, T);
          }

          function renderEquipo() {
            lessons = buildLessons();
            const box = gid('team-lessons');
            box.innerHTML = '';
            lessons.forEach((l) => {
              const b = document.createElement('button');
              b.type = 'button';
              b.className = 'btn-holo-giant secondary small' + (l.id === lessonId ? ' active' : '');
              b.textContent = `${T.done[l.id] ? '✓ ' : ''}${l.id} · ${l.short}`;
              b.addEventListener('click', () => { lessonId = l.id; playTone(720, 0.06); renderEquipo(); });
              box.appendChild(b);
            });
            const cur = lessons.find((l) => l.id === lessonId) || lessons[0];
            gid('team-lesson-out').textContent = cur.text;
            manualText = `Manual del vendedor · j.A.R.V.I.S.${nameIn.value.trim() ? ' · ' + nameIn.value.trim() : ''}\nMatagalpa, Nicaragua · Contacto: ${MY_WA_DISPLAY}\n\n` + lessons.map((l) => l.text).join('\n\n------------------------------\n\n');
            gid('btn-team-wa').href = waHrefFor(phoneIn.value, cur.text);
            gid('btn-team-done').textContent = T.done[cur.id] ? 'Desmarcar lección' : 'Marcar lección hecha';
            const n = Object.values(T.done).filter(Boolean).length;
            const who = nameIn.value.trim() || 'El vendedor';
            gid('team-progress').textContent = n >= 6
              ? `${who} completó las 6 lecciones. Listo para su primera venta: acompáñalo en la primera demo.`
              : `Progreso de ${who}: ${n}/6 lecciones.`;
            if (!simQ.dataset.ready) { simQ.dataset.ready = '1'; showObjection(); }
          }
          renderers.push(renderEquipo);

          function showObjection() {
            simQ.textContent = `El cliente dice: "${OBJECTIONS[objIdx % OBJECTIONS.length].q}"\n¿Qué le responde el vendedor?`;
          }

          function evalLocal(answer) {
            const a = answer.toLowerCase();
            const checks = [
              [/entiendo|claro|comprendo|tiene raz[oó]n|perfecto|buena pregunta|gracias/, 'Muestra que entendió al cliente antes de responder (ej. "Entiendo...").'],
              [/whatsapp|pedido|cat[aá]logo|ventas|clientes|tiempo|tienda/, 'Hable del beneficio: pedidos listos, catálogo, más ventas.'],
              [/garant|50\s?%|mitad|demo|\$|c\$|d[oó]lar|c[oó]rdoba|d[ií]as|plazo/, 'Dé una prueba o seguridad: demo, garantía, forma de pago o plazo.'],
              [/hoy|ahora|escr[ií]beme|te muestro|empezamos|te mando|agend|\?/, 'Termina con un siguiente paso o una pregunta de cierre.'],
            ];
            let score = 0;
            const tips = [];
            checks.forEach(([re, tip]) => { if (re.test(a)) score += 1; else tips.push(tip); });
            return { score, tips };
          }

          nameIn.addEventListener('input', () => { saveTeam(); renderEquipo(); });
          phoneIn.addEventListener('input', () => { saveTeam(); renderEquipo(); });
          gid('btn-team-done').addEventListener('click', () => {
            T.done[lessonId] = !T.done[lessonId];
            saveTeam();
            playTone(T.done[lessonId] ? 880 : 600, 0.08);
            renderEquipo();
          });
          gid('btn-team-copy').addEventListener('click', (e) => {
            const cur = lessons.find((l) => l.id === lessonId) || lessons[0];
            copyTextSafe(cur.text, e.currentTarget);
          });
          gid('btn-team-copyall').addEventListener('click', (e) => copyTextSafe(manualText, e.currentTarget));
          gid('btn-team-dl').addEventListener('click', () => downloadText(manualText, `manual-vendedor-${slugify(nameIn.value, 'jarvis')}.txt`));
          gid('btn-team-sim-new').addEventListener('click', () => {
            objIdx = (objIdx + 1) % OBJECTIONS.length;
            simA.value = '';
            gid('team-sim-out').textContent = '';
            playTone(740, 0.06);
            showObjection();
          });
          gid('btn-team-sim-eval').addEventListener('click', () => {
            const ans = simA.value.trim();
            if (!ans) { toast('Escriba primero la respuesta del vendedor.', 'warn'); return; }
            const r = evalLocal(ans);
            const o = OBJECTIONS[objIdx % OBJECTIONS.length];
            gid('team-sim-out').textContent =
              `PUNTAJE: ${r.score}/4\n` + (r.tips.length ? 'Para mejorar:\n• ' + r.tips.join('\n• ') + '\n\n' : '¡Respuesta completa!\n\n') +
              `Respuesta modelo:\n"${o.a()}"`;
            playTone(r.score >= 3 ? 900 : 620, 0.1);
          });
          gid('btn-team-sim-ai').addEventListener('click', (e) => {
            const ans = simA.value.trim();
            if (!ans) { toast('Escriba primero la respuesta del vendedor.', 'warn'); return; }
            const o = OBJECTIONS[objIdx % OBJECTIONS.length];
            runAiInto(
              e.currentTarget,
              'team-sim-out',
              `Un cliente dijo: "${o.q}". El vendedor respondió: "${ans}". Califica del 1 al 10, diga qué hizo bien, qué mejorar y escriba una respuesta modelo corta con los precios de la Tienda Básica ${fmtBoth(120)} y Completa ${fmtBoth(350)}.`,
              COACH_SYSTEM
            );
          });
        }

        /* --- 25. PLANTILLAS: DESCARGAR (se suma al botón Copiar caption) --- */
        {
          function wrapLines(ctx, text, maxW) {
            const out = [];
            String(text).split('\n').forEach((para) => {
              if (!para.trim()) { out.push(''); return; }
              let line = '';
              para.split(' ').forEach((word) => {
                const test = line ? line + ' ' + word : word;
                if (ctx.measureText(test).width > maxW && line) { out.push(line); line = word; } else { line = test; }
              });
              out.push(line);
            });
            return out;
          }

          function templateImage(caption) {
            const W = 1080;
            const H = 1350;
            const c = document.createElement('canvas');
            c.width = W;
            c.height = H;
            const ctx = c.getContext('2d');
            const g = ctx.createLinearGradient(0, 0, 0, H);
            g.addColorStop(0, '#02050a');
            g.addColorStop(1, '#042a44');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 6;
            ctx.strokeRect(36, 36, W - 72, H - 72);
            ctx.fillStyle = '#67cad6';
            ctx.font = '700 30px Orbitron, Arial, sans-serif';
            ctx.fillText('J.A.R.V.I.S. digital · matagalpa', 80, 110);
            const lines = String(caption).split('\n');
            const title = lines.shift() || '';
            ctx.fillStyle = '#98fbff';
            ctx.font = '900 62px Orbitron, Arial, sans-serif';
            let y = 220;
            wrapLines(ctx, title, W - 160).forEach((ln) => { ctx.fillText(ln, 80, y); y += 74; });
            y += 20;
            ctx.fillStyle = '#e6fbff';
            ctx.font = '600 38px Arial, sans-serif';
            const body = lines.filter((l) => !l.trim().startsWith('#')).join('\n');
            wrapLines(ctx, body, W - 160).forEach((ln) => { if (y < H - 220) { ctx.fillText(ln, 80, y); } y += 52; });
            ctx.fillStyle = '#00f0ff';
            ctx.font = '800 36px Orbitron, Arial, sans-serif';
            ctx.fillText(`WhatsApp ${MY_WA_DISPLAY}`, 80, H - 110);
            const tags = lines.filter((l) => l.trim().startsWith('#')).join(' ');
            if (tags) {
              ctx.fillStyle = '#67cad6';
              ctx.font = '600 26px Arial, sans-serif';
              ctx.fillText(tags.slice(0, 70), 80, H - 70);
            }
            return c;
          }

          gid('btn-dl-tpl').addEventListener('click', () => {
            const caption = tplOutputEl.textContent || '';
            if (!caption.trim()) return;
            try {
              templateImage(caption).toBlob((blob) => {
                if (blob) downloadBlob(blob, `plantilla-${selectedTpl}.png`);
                else downloadText(caption, `plantilla-${selectedTpl}.txt`);
              }, 'image/png');
            } catch (_) {
              downloadText(caption, `plantilla-${selectedTpl}.txt`);
            }
          });
          gid('btn-dl-tpl-txt').addEventListener('click', () => {
            downloadText(tplOutputEl.textContent || '', `plantilla-${selectedTpl}.txt`);
          });
        }

        /* =========================================================
           17. COMANDOS DE VOZ / TEXTO, ARRANQUE CON VOZ
        ========================================================= */
        const NAV_MAP = [
          [/(meta|millon)/, 'mod-millon', 2],
          [/(plan)/, 'mod-plan12', 2],
          [/(calculadora)/, 'mod-calc', 2],
          [/(escala|vendedores)/, 'mod-escala', 2],
          [/(inversion)/, 'mod-inversion', 2],
          [/(negocios)/, 'mod-negocios', 2],
          [/(disciplina)/, 'mod-disciplina', 2],
          [/(contrato|abogado)/, 'mod-contrato-full', 2],
          [/(calendario)/, 'mod-calendario', 3],
          [/(equipo|entrenar)/, 'mod-equipo', 3],
          [/(plantillas?)/, 'mod-plantillas', 3],
          [/(redes|viral)/, 'mod-redes', 3],
          [/(video ia|video con ia|capcut|pika|kling)/, 'mod-videoia', 3],
          [/(aprendizaje)/, 'mod-aprendizaje', 1],
          [/(bateria|ligero)/, 'mod-bateria', 1],
        ];

        function handleLocalCommand(raw) {
          const q = String(raw || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[¿?¡!.,;]/g, ' ');
          if (!q.trim()) return false;
          if (window.JARVIS_V4 && window.JARVIS_V4.handle(raw)) return true;

          const wantsMake = /\b(haceme|hazme|hace|haz|crea|creame|genera|generame|armame|arma|dame|preparame|escribeme|quiero)\b/.test(q);
          const mentionsVideo = /\b(video|videos|reel|tiktok|guion|caption|estado|estados|publicacion|post)\b/.test(q);
          const mentionsSell = /(vender|vende|venta|ventas|promocion|promo|anunciar|tienda|tiendas|mini|curso|plantilla)/.test(q);

          if (wantsMake && mentionsVideo && mentionsSell) {
            let product = 'tiendas';
            if (/mini/.test(q)) product = 'mini';
            else if (/curso/.test(q)) product = 'cursos';
            else if (/plantilla/.test(q)) product = 'plantillas';
            else if (/tienda|pagina|web/.test(q)) product = 'tiendas';
            else if (/videos? (para|de) negocio|edicion/.test(q)) product = 'videos';
            let platform = 'tiktok';
            if (/facebook|face\b/.test(q)) platform = 'facebook';
            else if (/instagram|insta\b|reel/.test(q)) platform = 'instagram';
            else if (/estado|estados|whatsapp/.test(q)) platform = 'estados';
            if (!hooks.social) return false;
            const r = hooks.social({ platform, product });
            const label = `${PRODUCT_INFO[product].name.toUpperCase()} · ${platform === 'estados' ? 'Wa estados' : platform.toUpperCase()}`;
            openModal(
              'Video listo',
              `
                <div class="gemini-meta-line">${escapeHtml(label)}</div>
                <div class="holo-sub-title">Guión</div>
                <div class="holo-output" style="max-height:none;">${escapeHtml(r.script)}</div>
                <div class="holo-sub-title">Caption</div>
                <div class="holo-output" style="max-height:none;">${escapeHtml(r.caption)}</div>
                <div class="holo-sub-title">Hashtags de matagalpa</div>
                <div class="holo-output" style="max-height:none;">${escapeHtml(r.tags)}</div>
                <button class="modal-btn primary" id="cmd-copy-all" type="button">Copiar todo</button>
                <button class="modal-btn" id="cmd-goto" type="button">Abrir en ventana 3</button>
              `,
              () => {
                document.getElementById('cmd-copy-all').addEventListener('click', (e) => copyTextSafe(r.all, e.currentTarget));
                document.getElementById('cmd-goto').addEventListener('click', () => { closeModal(); goToCard('mod-redes', 3); });
              }
            );
            speakText(`Listo. Su video para ${product === 'tiendas' ? 'vender tiendas' : 'vender ' + PRODUCT_INFO[product].name.toLowerCase()} está listo, con guión, caption y hashtags de Matagalpa.`);
            return true;
          }

          const ventana = q.match(/\bventana\s*(1|2|3|4|uno|dos|tres|cuatro)\b/);
          if (ventana && /\b(abre|abri|abrir|ve|ir|muestrame|llevame|mostrar|cambia|pasa)\b/.test(q)) {
            const n = { 1: 1, 2: 2, 3: 3, 4: 4, uno: 1, dos: 2, tres: 3, cuatro: 4 }[ventana[1]];
            showWindow(n);
            return true;
          }

          if (/\b(abre|abri|abrir|ve a|ir a|ir al|muestrame|llevame|mostrar)\b/.test(q)) {
            for (const [re, id, vent] of NAV_MAP) {
              if (re.test(q)) { goToCard(id, vent); return true; }
            }
          }
          return false;
        }

        /* ---------- Arranque: saludo con voz ---------- */
        const BOOT_MESSAGE = 'Sistemas listos. Todos los sistemas al 100%. ¿En qué trabajamos hoy para hacerlo millonario?';
        let bootSpoken = false;
        let bootGestureTried = false;

        function setBootHint(text) {
          const h = gid('boot-banner-hint');
          if (h) h.textContent = text;
        }

        function speakBoot(viaGesture) {
          const ok = speakText(BOOT_MESSAGE, {
            onstart: () => { bootSpoken = true; setBootHint('J.A.R.V.I.S. en línea · toque para repetir'); },
            onerror: () => { if (!viaGesture) setBootHint('Toque la pantalla para activar la voz de j.A.R.V.I.S.'); },
          });
          if (!ok && !state.sound) setBootHint('Audio apagado · actívalo arriba para escuchar a j.A.R.V.I.S.');
          return ok;
        }

        function initWindowsAndBoot() {
          const m = (location.hash || '').match(/^#v([1234])$/);
          showWindow(m ? (m[1] === '3' ? 4 : Number(m[1])) : 1, { keepScroll: true });

          // Botón VOZ de la barra superior
          const mic = gid('btn-mic');
          if (mic) {
            mic.addEventListener('click', () => {
              startDictation((t) => {
                promptInput.value = t;
                if (queryForm.requestSubmit) queryForm.requestSubmit();
                else queryForm.dispatchEvent(new Event('submit', { cancelable: true }));
              }, mic);
            });
          }

          // Banner + voz de arranque
          const banner = gid('boot-banner');
          gid('boot-banner-text').textContent = BOOT_MESSAGE;
          banner.classList.add('show');
          banner.addEventListener('click', () => speakBoot(true));
          banner.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); speakBoot(true); } });
          setTimeout(() => banner.classList.remove('show'), 9000);

          if ('speechSynthesis' in window) {
            speechSynthesis.onvoiceschanged = () => {};
            try { speechSynthesis.getVoices(); } catch (_) {}
          }
          // 1) intento directo al abrir; 2) si el navegador lo bloquea, en el primer toque
          // Con el Núcleo J.A.R.V.I.S. activo, el saludo lo da el núcleo (con la hora del día).
          if (window.JARVIS_CORE) { banner.classList.remove('show'); bootGestureTried = true; }
          else setTimeout(() => speakBoot(false), 350);
          const onFirstGesture = () => {
            if (bootGestureTried) return;
            bootGestureTried = true;
            if (!bootSpoken) speakBoot(true);
            ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => window.removeEventListener(ev, onFirstGesture, true));
          };
          ['pointerdown', 'touchstart', 'keydown', 'click'].forEach((ev) => window.addEventListener(ev, onFirstGesture, true));

          // Cambio de día con la app abierta
          let lastDay = localDayKey();
          setInterval(() => {
            const nowKey = localDayKey();
            if (nowKey !== lastDay) { lastDay = nowKey; renderAllModules(); }
          }, 60000);
        }

        function renderAllModules() {
          syncDineroHoy();
          renderHUD();
          renderDineroPro();
          renderQuote();
          renderContacts();
          renderReport();
          renderJefeAndMemory();
          renderContract();
          renderVideoScript();
          renderTemplate();
          renderNew();
        }

        renderAllModules();
        booted = true;
        // Puente para el Núcleo J.A.R.V.I.S. (public/jarvis-core.js)
        window.JARVIS_HOST = {
          showWindow: (n) => showWindow(n),
          goToCard,
          handleLocalCommand,
          toast,
          isSoundOff: () => !state.sound,
          registerSale: (client, usd, qty) => {
            return false; // herramientas de negocio desactivadas
            usd = Number(usd); if (!(usd > 0 && usd <= 100000)) return false;
            qty = Math.max(1, Math.min(999, Math.round(Number(qty) || 1)));
            if (state.dineroHoyDay !== localDayKey()) { state.dineroHoy = 0; state.dineroHoyDay = localDayKey(); }
            state.ventas += qty; state.dinero += usd; state.dineroHoy += usd;
            if (!Array.isArray(state.proSales)) state.proSales = [];
            state.proSales.push({ client: String(client || 'Venta Jarvis').slice(0, 60), usd, qty, ts: Date.now() });
            saveState(); renderAllModules(); playTone(840, 0.09);
            try { if (window.JARVIS_CRM) window.JARVIS_CRM.onSale(client); } catch (_) {}
            return true;
          },
          undoSale: () => {
            const l = Array.isArray(state.proSales) ? state.proSales.pop() : null; if (!l) return false;
            state.ventas = Math.max(0, state.ventas - (l.qty || 1)); state.dinero = Math.max(0, state.dinero - l.usd);
            if (localDayKey(l.ts) === localDayKey()) state.dineroHoy = Math.max(0, state.dineroHoy - l.usd);
            saveState(); renderAllModules(); return true;
          },
          addExpense: (usd) => {
            usd = Number(usd); if (!(usd > 0 && usd <= 100000)) return false;
            state.expenseUsd = (Number(state.expenseUsd) || 0) + usd;
            try { reportExpenseInput.value = String(state.expenseUsd); } catch (_) {}
            saveState(); renderAllModules(); return true;
          },
          useTokens: (n) => {
            if (!(n > 0)) return;
            state.tokens = clamp(state.tokens - n, 0, state.tokensMax);
            saveState();
            renderHUD();
          },
        };
        initWindowsAndBoot();
      })();
    
