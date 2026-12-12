import React, { useEffect, useRef, useState } from 'react';

/**
 * EnergyOrb — a calm, luminous "listening" presence.
 *
 * Two stacked canvases on a #05030e stage:
 *  - back:  2D starfield (seeded, depth-scaled drift + sine twinkle, 'screen' compositing)
 *  - front: raw WebGL1 full-screen triangle drawing an analytic sphere filled with
 *           two layers of 5-octave value-noise fbm smoke, fresnel, top light, rim and halo.
 *
 * Zero dependencies beyond React. Pauses when off-screen or the tab is hidden,
 * renders one still frame under prefers-reduced-motion, and cleans up on unmount.
 */
export interface EnergyOrbProps {
  /** Global time multiplier for every motion in the scene. Default 1. */
  speed?: number;
  /** Target hue rotation in degrees (0 = violet, -70 = aqua, +75 = magenta). Eases ~800ms. Default 0. */
  hue?: number;
  /** Base glow intensity for fresnel, rim and halo. Pointer proximity adds up to +40%. Default 1. */
  glow?: number;
  /** Star count multiplier on top of viewport area / 4200. 0 hides the starfield. Default 1. */
  starDensity?: number;
  /** Sphere radius in min(width, height) units. Default 0.25. */
  radius?: number;
  /** Vertical position of the sphere's centre, as a fraction from the top. Default 0.4 (60% height measured from the bottom). */
  orbY?: number;
  className?: string;
  children?: React.ReactNode;
  /** Called once per resize with the star count actually in use. */
  onStarCount?: (count: number) => void;
}

const SHADER_DPR = 1.75;
const STAR_DPR = 1.5;
/** Below 720px the radius is this fraction of the stage width. */
export const MOBILE_RADIUS = 0.3;

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform float uT;
uniform vec2 uR;
uniform float uHue;
uniform float uGlow;
uniform float uRad;
uniform float uCy;

float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i + vec3(0.0, 0.0, 0.0)), hash(i + vec3(1.0, 0.0, 0.0)), f.x),
        mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x),
        mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 5; i++) {
    s += a * noise(p);
    p = p * 2.03 + 1.7;
    a *= 0.5;
  }
  return s;
}
// Rodrigues rotation of a colour around the grey axis (1,1,1).
vec3 hueRotate(vec3 c, float a) {
  vec3 k = vec3(0.57735027);
  float ca = cos(a);
  return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
}

