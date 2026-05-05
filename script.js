/* ===== PREVENT DRAG & SELECT ===== */
document.addEventListener('dragstart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());

/* ===== DEVICE DETECTION ===== */
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

/* ===== CURSOR ===== */
const dot = document.getElementById('cursorDot');
let mx = -9999, my = -9999;
let cdx = mx, cdy = my;

if (!isTouchDevice) {
    document.addEventListener('mousemove', e => {
        mx = e.clientX;
        my = e.clientY;
    });

    (function moveDot() {
        cdx += (mx - cdx) * 0.15;
        cdy += (my - cdy) * 0.15;
        dot.style.left = cdx + 'px';
        dot.style.top = cdy + 'px';
        requestAnimationFrame(moveDot);
    })();
} else {
    dot.style.display = 'none';
    document.addEventListener('touchmove', e => {
        const t = e.touches[0];
        mx = t.clientX;
        my = t.clientY;
    }, { passive: true });
    document.addEventListener('touchend', () => {
        mx = -9999;
        my = -9999;
    });
}

/* ===== CLOCK ===== */
const clockEl = document.getElementById('clock');
function tick() {
    const d = new Date();
    clockEl.textContent =
        String(d.getHours()).padStart(2, '0') + ':' +
        String(d.getMinutes()).padStart(2, '0') + ':' +
        String(d.getSeconds()).padStart(2, '0');
}
tick();
setInterval(tick, 1000);

/* ===== STAR FIELD ===== */
const canvas = document.getElementById('starsCanvas');
const ctx = canvas.getContext('2d');

const PUSH_RADIUS = 100;
const PUSH_STRENGTH = 0.2;
const FRICTION = 0.9;
const SPRING = 0.001;
const DENSITY = isTouchDevice ? 0.00012 : 0.0002;

let stars = [];
let dpr = 1;
let logW = 0, logH = 0;

function getStarCount() {
    return Math.max(60, Math.min(500, Math.floor(logW * logH * DENSITY)));
}

function createStar(fadeIn) {
    const bx = Math.random() * logW;
    const by = Math.random() * logH;
    return {
        baseX: bx, baseY: by,
        x: bx, y: by,
        vx: 0, vy: 0,
        r: Math.random() * 1.2 + 0.2,
        base: Math.random() * 0.5 + 0.15,
        phase: Math.random() * Math.PI * 2,
        speed: Math.random() * 0.0004 + 0.0002,
        driftX: (Math.random() - 0.5) * 0.015,
        driftY: (Math.random() - 0.5) * 0.008,
        alpha: fadeIn ? 0 : 1
    };
}

function setupCanvas() {
    dpr = window.devicePixelRatio || 1;
    logW = window.innerWidth;
    logH = window.innerHeight;
    canvas.width = logW * dpr;
    canvas.height = logH * dpr;
    canvas.style.width = logW + 'px';
    canvas.style.height = logH + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function initStars() {
    const need = getStarCount();
    stars = [];
    for (let i = 0; i < need; i++) {
        stars.push(createStar(true));
    }
}

setupCanvas();
initStars();

// smooth resize — lerp stars to new positions
let oldW, oldH;
window.addEventListener('resize', () => {
    oldW = logW;
    oldH = logH;
    setupCanvas();

    const need = getStarCount();

    // trim excess
    while (stars.length > need) stars.pop();
    // add missing — fade in so they don't pop
    while (stars.length < need) {
        stars.push(createStar(true));
    }

    // reposition stars for new viewport
    for (const s of stars) {
        // if star is within old bounds, scale proportionally
        if (s.x >= 0 && s.x <= oldW && s.y >= 0 && s.y <= oldH) {
            const sx = logW / (oldW || logW);
            const sy = logH / (oldH || logH);
            s.baseX *= sx;
            s.baseY *= sy;
            s.x *= sx;
            s.y *= sy;
        }
        // if star ends up outside new viewport, relocate it
        if (s.x < 0 || s.x > logW || s.y < 0 || s.y > logH) {
            s.baseX = Math.random() * logW;
            s.baseY = Math.random() * logH;
            s.x = s.baseX;
            s.y = s.baseY;
            s.alpha = 0;
        }
        s.vx = 0;
        s.vy = 0;
    }
});

/* ===== SHOOTING STARS / COMETS ===== */
const comets = [];
let tabVisible = true;
let nextCometAt = performance.now() + 10000 + Math.random() * 15000;

document.addEventListener('visibilitychange', () => {
    tabVisible = !document.hidden;
    if (tabVisible) {
        nextCometAt = performance.now() + 10000 + Math.random() * 15000;
        comets.length = 0;
    }
});

function spawnComet() {
    const edge = Math.random();
    let x, y, angle;
    if (edge < 0.35) {
        // from top edge, fly downward at varied angles
        x = logW * 0.1 + Math.random() * logW * 0.8;
        y = -20;
        angle = Math.PI * 0.25 + Math.random() * 0.5;
    } else if (edge < 0.6) {
        // from left edge, fly rightward
        x = -20;
        y = Math.random() * logH * 0.5;
        angle = -0.15 + Math.random() * 0.5;
    } else if (edge < 0.85) {
        // from right edge, fly leftward
        x = logW + 20;
        y = Math.random() * logH * 0.5;
        angle = Math.PI - 0.35 + Math.random() * 0.5;
    } else {
        // from top-right corner diagonally
        x = logW * 0.6 + Math.random() * logW * 0.4;
        y = -20;
        angle = Math.PI * 0.55 + Math.random() * 0.3;
    }
    const speed = 2.5 + Math.random() * 2.5;
    comets.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        decay: 0.002 + Math.random() * 0.003,
        length: 120 + Math.random() * 250
    });
}

