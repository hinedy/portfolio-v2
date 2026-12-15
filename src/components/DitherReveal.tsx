import { useEffect, useRef, useState, type CSSProperties } from "react";

/* DitherReveal — a dependency-free WebGL port of the image-wave-reveal
   component (github.com/hinedy/image-wave-reveal).

   - Two-tone Bayer 4x4 dither, using two colours from the site palette
     (defaults: --ink on --paper). No greys, no third colour.
   - Motion matches the image-wave-reveal playground's default controls:
     reveal radius 0.5, softness 1, pixel size 2, wave speed 0.2, wave
     frequency 0.7, wave amplitude 0.5, mouse radius 0.5. At frequency 0.7 the
     wave is one long, slow sway across the image, not a ripple pattern.
   - Still until the pointer arrives: the wave's clock only runs while the
     pointer is over the image, so nothing animates on load or idle, and the
     image doesn't slide when the pointer enters.
   - The reveal is very faint: the source's own colours, lifted toward
     --paper and calmed (`soft`), shown at a fraction of full strength
     (`strength`), so it stays close to the dithered view.
   - `wave` scales the motion (0 = none, 1 = the playground defaults).
   - prefers-reduced-motion: the dithered still frame only; hover fades in
     the same faint colour with no motion.
   - No WebGL: falls back to a plain <img> (or nothing for a canvas source).

   Keep this file identical across branches; extend through props. */

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

// Playground defaults (image-wave-reveal App.tsx).
const WAVE_SPEED = 0.2;
const WAVE_FREQUENCY = 0.7;
const WAVE_AMPLITUDE = 0.5;

const FRAG = `
precision highp float;
uniform sampler2D uTexture;
uniform float uTime;
uniform vec2 uMouse;
uniform float uActive;
uniform float uReveal;
uniform float uRevealRadius;
uniform float uPixelSize;
uniform float uMotion;
uniform float uThreshold;
uniform vec2 uCoverScale;
uniform vec3 uDark;
uniform vec3 uLight;
uniform float uAmp;
uniform float uSoft;
uniform float uStrength;
varying vec2 vUv;

const float SPEED = ${WAVE_SPEED.toFixed(2)};
const float FREQ = ${WAVE_FREQUENCY.toFixed(2)};

float bayer4x4(vec2 p) {
  vec2 m = mod(p, 4.0);
  int i = int(m.x) + int(m.y) * 4;
  if (i == 0) return 0.0;  if (i == 1) return 8.0;  if (i == 2) return 2.0;  if (i == 3) return 10.0;
  if (i == 4) return 12.0; if (i == 5) return 4.0;  if (i == 6) return 14.0; if (i == 7) return 6.0;
  if (i == 8) return 3.0;  if (i == 9) return 11.0; if (i == 10) return 1.0; if (i == 11) return 9.0;
  if (i == 12) return 15.0; if (i == 13) return 7.0; if (i == 14) return 13.0; return 5.0;
}

void main() {
  vec2 uv = vUv;
  // object-fit: cover, zoomed in just enough that the wave never shows an edge.
  float zoom = 1.0 - 2.0 * 0.1 * uAmp;
  vec2 cuv = (uv - 0.5) * uCoverScale * zoom + 0.5;

  // Continuous waves, as in image-wave-reveal. The clock only advances on hover.
  float strength = uAmp * 0.1;
  vec2 d = cuv;
  d.x += sin(cuv.y * FREQ + uTime * SPEED) * strength;
  d.y += sin(cuv.x * FREQ * 0.7 + uTime * SPEED * 0.8) * strength * 0.5;

  // Pointer ripple: same frequency x5, amplitude x0.05, mouse radius 0.5.
  float dist = distance(uv, uMouse);
  float infl = smoothstep(0.5, 0.0, dist);
  d += sin(dist * FREQ * 5.0 - uTime * SPEED) * uAmp * 0.05 * infl * uActive * uMotion;

  vec4 color = texture2D(uTexture, clamp(d, 0.0, 1.0));
  float gray = dot(color.rgb, vec3(0.299, 0.587, 0.114));
  float t = bayer4x4(floor(gl_FragCoord.xy / uPixelSize)) / 16.0;
  float on = step(t, gray + (uThreshold - 0.5));
  vec3 two = mix(uDark, uLight, on);

  // Flashlight with softness 1: full at the pointer, gone at the radius.
  float spot = 1.0 - smoothstep(0.0, uRevealRadius, dist);
  float amount = max(spot * uActive, uReveal) * uStrength;
  // The source's own colour, calmed and lifted toward the paper tone.
  vec3 soft = mix(mix(color.rgb, vec3(gray), 0.35), uLight, uSoft);
  gl_FragColor = vec4(mix(two, soft, amount), 1.0);
}`;

