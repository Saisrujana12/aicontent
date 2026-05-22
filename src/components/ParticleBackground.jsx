import React, { useRef, useEffect, useCallback } from 'react';
import './ParticleBackground.css';

const PARTICLE_COUNT = 80;
const CONNECTION_DISTANCE = 120;
const CURSOR_INFLUENCE_RADIUS = 200;
const CURSOR_FORCE = 0.015;
const BASE_SPEED = 0.3;

/* Accent palette – matches CSS custom properties */
const COLORS_DARK = [
  { r: 0, g: 210, b: 255 },   // --accent-teal  #00d2ff
  { r: 123, g: 47, b: 247 },  // --accent-purple #7b2ff7
  { r: 255, g: 45, b: 149 },  // --accent-pink   #ff2d95
];

const COLORS_LIGHT = [
  { r: 0, g: 170, b: 210 },   // softer teal
  { r: 110, g: 60, b: 200 },  // softer purple
  { r: 210, g: 50, b: 130 },  // softer pink
];

function createParticle(w, h, colors) {
  const color = colors[Math.floor(Math.random() * colors.length)];
  const angle = Math.random() * Math.PI * 2;
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    vx: Math.cos(angle) * BASE_SPEED * (0.5 + Math.random() * 0.5),
    vy: Math.sin(angle) * BASE_SPEED * (0.5 + Math.random() * 0.5),
    radius: 1 + Math.random(),
    color,
    alpha: 0.4 + Math.random() * 0.4,
  };
}

export default function ParticleBackground() {
  const canvasRef = useRef(null);
  const particlesRef = useRef([]);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const animFrameRef = useRef(null);

  /* Detect theme once per frame via attribute on <html> */
  const getIsDark = useCallback(() => {
    return document.documentElement.getAttribute('data-theme') !== 'light';
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    /* ---------- sizing ---------- */
    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    /* ---------- init particles ---------- */
    const isDark = getIsDark();
    const colors = isDark ? COLORS_DARK : COLORS_LIGHT;
    const w = window.innerWidth;
    const h = window.innerHeight;
    particlesRef.current = Array.from({ length: PARTICLE_COUNT }, () =>
      createParticle(w, h, colors),
    );

    /* ---------- mouse tracking ---------- */
    const onMouseMove = (e) => {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
    };
    window.addEventListener('mousemove', onMouseMove);

    /* ---------- resize handler ---------- */
    const onResize = () => {
      resize();
      /* Reposition any particles that ended up outside bounds */
      const nw = window.innerWidth;
      const nh = window.innerHeight;
      particlesRef.current.forEach((p) => {
        if (p.x > nw) p.x = nw * Math.random();
        if (p.y > nh) p.y = nh * Math.random();
      });
    };
    window.addEventListener('resize', onResize);

    /* ---------- animation loop ---------- */
    const draw = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const dark = getIsDark();
      const palette = dark ? COLORS_DARK : COLORS_LIGHT;

      ctx.clearRect(0, 0, vw, vh);

      const particles = particlesRef.current;
      const mx = mouseRef.current.x;
      const my = mouseRef.current.y;

      /* Update & draw particles */
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        /* Cursor attraction */
        const dxM = mx - p.x;
        const dyM = my - p.y;
        const distM = Math.sqrt(dxM * dxM + dyM * dyM);
        if (distM < CURSOR_INFLUENCE_RADIUS && distM > 0) {
          const force = (1 - distM / CURSOR_INFLUENCE_RADIUS) * CURSOR_FORCE;
          p.vx += dxM * force;
          p.vy += dyM * force;
        }

        /* Dampen velocity to prevent runaway speed */
        const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
        if (speed > BASE_SPEED * 2) {
          p.vx *= 0.98;
          p.vy *= 0.98;
        }

        /* Move */
        p.x += p.vx;
        p.y += p.vy;

        /* Wrap around edges */
        if (p.x < -10) p.x = vw + 10;
        else if (p.x > vw + 10) p.x = -10;
        if (p.y < -10) p.y = vh + 10;
        else if (p.y > vh + 10) p.y = -10;

        /* Refresh colour palette on theme change */
        if (
          p.color !== palette[0] &&
          p.color !== palette[1] &&
          p.color !== palette[2]
        ) {
          p.color = palette[Math.floor(Math.random() * palette.length)];
        }

        /* Draw particle */
        const { r, g, b } = p.color;
        const particleAlpha = dark ? p.alpha : p.alpha * 0.65;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${r},${g},${b},${particleAlpha})`;
        ctx.fill();
      }

      /* Draw connections */
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i];
          const bP = particles[j];
          const dx = a.x - bP.x;
          const dy = a.y - bP.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONNECTION_DISTANCE) {
            const opacity = (1 - dist / CONNECTION_DISTANCE) * (dark ? 0.15 : 0.1);
            const { r, g, b } = a.color;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(bP.x, bP.y);
            ctx.strokeStyle = `rgba(${r},${g},${b},${opacity})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }

      animFrameRef.current = requestAnimationFrame(draw);
    };

    animFrameRef.current = requestAnimationFrame(draw);

    /* ---------- cleanup ---------- */
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
    };
  }, [getIsDark]);

  return <canvas ref={canvasRef} className="particle-canvas" />;
}
