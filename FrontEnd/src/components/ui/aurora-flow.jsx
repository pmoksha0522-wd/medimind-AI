import * as React from "react";
import { Renderer, Program, Mesh, Triangle } from "ogl";
import { cn } from "@/lib/utils";
import { WebGLErrorBoundary } from "@/components/ui/webgl-error-boundary";

const VERTEX_SHADER = `
attribute vec2 position;

void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform vec2 u_res;
uniform vec2 u_pointer;
uniform vec2 u_flowDirection;
uniform float u_time;
uniform float u_speed;
uniform float u_animationSpeed;
uniform float u_intensity;
uniform float u_opacity;
uniform float u_blur;
uniform float u_contrast;
uniform float u_brightness;
uniform float u_layers;
uniform float u_flowScale;
uniform float u_flowStrength;
uniform float u_pointerStrength;
uniform float u_scroll;
uniform float u_parallaxStrength;
uniform float u_grainOpacity;
uniform float u_noiseOpacity;
uniform float u_noiseScale;
uniform float u_lighting;
uniform float u_lightingIntensity;
uniform float u_lightingRadius;
uniform float u_lightingSpeed;
uniform float u_ambientGlow;
uniform float u_ambientOpacity;
uniform float u_vignette;
uniform vec3 u_color0;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform vec3 u_color3;
uniform vec3 u_color4;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);

  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));

  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

mat2 rotate2d(float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return mat2(c, -s, s, c);
}

float fbm(vec2 p) {
  float value = 0.0;
  float amplitude = 0.52;
  mat2 turn = mat2(0.84, 0.54, -0.54, 0.84);

  for (int i = 0; i < 7; i++) {
    float enabled = step(float(i) + 0.5, u_layers);
    value += amplitude * valueNoise(p) * enabled;
    p = turn * p * 2.03 + 0.17;
    amplitude *= 0.5;
  }

  return value;
}

vec3 grade(vec3 color, float contrast, float brightness) {
  color = (color - 0.5) * contrast + 0.5;
  return color * brightness;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  float aspect = u_res.x / max(u_res.y, 1.0);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  float t = u_time * 0.075 * u_speed * u_animationSpeed;
  vec2 direction = normalize(u_flowDirection + vec2(0.0001));
  vec2 crossDirection = vec2(-direction.y, direction.x);

  vec2 pointer = (u_pointer - 0.5) * vec2(aspect, 1.0);
  vec2 pointerDelta = pointer - p;
  float pointerFalloff = smoothstep(0.68, 0.0, length(pointerDelta));
  p += crossDirection * pointerDelta.x * pointerFalloff * 0.035 * u_pointerStrength;
  p += direction * pointerDelta.y * pointerFalloff * 0.022 * u_pointerStrength;

  p.y += u_scroll * 0.045 * u_parallaxStrength;
  p.x -= u_scroll * 0.018 * u_parallaxStrength;

  float scale = max(0.2, u_flowScale);
  vec2 broadP = p * scale;
  float warpA = fbm(broadP * 0.82 + direction * t * 0.71 + vec2(2.7, -1.3));
  float warpB = fbm(rotate2d(0.73) * broadP * 1.08 - crossDirection * t * 0.53 + vec2(-4.1, 3.6));
  float warpC = fbm(rotate2d(-0.46) * broadP * 1.42 + vec2(-t * 0.31, t * 0.43) + 8.2);

  vec2 silk = broadP;
  silk += vec2(warpA - 0.5, warpB - 0.5) * 0.72 * u_flowStrength;
  silk += direction * (warpC - 0.5) * 0.28 * u_flowStrength;

  float fieldA = fbm(rotate2d(0.28) * silk * 0.74 + direction * t * 0.83 + 1.9);
  float fieldB = fbm(rotate2d(-0.81) * silk * 0.91 - crossDirection * t * 0.61 + 5.4);
  float fieldC = fbm(rotate2d(1.17) * silk * 1.16 + vec2(t * 0.37, -t * 0.29) + 9.7);

  float softness = clamp(u_blur * 0.08, 0.025, 0.2);
  float veilA = smoothstep(0.28 - softness, 0.76 + softness, fieldA + (warpB - 0.5) * 0.28);
  float veilB = smoothstep(0.34 - softness, 0.82 + softness, fieldB + (warpC - 0.5) * 0.24);
  float veilC = smoothstep(0.42 - softness, 0.86 + softness, fieldC + (fieldA - 0.5) * 0.18);

  float folded = 0.5 + 0.5 * sin(
    silk.y * 2.7 + silk.x * 0.72 + warpA * 3.1 - warpB * 1.9 + t * 0.47
  );
  float silkFold = smoothstep(0.18, 0.92, folded) * smoothstep(0.12, 0.94, fieldB);

  vec3 color = mix(u_color0, u_color1, clamp(0.22 + veilA * 0.62, 0.0, 1.0));
  color = mix(color, u_color2, veilB * 0.58 * u_intensity);
  color = mix(color, u_color3, veilC * 0.42 * u_intensity);
  color += u_color4 * silkFold * 0.13 * u_intensity;

  vec2 lightCenter = vec2(
    0.5 + sin(t * 0.37 * u_lightingSpeed + 1.4) * 0.24,
    0.48 + cos(t * 0.29 * u_lightingSpeed - 0.8) * 0.18
  );
  vec2 lightDelta = uv - lightCenter;
  lightDelta = rotate2d(0.42 + warpA * 0.22) * lightDelta;
  lightDelta *= vec2(0.74, 1.32);
  float lightRadius = max(0.08, u_lightingRadius * 0.34);
  float bloom = exp(-dot(lightDelta, lightDelta) / (lightRadius * lightRadius));
  bloom *= 0.76 + fieldC * 0.24;
  color += mix(u_color3, u_color4, 0.58) * bloom * 0.22 * u_lightingIntensity * u_lighting;

  vec2 ambientDelta = uv - vec2(0.52, 0.47);
  ambientDelta *= vec2(0.72, 1.0);
  float ambient = exp(-dot(ambientDelta, ambientDelta) / 0.34);
  color += mix(u_color2, u_color4, 0.5) * ambient * 0.12 * u_ambientOpacity * u_ambientGlow;

  float haze = fbm(p * max(0.5, u_noiseScale) * 2.6 + vec2(-t * 0.18, t * 0.14));
  color += (haze - 0.5) * u_noiseOpacity * 0.16;

  float vignetteMask = smoothstep(0.18, 1.08, length((uv - 0.5) * vec2(1.0, 0.86)));
  color *= 1.0 - vignetteMask * 0.52 * u_vignette;

  float grain = hash(gl_FragCoord.xy + floor(u_time * 12.0) * 17.0) - 0.5;
  color += grain * u_grainOpacity * 0.16;
  color = grade(color, u_contrast, u_brightness);

  gl_FragColor = vec4(clamp(color, 0.0, 1.0), clamp(u_opacity, 0.0, 1.0));
}
`;