let time = 0;

function draw() {
    ctx.clearRect(0, 0, logW, logH);
    time++;

    for (const s of stars) {
        s.baseX += s.driftX;
        s.baseY += s.driftY;
        if (s.baseX < -10) { s.baseX = logW + 10; s.x = s.baseX; s.alpha = 0; }
        if (s.baseX > logW + 10) { s.baseX = -10; s.x = s.baseX; s.alpha = 0; }
        if (s.baseY < -10) { s.baseY = logH + 10; s.y = s.baseY; s.alpha = 0; }
        if (s.baseY > logH + 10) { s.baseY = -10; s.y = s.baseY; s.alpha = 0; }

        const sdx = s.x - mx;
        const sdy = s.y - my;
        const dist = Math.sqrt(sdx * sdx + sdy * sdy);
        if (dist < PUSH_RADIUS && dist > 0) {
            const force = ((PUSH_RADIUS - dist) / PUSH_RADIUS) * PUSH_STRENGTH;
            s.vx += (sdx / dist) * force;
            s.vy += (sdy / dist) * force;
        }

        s.vx += (s.baseX - s.x) * SPRING;
        s.vy += (s.baseY - s.y) * SPRING;
        s.vx *= FRICTION;
        s.vy *= FRICTION;
        s.x += s.vx;
        s.y += s.vy;

        // fade in new stars
        if (s.alpha < 1) s.alpha = Math.min(1, s.alpha + 0.01);

        const flicker = s.base + Math.sin(time * s.speed * 60 + s.phase) * 0.08;
        const opacity = Math.max(0.05, Math.min(flicker, 0.7)) * s.alpha;

        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${opacity})`;
        ctx.fill();
    }

    // comet spawning — only when tab visible, max 1
    const now = performance.now();
    if (tabVisible && comets.length === 0 && now > nextCometAt) {
        spawnComet();
        nextCometAt = now + 3000 + Math.random() * 6000;
    }

    for (let i = comets.length - 1; i >= 0; i--) {
        const c = comets[i];
        c.x += c.vx;
        c.y += c.vy;
        c.life -= c.decay;

        if (c.life <= 0) {
            comets.splice(i, 1);
            continue;
        }

        const mag = Math.sqrt(c.vx * c.vx + c.vy * c.vy);
        const tailX = c.x - (c.vx / mag) * c.length;
        const tailY = c.y - (c.vy / mag) * c.length;

        const grad = ctx.createLinearGradient(tailX, tailY, c.x, c.y);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(1, `rgba(255,255,255,${c.life * 0.6})`);

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(c.x, c.y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // small bright head glow
        ctx.beginPath();
        ctx.arc(c.x, c.y, 0.8, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${c.life * 0.5})`;
        ctx.fill();
    }

    requestAnimationFrame(draw);
}
draw();

/* ===== PLAYER (placeholder) ===== */
const playBtn = document.getElementById('playBtn');
const progress = document.getElementById('playerProgress');
let playing = false;
let prog = 0;

playBtn.addEventListener('click', () => {
    playing = !playing;
    const icon = playBtn.querySelector('i');
    icon.classList.toggle('fa-play', !playing);
    icon.classList.toggle('fa-pause', playing);
});

setInterval(() => {
    if (playing) {
        prog += 0.15;
        if (prog > 100) prog = 0;
        progress.style.width = prog + '%';
    }
}, 200);
