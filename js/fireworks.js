/**
 * Fireworks Canvas Engine + Confetti.js Celebration Orchestrator
 * Persists continuously until stop() is called (e.g., when user clicks "Lanjut").
 */
const FireworksEngine = (() => {
  const canvas = document.getElementById('fireworksCanvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  let rockets = [];
  let particles = [];
  let rafId = null;
  let isActive = false;
  let confettiTimer = null;

  const COLORS = ['#ff3b3f', '#ff5a5f', '#fbbf24', '#ffffff', '#fb7185', '#f59e0b', '#fecdd3'];

  function resize() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }

  window.addEventListener('resize', resize);
  resize();

  function spawnRocket() {
    if (!canvas) return;
    const x = canvas.width * (0.12 + Math.random() * 0.76);
    const y = canvas.height + 10;
    const targetY = canvas.height * (0.12 + Math.random() * 0.38);
    const speed = 9 + Math.random() * 4.5;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.25;
    rockets.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      targetY,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    });
  }

  function explode(x, y, baseColor) {
    const count = 48 + Math.floor(Math.random() * 24);
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
      const speed = 1.8 + Math.random() * 5.8;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        alpha: 1,
        decay: 0.014 + Math.random() * 0.015,
        radius: 2 + Math.random() * 2.5,
        color: Math.random() > 0.35 ? baseColor : COLORS[Math.floor(Math.random() * COLORS.length)],
      });
    }
  }

  function loop() {
    if (!ctx || !canvas) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (isActive && Math.random() < 0.085) {
      spawnRocket();
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.08;

      ctx.beginPath();
      ctx.arc(r.x, r.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = r.color;
      ctx.fill();

      if (r.y <= r.targetY || r.vy >= 0) {
        explode(r.x, r.y, r.color);
        rockets.splice(i, 1);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.065;
      p.vx *= 0.985;
      p.alpha -= p.decay;

      if (p.alpha <= 0) {
        particles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.restore();
    }

    if (isActive || rockets.length > 0 || particles.length > 0) {
      rafId = requestAnimationFrame(loop);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      rafId = null;
    }
  }

  function startFireworks() {
    resize();
    isActive = true;
    spawnRocket();
    spawnRocket();
    if (!rafId) {
      rafId = requestAnimationFrame(loop);
    }
  }

  function fireConfettiBurst() {
    if (typeof window.confetti !== 'function') return;
    const colors = ['#ff3b3f', '#e11d48', '#fbbf24', '#ffffff', '#fda4af'];
    window.confetti({
      particleCount: 75,
      angle: 60,
      spread: 65,
      origin: { x: 0.05, y: 0.72 },
      colors,
    });
    window.confetti({
      particleCount: 75,
      angle: 120,
      spread: 65,
      origin: { x: 0.95, y: 0.72 },
      colors,
    });
  }

  function startConfettiLoop() {
    if (typeof window.confetti !== 'function') return;
    const colors = ['#ff3b3f', '#e11d48', '#fbbf24', '#ffffff', '#fda4af'];
    window.confetti({
      particleCount: 110,
      spread: 90,
      origin: { y: 0.56 },
      colors,
    });
    if (confettiTimer) clearInterval(confettiTimer);
    confettiTimer = setInterval(() => {
      if (!isActive) return;
      fireConfettiBurst();
    }, 1500);
  }

  function celebrate(effectType = 'both') {
    stop();
    isActive = true;
    if (effectType === 'confetti') {
      startConfettiLoop();
    } else if (effectType === 'fireworks') {
      startFireworks();
    } else {
      startConfettiLoop();
      startFireworks();
    }
  }

  function stop() {
    isActive = false;
    rockets = [];
    particles = [];
    if (confettiTimer) {
      clearInterval(confettiTimer);
      confettiTimer = null;
    }
    if (typeof window.confetti === 'function' && typeof window.confetti.reset === 'function') {
      window.confetti.reset();
    }
    if (ctx && canvas) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  return {
    celebrate,
    stop,
  };
})();