const HEX_COLOR_REGEX = /^#?[0-9a-fA-F]{6}$/;

const AURORA_FLOW_PRESETS = {
  medimind: ["#071426", "#0B1F38", "#123B63", "#14B8A6", "#67E8F9"],
  ocean: ["#020817", "#062a55", "#0b62b4", "#39bfe6", "#d9f6ff"],
  sky: ["#071425", "#16456e", "#4d9acb", "#9edbf0", "#eefaff"],
  midnight: ["#010206", "#080d1c", "#17264d", "#304d7f", "#a8c6ef"],
  ice: ["#07141b", "#123b49", "#3e8796", "#a6e4e7", "#f1ffff"],
  emerald: ["#03120e", "#073c2c", "#0e7358", "#53c89f", "#d9fff0"],
};

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function sanitizeHexColor(value, fallback) {
  const trimmed = value?.trim() ?? "";
  if (!HEX_COLOR_REGEX.test(trimmed)) return fallback;
  return trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
}

function hexToRgb01(hex) {
  const normalized = hex.slice(1);
  return [
    parseInt(normalized.slice(0, 2), 16) / 255,
    parseInt(normalized.slice(2, 4), 16) / 255,
    parseInt(normalized.slice(4, 6), 16) / 255,
  ];
}

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  React.useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

