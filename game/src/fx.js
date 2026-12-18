// fx.js — canvas particles, floating combat numbers, screen shake.
// Pure presentation: the engine never waits on anything in here.

const canvas = () => document.getElementById('fx-canvas');
let particles = [];
let rafId = null;
let lastTime = 0;

function loop(now) {
  const cv = canvas();
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const dt = Math.min(0.05, (now - lastTime) / 1000 || 0.016);
  lastTime = now;
  ctx.clearRect(0, 0, cv.width, cv.height);
  particles = particles.filter((p) => p.life > 0);
  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += p.gravity * dt;
    p.vx *= 0.985;
    const alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);
    p.rotation += p.spin * dt;
    ctx.fillStyle = p.color;
    if (p.shape === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -p.size); ctx.lineTo(p.size * 0.7, 0); ctx.lineTo(0, p.size); ctx.lineTo(-p.size * 0.7, 0);
      ctx.closePath(); ctx.fill();
    } else if (p.shape === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, p.size * (1.6 - alpha), 0, Math.PI * 2); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, p.size, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  if (particles.length > 0) {
    rafId = requestAnimationFrame(loop);
  } else {
    rafId = null;
    ctx.clearRect(0, 0, cv.width, cv.height);
  }
}

function ensureLoop() {
  if (rafId === null) {
    lastTime = performance.now();
    rafId = requestAnimationFrame(loop);
  }
}

export function burst(x, y, { count = 26, colors = ['#ffc93c', '#ff7a3c'], speed = 260, size = 5, gravity = 340, shape = 'diamond' } = {}) {
  if (particles.length > 420) particles.splice(0, particles.length - 420);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.35 + Math.random() * 0.85);
    particles.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - speed * 0.35,
      size: size * (0.5 + Math.random()),
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 0.55 + Math.random() * 0.6,
      maxLife: 1.1,
      gravity,
      shape,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 9,
    });
  }
  ensureLoop();
}

export function ringPulse(x, y, color = '#7ee06b') {
  particles.push({
    x, y, vx: 0, vy: 0, size: 46, color, life: 0.55, maxLife: 0.55,
    gravity: 0, shape: 'ring', rotation: 0, spin: 0,
  });
  ensureLoop();
}

export function victoryRain() {
  const colors = ['#ffc93c', '#ff7a3c', '#39c2ff', '#7ee06b', '#c792ff', '#ffffff'];
  for (let i = 0; i < 160; i++) {
    particles.push({
      x: Math.random() * 1280,
      y: -20 - Math.random() * 260,
      vx: (Math.random() - 0.5) * 90,
      vy: 90 + Math.random() * 170,
      size: 3.5 + Math.random() * 5,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 2.4 + Math.random() * 1.4,
      maxLife: 3.4,
      gravity: 60,
      shape: 'diamond',
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - 0.5) * 7,
    });
  }
  ensureLoop();
}

// Ambient embers drifting up from the table, always on during a duel.
let emberTimer = null;
export function startAmbientEmbers() {
  if (emberTimer) return;
  emberTimer = setInterval(() => {
    if (document.hidden) return;
    particles.push({
      x: 120 + Math.random() * 1040,
      y: 810,
      vx: (Math.random() - 0.5) * 24,
      vy: -26 - Math.random() * 42,
      size: 1.4 + Math.random() * 2.4,
      color: Math.random() < 0.7 ? '#ffb35c' : '#ff7a3c',
      life: 3.2 + Math.random() * 2,
      maxLife: 4.6,
      gravity: -6,
      shape: 'dot',
      rotation: 0,
      spin: 0,
    });
    ensureLoop();
  }, 240);
}

export function floatText(x, y, text, className = '') {
  const host = document.getElementById('floaters');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `floater ${className}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 1450);
}

export function shakeStage(strength = 1) {
  const stage = document.getElementById('stage');
  if (!stage) return;
  stage.classList.remove('shake', 'shake-hard');
  void stage.offsetWidth; // restart the animation
  stage.classList.add(strength > 1 ? 'shake-hard' : 'shake');
  setTimeout(() => stage.classList.remove('shake', 'shake-hard'), 520);
}

export function flashElement(el, className, ms = 600) {
  if (!el) return;
  el.classList.remove(className);
  void el.offsetWidth;
  el.classList.add(className);
  setTimeout(() => el.classList.remove(className), ms);
}

export function elementCenter(el) {
  if (!el) return { x: 640, y: 400 };
  const stage = document.getElementById('stage').getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const scaleX = 1280 / stage.width;
  const scaleY = 800 / stage.height;
  return {
    x: (r.left + r.width / 2 - stage.left) * scaleX,
    y: (r.top + r.height / 2 - stage.top) * scaleY,
  };
}