void main() {
  float m = min(uR.x, uR.y);
  vec2 centre = vec2(0.5 * uR.x, uCy * uR.y);
  vec2 p = (gl_FragCoord.xy - centre) / m;
  float R = uRad;
  float r = length(p);
  vec3 veil = vec3(158.0, 153.0, 250.0) / 255.0;

  if (r < R) {
    float z = sqrt(R * R - r * r);
    vec3 n = vec3(p, z) / R;
    float a = uT * 0.15;
    float ca = cos(a), sa = sin(a);
    vec3 nr = vec3(n.x * ca + n.z * sa, n.y, -n.x * sa + n.z * ca);

    float f1 = fbm(nr * 2.6 + vec3(0.0, -uT * 0.12, 0.0));
    float f2 = fbm(nr * 4.5 + vec3(-0.08 * uT, 0.0, 0.05 * uT) + f1 * 1.8);

    vec3 deep = vec3(10.0, 5.0, 31.0) / 255.0;
    vec3 mid = vec3(56.0, 41.0, 140.0) / 255.0;
    vec3 col = mix(deep, mid, clamp(f1 * 1.2, 0.0, 1.0));
    col = mix(col, veil, smoothstep(0.35, 0.75, f2) * 0.65);

    float fres = pow(1.0 - z / R, 2.2) * 1.1;
    col += veil * fres * 0.45 * uGlow;
    col += veil * pow(max(dot(n, normalize(vec3(0.0, 0.7, 0.7))), 0.0), 3.0) * 0.35;
    col += veil * smoothstep(R - 0.03, R, r) * 0.45 * uGlow;

    // soften the silhouette over ~1.5px so the disc meets the halo cleanly
    float edge = clamp((R - r) * m / 1.5, 0.0, 1.0);
    float halo = 0.85 * uGlow;
    gl_FragColor = vec4(hueRotate(col, uHue), mix(halo, 1.0, edge));
  } else {
    float h = exp(-(r - R) * 14.0) * uGlow;
    gl_FragColor = vec4(hueRotate(veil, uHue), clamp(h * 0.85, 0.0, 1.0));
  }
}
`;

type Star = { x: number; y: number; depth: number; phase: number };

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeStars(count: number): Star[] {
  const rand = mulberry32(0x5eed + count);
  return Array.from({ length: count }, () => ({
    x: rand(),
    y: rand(),
    depth: 0.25 + rand() * 0.75,
    phase: rand() * Math.PI * 2,
  }));
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('[EnergyOrb] shader error', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduced;
}

export const EnergyOrb: React.FC<EnergyOrbProps> = ({
  speed = 1,
  hue = 0,
  glow = 1,
  starDensity = 1,
  radius = 0.25,
  orbY = 0.4,
  className = '',
  children,
  onStarCount,
}) => {
  const stageRef = useRef<HTMLDivElement>(null);
  const starRef = useRef<HTMLCanvasElement>(null);
  const glRef = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);
  const hueSync = useRef<null | (() => void)>(null);

  // Live values read by the render loop without restarting it.
  const live = useRef({ speed, hue, glow, starDensity, radius, orbY, onStarCount });
  live.current = { speed, hue, glow, starDensity, radius, orbY, onStarCount };

  useEffect(() => {
    const stage = stageRef.current;
    const starCanvas = starRef.current;
    const glCanvas = glRef.current;
    if (!stage || !starCanvas || !glCanvas) return;

    const ctx2d = starCanvas.getContext('2d');
    const gl = glCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false }) as WebGLRenderingContext | null;

    // ---------- WebGL setup ----------
    let program: WebGLProgram | null = null;
    let buffer: WebGLBuffer | null = null;
    let u: Record<string, WebGLUniformLocation | null> = {};
    if (gl) {
      const vs = compile(gl, gl.VERTEX_SHADER, VERT);
      const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
      program = gl.createProgram();
      if (vs && fs && program) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) program = null;
      } else program = null;
      if (program) {
        gl.useProgram(program);
        buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(program, 'aPos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        for (const k of ['uT', 'uR', 'uHue', 'uGlow', 'uRad', 'uCy']) u[k] = gl.getUniformLocation(program, k);
        gl.enable(gl.BLEND);
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.clearColor(0, 0, 0, 0);
      }
    }
    if (!program) setWebglFailed(true);

    // ---------- sizing ----------
    let w = 0;
    let h = 0;
    let stars: Star[] = [];
    let starDpr = 1;
    const resize = () => {
      const rect = stage.getBoundingClientRect();
      w = Math.max(1, rect.width);
      h = Math.max(1, rect.height);
      const sDpr = Math.min(window.devicePixelRatio || 1, SHADER_DPR);
      glCanvas.width = Math.round(w * sDpr);
      glCanvas.height = Math.round(h * sDpr);
      starDpr = Math.min(window.devicePixelRatio || 1, STAR_DPR);
      starCanvas.width = Math.round(w * starDpr);
      starCanvas.height = Math.round(h * starDpr);
      const count = Math.round(((w * h) / 4200) * Math.max(0, live.current.starDensity));
      if (count !== stars.length) stars = makeStars(Math.min(count, 1200));
      live.current.onStarCount?.(stars.length);
      if (gl && program) gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      if (!running) drawFrame(lastT);
    };

    // ---------- state ----------
    let curHue = (live.current.hue * Math.PI) / 180;
    let prox = 0;
    let pointer: { x: number; y: number } | null = null;
    let simT = reduced ? 6 : 0; // reduced motion shows a settled still frame
    let lastT = simT;
    let lastNow = performance.now();
    let raf = 0;
    let running = false;
    let visible = true;
    let inView = true;

    const geometry = () => {
      const m = Math.min(w, h);
      // Below 720px the sphere follows the viewport width (0.3 * width) so its halo never crops.
      const rad = w < 720 ? (w * MOBILE_RADIUS) / m : live.current.radius;
      return { m, rad, cx: w / 2, cy: live.current.orbY * h };
    };

    const drawStars = (t: number, dt: number) => {
      if (!ctx2d) return;
      const { speed: spd } = live.current;
      const hueDeg = 252 + (curHue * 180) / Math.PI;
      ctx2d.setTransform(starDpr, 0, 0, starDpr, 0, 0);
      ctx2d.clearRect(0, 0, w, h);
      ctx2d.globalCompositeOperation = 'screen';
      for (const s of stars) {
        s.x += 0.0022 * s.depth * spd * dt;
        s.y -= 0.0008 * s.depth * spd * dt;
        if (s.x > 1) s.x -= 1;
        if (s.y < 0) s.y += 1;
        const a = 0.58 + 0.24 * Math.sin(t * (0.8 + s.depth) + s.phase);
        const light = 72 + s.depth * 20;
        ctx2d.fillStyle = `hsla(${hueDeg.toFixed(1)}, 84%, ${light.toFixed(0)}%, ${(a * s.depth).toFixed(3)})`;
        ctx2d.beginPath();
        ctx2d.arc(s.x * w, s.y * h, 0.35 + s.depth * 1.05, 0, Math.PI * 2);
        ctx2d.fill();
      }
      ctx2d.globalCompositeOperation = 'source-over';
    };

    const drawOrb = (t: number) => {
      if (!gl || !program) return;
      const { m, rad, cx, cy } = geometry();
      // Pointer proximity (in sphere radii beyond the rim) boosts glow by up to +40%.
      let target = 0;
      if (pointer) {
        const d = Math.hypot(pointer.x - cx, pointer.y - cy) / m;
        target = Math.max(0, Math.min(1, 1 - (d - rad) / (rad * 1.6)));
      }
      prox += (target - prox) * 0.08;
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(u.uT, t);
      gl.uniform2f(u.uR, glCanvas.width, glCanvas.height);
      gl.uniform1f(u.uHue, curHue);
      gl.uniform1f(u.uGlow, live.current.glow * (1 + 0.4 * prox));
      gl.uniform1f(u.uRad, rad);
      gl.uniform1f(u.uCy, 1 - live.current.orbY); // GL y grows upward
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const drawFrame = (t: number, dt = 0) => {
      drawStars(t, dt);
      drawOrb(t);
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;
      simT += dt * live.current.speed;
      lastT = simT;
      const targetHue = (live.current.hue * Math.PI) / 180;
      curHue += (targetHue - curHue) * 0.06;
      drawFrame(simT, dt);
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || reduced || !visible || !inView) return;
      running = true;
      lastNow = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    // Hue changes while paused / reduced: snap and redraw one frame.
    hueSync.current = () => {
      if (running) return;
      curHue = (live.current.hue * Math.PI) / 180;
      drawFrame(lastT);
    };

    const onPointer = (e: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const onLeave = () => { pointer = null; };
    const onVisibility = () => {
      visible = document.visibilityState === 'visible';
      visible ? start() : stop();
    };

    const ro = new ResizeObserver(resize);
    ro.observe(stage);
    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      inView ? start() : stop();
    });
    io.observe(stage);
    window.addEventListener('pointermove', onPointer, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('visibilitychange', onVisibility);

    resize();
    drawFrame(simT);
    start();

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onPointer);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      hueSync.current = null;
      if (gl) {
        if (buffer) gl.deleteBuffer(buffer);
        if (program) gl.deleteProgram(program);
      }
    };
  }, [reduced]);

  useEffect(() => { hueSync.current?.(); }, [hue, glow, radius, orbY]);

  return (
    <div
      ref={stageRef}
      className={`${/\b(absolute|fixed|sticky)\b/.test(className) ? '' : 'relative '}overflow-hidden bg-[#05030e] ${className}`}
    >
      <canvas ref={starRef} aria-hidden="true" className="absolute inset-0 h-full w-full pointer-events-none" />
      <canvas
        ref={glRef}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full pointer-events-none transition-opacity duration-700 ${webglFailed ? 'opacity-0' : 'opacity-100'}`}
      />
      {webglFailed && (
        // No WebGL: a static gradient sphere keeps the composition intact.
        <div
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
          style={{
            top: `${orbY * 100}%`,
            width: `min(${radius * 200}vw, ${radius * 200}vh)`,
            height: `min(${radius * 200}vw, ${radius * 200}vh)`,
            background: 'radial-gradient(circle at 50% 35%, #9e99fa 0%, #38298c 45%, #0a051f 75%)',
            boxShadow: '0 0 80px 10px rgba(158,153,250,0.35)',
            filter: `hue-rotate(${hue}deg)`,
          }}
        />
      )}
      {children}
    </div>
  );
};

/* ---------------- Parts ---------------- */

export type OrbSwatch = { id: string; label: string; hue: number; color: string };

export const DEFAULT_SWATCHES: OrbSwatch[] = [
  { id: 'violet', label: 'Violet', hue: 0, color: '#9d98fb' },
  { id: 'aqua', label: 'Aqua', hue: -70, color: '#6fd3f0' },
  { id: 'magenta', label: 'Magenta', hue: 75, color: '#e58ce8' },
];

/** Round swatch buttons that set the orb's target hue. aria-pressed marks the active one. */
export const OrbSwatches: React.FC<{
  value: number;
  onChange: (hue: number) => void;
  swatches?: OrbSwatch[];
  className?: string;
}> = ({ value, onChange, swatches = DEFAULT_SWATCHES, className = '' }) => (
  <div role="group" aria-label="Orb colour" className={`flex gap-3 ${className}`}>
    {swatches.map((s) => {
      const active = s.hue === value;
      return (
        <button
          key={s.id}
          type="button"
          aria-pressed={active}
          aria-label={`${s.label} orb`}
          title={s.label}
          onClick={() => onChange(s.hue)}
          className={`h-9 w-9 rounded-full border transition-[transform,opacity] duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9d98fb] ${
            active ? 'scale-110 opacity-100 border-[#ecebff]' : 'opacity-60 hover:opacity-100 border-[#ecebff]/20'
          }`}
          style={{ background: `radial-gradient(circle at 35% 30%, #ffffff 0%, ${s.color} 38%, #120b33 100%)` }}
        />
      );
    })}
  </div>
);

/** A blurred caption strip of mono-labelled facts. Below 720px only the first fact shows. */
export const OrbCaption: React.FC<{ facts: { label: string; value: React.ReactNode }[]; className?: string }> = ({
  facts,
  className = '',
}) => (
  <dl className={`flex items-center justify-center gap-10 border-t border-[#ecebff]/10 bg-[#05030e]/45 px-6 py-4 backdrop-blur-md ${className}`}>
    {facts.map((f, i) => (
      <div key={f.label} className={`${i > 0 ? 'hidden min-[720px]:flex' : 'flex'} items-baseline gap-3`}>
        <dt className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#9d98fb]">{f.label}</dt>
        <dd className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-[#ecebff]/75">{f.value}</dd>
      </div>
    ))}
  </dl>
);

export default EnergyOrb;