export function AuroraFlow({
  colors,
  preset = "medimind",
  speed = 1,
  intensity = 1.05,
  opacity = 1,
  blur = 1,
  contrast = 1.04,
  brightness = 1,
  grain = true,
  grainOpacity = 0.18,
  layers = 6,
  flowScale = 1,
  flowStrength = 1,
  flowDirection = -18,
  animationSpeed = 1,
  pointerInteraction = true,
  pointerStrength = 0.65,
  scrollInteraction = false,
  parallaxStrength = 0.5,
  lighting = true,
  lightingIntensity = 0.85,
  lightingRadius = 1,
  lightingSpeed = 0.8,
  ambientGlow = true,
  ambientOpacity = 0.75,
  noise = true,
  noiseOpacity = 0.14,
  noiseScale = 1,
  vignette = true,
  vignetteStrength = 0.55,
  borderRadius = 0,
  className,
  style,
  ...props
}) {
  const containerRef = React.useRef(null);
  const drawStaticRef = React.useRef(null);
  const pointerRef = React.useRef({ x: 0.5, y: 0.5 });
  const targetPointerRef = React.useRef({ x: 0.5, y: 0.5 });
  const scrollRef = React.useRef(0);
  const targetScrollRef = React.useRef(0);
  const [hasWebGLError, setHasWebGLError] = React.useState(false);
  const reducedMotion = useReducedMotion();

  const palette = React.useMemo(() => {
    const fallback = AURORA_FLOW_PRESETS[preset] || AURORA_FLOW_PRESETS.medimind;
    return fallback.map((color, index) =>
      sanitizeHexColor(colors?.[index], color)
    );
  }, [colors, preset]);

  const settings = React.useMemo(
    () => ({
      palette: palette.map(hexToRgb01),
      speed: clamp(speed, 0, 3),
      intensity: clamp(intensity, 0, 2),
      opacity: clamp(opacity, 0, 1),
      blur: clamp(blur, 0.25, 2),
      contrast: clamp(contrast, 0.6, 1.6),
      brightness: clamp(brightness, 0.5, 1.5),
      grainOpacity: grain ? clamp(grainOpacity, 0, 1) : 0,
      layers: clamp(Math.round(layers), 3, 7),
      flowScale: clamp(flowScale, 0.35, 2.5),
      flowStrength: clamp(flowStrength, 0, 2),
      flowDirection,
      animationSpeed: clamp(animationSpeed, 0, 3),
      pointerStrength: pointerInteraction ? clamp(pointerStrength, 0, 1.5) : 0,
      scrollInteraction,
      parallaxStrength: clamp(parallaxStrength, 0, 1.5),
      lighting: lighting ? 1 : 0,
      lightingIntensity: clamp(lightingIntensity, 0, 2),
      lightingRadius: clamp(lightingRadius, 0.3, 2),
      lightingSpeed: clamp(lightingSpeed, 0, 2),
      ambientGlow: ambientGlow ? 1 : 0,
      ambientOpacity: clamp(ambientOpacity, 0, 1.5),
      noiseOpacity: noise ? clamp(noiseOpacity, 0, 1) : 0,
      noiseScale: clamp(noiseScale, 0.4, 3),
      vignette: vignette ? clamp(vignetteStrength, 0, 1.5) : 0,
      pointerInteraction,
    }),
    [
      ambientGlow,
      ambientOpacity,
      animationSpeed,
      blur,
      brightness,
      contrast,
      flowDirection,
      flowScale,
      flowStrength,
      grain,
      grainOpacity,
      intensity,
      layers,
      lighting,
      lightingIntensity,
      lightingRadius,
      lightingSpeed,
      noise,
      noiseOpacity,
      noiseScale,
      opacity,
      palette,
      parallaxStrength,
      pointerInteraction,
      pointerStrength,
      scrollInteraction,
      speed,
      vignette,
      vignetteStrength,
    ]
  );

  const settingsRef = React.useRef(settings);

  React.useEffect(() => {
    settingsRef.current = settings;
    if (reducedMotion) drawStaticRef.current?.();
  }, [reducedMotion, settings]);

  React.useEffect(() => {
    if (hasWebGLError) return;

    const container = containerRef.current;
    if (!container) return;

    let renderer;
    let gl;
    let geometry;
    let program;
    let mesh;

    try {
      renderer = new Renderer({
        dpr: Math.min(window.devicePixelRatio || 1, 1.75),
        alpha: true,
        depth: false,
        antialias: false,
        premultipliedAlpha: true,
        powerPreference: "high-performance",
      });
      gl = renderer.gl;
      if (!gl) {
        return;
      }

      gl.canvas.className = "aurora-flow-canvas";
      gl.canvas.setAttribute("aria-hidden", "true");
      container.appendChild(gl.canvas);

      geometry = new Triangle(gl);

      const initial = settingsRef.current;
      const initialRadians = (initial.flowDirection * Math.PI) / 180;

      program = new Program(gl, {
        vertex: VERTEX_SHADER,
        fragment: FRAGMENT_SHADER,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        uniforms: {
          u_res: { value: [1, 1] },
          u_pointer: { value: [0.5, 0.5] },
          u_flowDirection: {
            value: [Math.cos(initialRadians), Math.sin(initialRadians)],
          },
          u_time: { value: reducedMotion ? 7.25 : 0 },
          u_speed: { value: initial.speed },
          u_animationSpeed: { value: initial.animationSpeed },
          u_intensity: { value: initial.intensity },
          u_opacity: { value: initial.opacity },
          u_blur: { value: initial.blur },
          u_contrast: { value: initial.contrast },
          u_brightness: { value: initial.brightness },
          u_layers: { value: initial.layers },
          u_flowScale: { value: initial.flowScale },
          u_flowStrength: { value: initial.flowStrength },
          u_pointerStrength: {
            value: reducedMotion ? 0 : initial.pointerStrength,
          },
          u_scroll: { value: 0 },
          u_parallaxStrength: { value: initial.parallaxStrength },
          u_grainOpacity: { value: initial.grainOpacity },
          u_noiseOpacity: { value: initial.noiseOpacity },
          u_noiseScale: { value: initial.noiseScale },
          u_lighting: { value: initial.lighting },
          u_lightingIntensity: { value: initial.lightingIntensity },
          u_lightingRadius: { value: initial.lightingRadius },
          u_lightingSpeed: { value: initial.lightingSpeed },
          u_ambientGlow: { value: initial.ambientGlow },
          u_ambientOpacity: { value: initial.ambientOpacity },
          u_vignette: { value: initial.vignette },
          u_color0: { value: initial.palette[0] },
          u_color1: { value: initial.palette[1] },
          u_color2: { value: initial.palette[2] },
          u_color3: { value: initial.palette[3] },
          u_color4: { value: initial.palette[4] },
        },
      });

      mesh = new Mesh(gl, { geometry, program });
    } catch {
      if (gl?.canvas?.parentElement) {
        gl.canvas.parentElement.removeChild(gl.canvas);
      }
      return;
    }

    const handlePointerMove = (event) => {
      if (!settingsRef.current.pointerInteraction || reducedMotion) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetPointerRef.current = {
        x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
        y: clamp(1 - (event.clientY - rect.top) / rect.height, 0, 1),
      };
    };

    const handlePointerLeave = () => {
      targetPointerRef.current = { x: 0.5, y: 0.5 };
    };

    const handleScroll = () => {
      if (!settingsRef.current.scrollInteraction || reducedMotion) return;
      targetScrollRef.current =
        window.scrollY / Math.max(window.innerHeight, 1);
    };

    window.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    window.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("scroll", handleScroll, { passive: true });

    let elapsed = reducedMotion ? 7.25 : 0;
    let lastNow = performance.now();
    let rafId = 0;
    let running = false;
    let isVisibleInViewport = true;
    let contextLost = false;

    const draw = (now, scheduleNext = true) => {
      if (contextLost) return;
      const current = settingsRef.current;
      if (!reducedMotion) {
        elapsed += Math.min((now - lastNow) / 1000, 0.05);
      }
      lastNow = now;

      pointerRef.current.x +=
        (targetPointerRef.current.x - pointerRef.current.x) * 0.035;
      pointerRef.current.y +=
        (targetPointerRef.current.y - pointerRef.current.y) * 0.035;
      scrollRef.current +=
        (targetScrollRef.current - scrollRef.current) * 0.025;

      const radians = (current.flowDirection * Math.PI) / 180;
      const u = program.uniforms;
      u.u_pointer.value = [pointerRef.current.x, pointerRef.current.y];
      u.u_flowDirection.value = [Math.cos(radians), Math.sin(radians)];
      u.u_time.value = elapsed;
      u.u_speed.value = current.speed;
      u.u_animationSpeed.value = current.animationSpeed;
      u.u_intensity.value = current.intensity;
      u.u_opacity.value = current.opacity;
      u.u_blur.value = current.blur;
      u.u_contrast.value = current.contrast;
      u.u_brightness.value = current.brightness;
      u.u_layers.value = current.layers;
      u.u_flowScale.value = current.flowScale;
      u.u_flowStrength.value = current.flowStrength;
      u.u_pointerStrength.value = reducedMotion ? 0 : current.pointerStrength;
      u.u_scroll.value =
        reducedMotion || !current.scrollInteraction ? 0 : scrollRef.current;
      u.u_parallaxStrength.value = current.parallaxStrength;
      u.u_grainOpacity.value = current.grainOpacity;
      u.u_noiseOpacity.value = current.noiseOpacity;
      u.u_noiseScale.value = current.noiseScale;
      u.u_lighting.value = current.lighting;
      u.u_lightingIntensity.value = current.lightingIntensity;
      u.u_lightingRadius.value = current.lightingRadius;
      u.u_lightingSpeed.value = current.lightingSpeed;
      u.u_ambientGlow.value = current.ambientGlow;
      u.u_ambientOpacity.value = current.ambientOpacity;
      u.u_vignette.value = current.vignette;
      u.u_color0.value = current.palette[0];
      u.u_color1.value = current.palette[1];
      u.u_color2.value = current.palette[2];
      u.u_color3.value = current.palette[3];
      u.u_color4.value = current.palette[4];

      renderer.render({ scene: mesh });

      if (running && scheduleNext) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const resize = () => {
      if (contextLost) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      renderer.setSize(width, height);
      program.uniforms.u_res.value = [
        gl.drawingBufferWidth || width,
        gl.drawingBufferHeight || height,
      ];
      draw(performance.now(), false);
    };

    const stop = () => {
      running = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const start = () => {
      if (
        running ||
        reducedMotion ||
        document.hidden ||
        !isVisibleInViewport ||
        contextLost
      ) {
        return;
      }
      running = true;
      lastNow = performance.now();
      rafId = window.requestAnimationFrame(draw);
    };

    resize();
    drawStaticRef.current = () => draw(performance.now(), false);

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    window.addEventListener("resize", resize);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisibleInViewport = Boolean(entry?.isIntersecting);
      if (isVisibleInViewport) start();
      else stop();
    });
    intersectionObserver.observe(container);

    const handleVisibility = () => {
      if (document.hidden) stop();
      else start();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const handleContextLost = (event) => {
      event.preventDefault();
      contextLost = true;
      stop();
      setHasWebGLError(true);
    };
    gl.canvas.addEventListener("webglcontextlost", handleContextLost);

    if (reducedMotion) {
      draw(performance.now(), false);
    } else {
      start();
    }

    return () => {
      stop();
      drawStaticRef.current = null;
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("scroll", handleScroll);
      gl.canvas.removeEventListener("webglcontextlost", handleContextLost);

      try {
        geometry?.remove?.();
        program?.remove?.();
      } catch {
        // Ignore cleanup errors if WebGL context already tore down.
      }
      if (gl.canvas?.parentElement) {
        gl.canvas.parentElement.removeChild(gl.canvas);
      }
    };
  }, [hasWebGLError, reducedMotion]);

  const staticBackground = {
    background: [
      `radial-gradient(ellipse at 18% 24%, ${palette[3]}55, transparent 52%)`,
      `radial-gradient(ellipse at 82% 28%, ${palette[4]}38, transparent 48%)`,
      `radial-gradient(ellipse at 52% 84%, ${palette[2]}bb, transparent 60%)`,
      `linear-gradient(155deg, ${palette[0]} 0%, ${palette[1]} 100%)`,
    ].join(", "),
  };

  const fallback = (
    <div
      className={cn("aurora-flow-root", className)}
      style={{ ...style, borderRadius }}
      {...props}
    >
      <div
        aria-hidden="true"
        className="aurora-flow-static"
        style={staticBackground}
      />
    </div>
  );

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div
        ref={containerRef}
        className={cn("aurora-flow-root", className)}
        style={{ ...style, borderRadius }}
        {...props}
      >
        <div
          aria-hidden="true"
          className="aurora-flow-static"
          style={staticBackground}
        />
      </div>
    </WebGLErrorBoundary>
  );
}

export default AuroraFlow;