export type DitherSource = string | HTMLCanvasElement;

export interface DitherRevealProps {
  /** Image URL (same-origin) or a canvas already painted by the caller. */
  src: DitherSource;
  /** Accessible description; pass "" for decorative use. */
  alt: string;
  /** CSS custom property names (or any CSS colour) for the two tones. */
  dark?: string;
  light?: string;
  /** Wave + ripple strength, 0–1 (1 = the image-wave-reveal playground defaults). */
  wave?: number;
  /** How far the revealed colour is lifted toward the light tone, 0–1. */
  soft?: number;
  /** Peak opacity of the revealed colour over the dither, 0–1. */
  strength?: number;
  /** Size of a dither cell, in CSS pixels. */
  pixelSize?: number;
  /** Radius of the colour flashlight, in UV units (0–1). Playground default 0.5. */
  revealRadius?: number;
  /** Brightness bias of the dither, 0–1 (0.5 = neutral). */
  threshold?: number;
  /** Force the revealed state (e.g. while a parent card is hovered). */
  revealed?: boolean;
  /** Disable pointer interaction (static two-tone only, unless `revealed`). */
  interactive?: boolean;
  className?: string;
  style?: CSSProperties;
}

function resolveColor(value: string, el: Element): [number, number, number] {
  const css = value.startsWith("--")
    ? getComputedStyle(el).getPropertyValue(value).trim() || "#000"
    : value;
  const c = document.createElement("canvas");
  c.width = c.height = 1;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#000";
  ctx.fillStyle = css;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

export function DitherReveal({
  src,
  alt,
  dark = "--ink",
  light = "--paper",
  wave = 1,
  soft = 0.4,
  strength = 0.5,
  pixelSize = 2,
  revealRadius = 0.5,
  threshold = 0.5,
  revealed = false,
  interactive = true,
  className,
  style,
}: DitherRevealProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const stateRef = useRef({ hover: false, revealed, mouse: [0.5, 0.5] as [number, number] });
  const kickRef = useRef<() => void>(() => {});

  useEffect(() => {
    stateRef.current.revealed = revealed;
    kickRef.current();
  }, [revealed]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!gl) {
      setFailed(true);
      return;
    }

    const compile = (type: number, source: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFailed(true);
      return;
    }
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const U = {
      time: u("uTime"),
      mouse: u("uMouse"),
      active: u("uActive"),
      reveal: u("uReveal"),
      radius: u("uRevealRadius"),
      pixel: u("uPixelSize"),
      motion: u("uMotion"),
      threshold: u("uThreshold"),
      cover: u("uCoverScale"),
      dark: u("uDark"),
      light: u("uLight"),
      amp: u("uAmp"),
      soft: u("uSoft"),
      strength: u("uStrength"),
    };

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let srcAspect = 1;
    let ready = false;
    let raf = 0;
    let disposed = false;
    let active = 0;
    let reveal = stateRef.current.revealed ? 1 : 0;
    // Wave clock: advances only while the pointer is over the image.
    let clock = 0;
    let last = performance.now();
    const reduced = prefersReducedMotion();

    const setColors = () => {
      gl.uniform3fv(U.dark, resolveColor(dark, wrap));
      gl.uniform3fv(U.light, resolveColor(light, wrap));
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(wrap.clientWidth * dpr));
      const h = Math.max(1, Math.round(wrap.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform1f(U.pixel, pixelSize * dpr);
      const boxAspect = w / h;
      gl.uniform2f(
        U.cover,
        boxAspect > srcAspect ? 1 : boxAspect / srcAspect,
        boxAspect > srcAspect ? srcAspect / boxAspect : 1,
      );
    };

    const draw = () => {
      if (!ready || disposed) return;
      gl.uniform1f(U.time, clock);
      gl.uniform2f(U.mouse, stateRef.current.mouse[0], stateRef.current.mouse[1]);
      gl.uniform1f(U.active, active);
      gl.uniform1f(U.reveal, reveal);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    // Render loop runs only while something is changing; otherwise still.
    const tick = () => {
      raf = 0;
      const s = stateRef.current;
      const now = performance.now();
      clock += (Math.min(now - last, 100) / 1000) * active;
      last = now;
      const targetActive = s.hover && !reduced ? 1 : 0;
      const targetReveal = s.revealed || (reduced && s.hover) ? 1 : 0;
      const k = reduced ? 1 : 0.1;
      active += (targetActive - active) * k;
      reveal += (targetReveal - reveal) * k;
      if (Math.abs(targetActive - active) < 0.002) active = targetActive;
      if (Math.abs(targetReveal - reveal) < 0.002) reveal = targetReveal;
      draw();
      if (active > 0 || reveal !== targetReveal) raf = requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf && !disposed) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    kickRef.current = kick;

    gl.uniform1f(U.radius, revealRadius);
    gl.uniform1f(U.motion, reduced ? 0 : 1);
    gl.uniform1f(U.threshold, threshold);
    gl.uniform1f(U.amp, reduced ? 0 : WAVE_AMPLITUDE * Math.min(1, Math.max(0, wave)));
    gl.uniform1f(U.soft, Math.min(1, Math.max(0, soft)));
    gl.uniform1f(U.strength, Math.min(1, Math.max(0, strength)));
    setColors();

    const upload = (source: TexImageSource, aspect: number) => {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      srcAspect = aspect;
      ready = true;
      resize();
      draw();
    };

    if (typeof src === "string") {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => !disposed && upload(img, img.naturalWidth / img.naturalHeight);
      img.onerror = () => setFailed(true);
      img.src = src;
    } else {
      upload(src, src.width / src.height);
    }

    const ro = new ResizeObserver(() => {
      resize();
      draw();
    });
    ro.observe(wrap);

    // Re-resolve palette when the theme class flips.
    const mo = new MutationObserver(() => {
      setColors();
      draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    const onMove = (e: PointerEvent) => {
      const r = wrap.getBoundingClientRect();
      stateRef.current.mouse = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height];
      kick();
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      stateRef.current.hover = true;
      onMove(e);
    };
    const onLeave = () => {
      stateRef.current.hover = false;
      kick();
    };
    if (interactive) {
      wrap.addEventListener("pointerenter", onEnter);
      wrap.addEventListener("pointermove", onMove);
      wrap.addEventListener("pointerleave", onLeave);
    }

    return () => {
      disposed = true;
      kickRef.current = () => {};
      cancelAnimationFrame(raf);
      ro.disconnect();
      mo.disconnect();
      wrap.removeEventListener("pointerenter", onEnter);
      wrap.removeEventListener("pointermove", onMove);
      wrap.removeEventListener("pointerleave", onLeave);
      // No loseContext() here: the canvas element outlives this effect when it
      // re-runs (StrictMode in dev, a prop change), and getContext() would hand
      // the next run the same, now-dead context. The browser frees it with the canvas.
    };
  }, [src, dark, light, wave, soft, strength, pixelSize, revealRadius, threshold, interactive]);

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{ position: "relative", overflow: "hidden", ...style }}
      role={alt ? "img" : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
    >
      {failed && typeof src === "string" ? (
        <img
          src={src}
          alt=""
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: "grayscale(1)" }}
        />
      ) : (
        <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />
      )}
    </div>
  );
}
