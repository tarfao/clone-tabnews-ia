// Tamanho lógico da cena (o canvas é escalado para telas de alta densidade)
const W = 800;
const H = 460;

// ---------- Geometria da cena ----------
const FLOOR_Y = 420;
const BENCH = { x1: 190, x2: 560, y: 300 };

const SHOULDER = { x: 275, y: 290 };
const UPPER_ARM = 60;
const FOREARM = 60;

// Trajetória da barra: embaixo (sobre o peito) -> em cima (braços esticados)
const BAR_BOTTOM = { x: 300, y: 262 };
const BAR_TOP = { x: 278, y: SHOULDER.y - (UPPER_ARM + FOREARM) + 2 };
const PLATE_RADIUS = 34;

// ---------- Física do movimento ----------
const PUSH_IMPULSE = 0.85; // velocidade ganha a cada toque no F
const GRAVITY = 2.2; // quanto o peso puxa para baixo
const MAX_SPEED = 1.6;
const LOWER_SPEED = 0.9; // descida controlada após completar a repetição

// Inicia a simulação no canvas. `onReps` recebe a contagem atualizada.
// Retorna uma função que para tudo (usada na limpeza do useEffect).
export function iniciarSupino(canvas, onReps) {
  const ctx = canvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  ctx.scale(dpr, dpr);

  const state = {
    progress: 0, // 0 = barra no peito, 1 = braços esticados
    velocity: 0,
    phase: "push", // "push" ou "lower"
    reps: 0,
    keyFlash: 0,
  };

  // ---------- Entrada ----------
  function push() {
    if (state.phase !== "push") return;
    state.velocity = Math.min(state.velocity + PUSH_IMPULSE, MAX_SPEED);
    state.keyFlash = 1;
  }

  function onKeyDown(e) {
    const key = e.key.toLowerCase();
    if (key === "f") {
      if (!e.repeat) push(); // precisa apertar várias vezes, segurar não vale
      e.preventDefault();
    } else if (key === "r") {
      state.reps = 0;
      onReps(0);
    }
  }

  window.addEventListener("keydown", onKeyDown);
  // Toque/clique na cena também funciona (útil no celular)
  canvas.addEventListener("pointerdown", push);

  // ---------- Atualização ----------
  function update(dt) {
    state.keyFlash = Math.max(0, state.keyFlash - dt * 5);

    if (state.phase === "push") {
      state.velocity -= GRAVITY * dt;
      state.progress += state.velocity * dt;

      if (state.progress <= 0) {
        state.progress = 0;
        state.velocity = 0;
      }

      if (state.progress >= 1) {
        state.progress = 1;
        state.velocity = 0;
        state.phase = "lower";
        countRep();
      }
    } else {
      state.progress -= LOWER_SPEED * dt;
      if (state.progress <= 0) {
        state.progress = 0;
        state.phase = "push";
      }
    }
  }

  function countRep() {
    state.reps += 1;
    onReps(state.reps);
  }

  // ---------- Desenho ----------
  function line(x1, y1, x2, y2) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  function circle(x, y, r, fill = false) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    fill ? ctx.fill() : ctx.stroke();
  }

  const lerp = (a, b, t) => a + (b - a) * t;
  // Suaviza o início e o fim do movimento
  const ease = (t) => t * t * (3 - 2 * t);

  // Cinemática inversa de 2 segmentos: acha o cotovelo entre ombro e mão
  function elbowFor(shoulder, hand) {
    const dx = hand.x - shoulder.x;
    const dy = hand.y - shoulder.y;
    const d = Math.min(Math.hypot(dx, dy), UPPER_ARM + FOREARM - 0.01);
    const a = (UPPER_ARM ** 2 - FOREARM ** 2 + d ** 2) / (2 * d);
    const h = Math.sqrt(Math.max(0, UPPER_ARM ** 2 - a ** 2));
    const ux = dx / d;
    const uy = dy / d;
    const mx = shoulder.x + ux * a;
    const my = shoulder.y + uy * a;
    // Escolhe o cotovelo apontando para baixo / em direção aos pés
    return { x: mx - uy * h, y: my + ux * h };
  }

  function drawBench() {
    ctx.lineWidth = 4;
    line(BENCH.x1, BENCH.y, BENCH.x2, BENCH.y);
    ctx.lineWidth = 3;
    line(BENCH.x1 + 30, BENCH.y, BENCH.x1 + 30, FLOOR_Y);
    line(BENCH.x2 - 30, BENCH.y, BENCH.x2 - 30, FLOOR_Y);
    ctx.lineWidth = 2;
    line(40, FLOOR_Y, W - 40, FLOOR_Y);
  }

  function drawPerson(bar) {
    ctx.lineWidth = 4;

    // Cabeça
    circle(228, 282, 15);

    // Tronco (ombro -> quadril)
    const hip = { x: 430, y: 290 };
    line(244, 288, hip.x, hip.y);

    // Pernas dobradas com os pés no chão
    const knee = { x: 505, y: 245 };
    const foot = { x: 540, y: FLOOR_Y };
    line(hip.x, hip.y, knee.x, knee.y);
    line(knee.x, knee.y, foot.x, foot.y);
    line(foot.x, foot.y, foot.x + 18, foot.y);

    // Braços
    const elbow = elbowFor(SHOULDER, bar);
    line(SHOULDER.x, SHOULDER.y, elbow.x, elbow.y);
    line(elbow.x, elbow.y, bar.x, bar.y);
  }

  function drawBar(bar) {
    // Vista lateral: a anilha é um círculo e a barra um ponto no centro
    ctx.lineWidth = 4;
    circle(bar.x, bar.y, PLATE_RADIUS);
    ctx.lineWidth = 2;
    circle(bar.x, bar.y, PLATE_RADIUS - 9);
    circle(bar.x, bar.y, 5, true);
  }

  function drawMeter() {
    // Medidor vertical de altura da barra
    const x = 690;
    const top = 120;
    const bottom = 300;
    const y = lerp(bottom, top, state.progress);

    ctx.lineWidth = 2;
    line(x, top, x, bottom);
    line(x - 10, top, x + 10, top);
    line(x - 6, bottom, x + 6, bottom);
    ctx.lineWidth = 6;
    line(x, bottom, x, y);

    ctx.font = "12px ui-monospace, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillText("TOPO", x, top - 12);
  }

  function drawKey() {
    // Tecla F que "afunda" ao ser pressionada
    const x = 670;
    const y = 340;
    const s = 40;
    const press = state.keyFlash * 4;

    ctx.lineWidth = 2;
    ctx.strokeRect(x, y + press, s, s);
    if (state.keyFlash > 0.5) ctx.fillRect(x, y + press, s, s);

    ctx.fillStyle = state.keyFlash > 0.5 ? "#fff" : "#000";
    ctx.font = "bold 20px ui-monospace, Menlo, Consolas, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("F", x + s / 2, y + s / 2 + press + 1);
    ctx.fillStyle = "#000";
    ctx.textBaseline = "alphabetic";
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = "#000";
    ctx.fillStyle = "#000";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const t = ease(state.progress);
    const bar = {
      x: lerp(BAR_BOTTOM.x, BAR_TOP.x, t),
      y: lerp(BAR_BOTTOM.y, BAR_TOP.y, t),
    };

    drawBench();
    drawPerson(bar);
    drawBar(bar);
    drawMeter();
    drawKey();
  }

  // ---------- Loop ----------
  let last = performance.now();
  let frame = requestAnimationFrame(loop);
  function loop(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    update(dt);
    draw();
    frame = requestAnimationFrame(loop);
  }

  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener("keydown", onKeyDown);
    canvas.removeEventListener("pointerdown", push);
  };
}
