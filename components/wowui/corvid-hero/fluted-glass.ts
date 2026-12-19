export interface GlassColors {
  /** Thin top band of the colour ribbon. */
  light: string
  /** Main band. */
  main: string
  /** Deep band under it. */
  deep: string
  /** Glass surface where there is no colour. */
  ground: string
}

/** "panel" maps the 1440 unit frame onto `span` of the canvas width; a view frames one area of it. */
export type GlassView =
  | { kind: "panel"; span: number }
  | { kind: "view"; x: number; y: number; width: number }

export interface GlassOptions {
  colors: GlassColors
  view: GlassView
  /** 0 is clear glass, 1 is fully fluted. */
  flute?: number
  /** Width of one flute in CSS pixels. */
  strip?: number
  /** Lifts the colour on the right by this many frame units. */
  tilt?: number
  /** Height of the slow wave rolling through the colour. */
  swell?: number
  /** Widens the bands towards the right. */
  flare?: number
  /** Colour rises into place when it first draws. */
  rise?: boolean
}

export interface FlutedGlass {
  setColors: (colors: GlassColors) => void
  dispose: () => void
}

const FRAME = 1440
const RISE = { distance: 640, duration: 2200 }
const SPEED = 1.6

const vertex = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`

const fragment = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform vec4 uWindow;
uniform float uTime;
uniform vec2 uRise;
uniform float uFlute;
uniform float uPitch;
uniform float uTilt;
uniform float uSwell;
uniform float uFlare;
uniform float uHold;
uniform vec3 uLight;
uniform vec3 uMain;
uniform vec3 uDeep;
uniform vec3 uGround;

const float FRAME = 1440.0;
const vec2 ACROSS = vec2(0.9659258, 0.2588190);
const vec2 ALONG = vec2(-0.2588190, 0.9659258);

vec3 spin(vec3 c, float angle) {
  vec3 k = vec3(0.57735);
  float co = cos(angle);
  return clamp(c * co + cross(k, c) * sin(angle) + k * dot(k, c) * (1.0 - co), 0.0, 1.0);
}

float band(float y, float from, float to, float soft) {
  return smoothstep(from - soft, from + soft, y) * (1.0 - smoothstep(to - soft, to + soft, y));
}

vec3 backdrop(vec2 q, float shift) {
  float t = clamp(q.x / FRAME, 0.0, 1.0);
  float flare = 1.0 + uFlare * smoothstep(0.45, 1.0, t);
  float top = 1015.0 - 540.0 * t + 120.0 * t * t;
  float e1 = top + 78.0 * flare;
  float e2 = e1 + 160.0 * flare;
  float e3 = e2 + 120.0 * flare;
  float e4 = e3 + 300.0;
  float soft = 24.0 + 34.0 * (1.0 - t);
  float reach = smoothstep(-260.0, 420.0, q.x + (q.y - top) * 0.7);
  float light = band(q.y, top, e1, soft) * reach;
  float main = band(q.y, e1, e2, soft) * reach;
  float deep = band(q.y, e2, e3, soft) * reach;
  float white = band(q.y, e3, e4, soft * 3.0);
  float ground = max(0.0, 1.0 - light - main - deep - white);
  return uGround * ground + white + spin(uLight, shift) * light + spin(uMain, shift) * main + spin(uDeep, shift) * deep;
}

float grain(vec2 p) {
  return fract(sin(dot(p, vec2(41.3, 289.1))) * 15731.743);
}

void main() {
  vec2 f = uWindow.xy + vUv * uWindow.zw;
  vec2 drift = vec2(sin(uTime * 0.068), cos(uTime * 0.052) * 0.6) * 18.0;
  drift += vec2(
    sin(f.y * 0.0041 + uTime * 0.78) + 0.6 * sin(f.x * 0.0032 - uTime * 0.61),
    sin(f.x * 0.0036 + uTime * 0.69) + 0.6 * sin(f.y * 0.0028 + uTime * 0.52)
  ) * 20.0;
  float shift = 0.157 * sin(uTime * 0.33 + f.x * 0.0012 - f.y * 0.0008);
  float footprint = uWindow.w / uRes.y;
  vec3 color = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    vec2 g = f + ACROSS * (float(i) - 1.5) * 0.25 * footprint;
    float u = fract(dot(g, ACROSS) / uPitch);
    float lens = (0.5 - u) * uPitch * 1.7 * uFlute;
    vec2 q = g + ACROSS * lens + ALONG * sin(u * 3.14159) * 10.0 * uFlute + drift - uRise;
    q.y += uTilt * clamp(q.x / FRAME, 0.0, 1.0);
    q.y += uSwell * sin(q.x * 0.0055 + 0.45 * sin(uTime * 0.24));
    q.x = mix(q.x, min(q.x, FRAME - 160.0), uHold);
    vec3 base = backdrop(q, shift);
    float shade = 0.9 + 0.1 * sin(u * 3.14159);
    float shine = 0.42 * exp(-pow((u - 0.05) / 0.028, 2.0)) + 0.14 * exp(-pow((u - 0.97) / 0.018, 2.0));
    color += mix(base, base * shade + shine, uFlute) * 0.25;
  }
  color += (grain(floor(vUv * uRes)) - 0.5) / 255.0;
  gl_FragColor = vec4(color, 1.0);
}`

function rgb(hex: string): [number, number, number] {
  const value = hex.replace("#", "")
  const full = value.length === 3 ? value.replace(/./g, (c) => c + c) : value
  const n = parseInt(full.slice(0, 6), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error("shader allocation failed")
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
    throw new Error(gl.getShaderInfoLog(shader) ?? "shader failed")
  return shader
}

/** Draws a slowly moving colour ribbon behind fluted glass. Returns null when WebGL is missing. */
export function createFlutedGlass(
  canvas: HTMLCanvasElement,
  options: GlassOptions
): FlutedGlass | null {
  const gl = canvas.getContext("webgl", {
    antialias: false,
    premultipliedAlpha: false,
  })
  const program = gl?.createProgram()
  if (!gl || !program) return null
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment))
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
    gl.STATIC_DRAW
  )
  const position = gl.getAttribLocation(program, "aPos")
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
  const at = (name: string) => gl.getUniformLocation(program, name)

  const {
    view,
    flute = 1,
    strip = 56,
    tilt = 0,
    swell = 0,
    flare = 0,
    rise = false,
  } = options
  const setColors = (colors: GlassColors) => {
    gl.uniform3f(at("uLight"), ...rgb(colors.light))
    gl.uniform3f(at("uMain"), ...rgb(colors.main))
    gl.uniform3f(at("uDeep"), ...rgb(colors.deep))
    gl.uniform3f(at("uGround"), ...rgb(colors.ground))
  }
  setColors(options.colors)
  gl.uniform1f(at("uFlute"), flute)
  gl.uniform1f(at("uTilt"), tilt)
  gl.uniform1f(at("uSwell"), swell)
  gl.uniform1f(at("uFlare"), flare)
  gl.uniform1f(at("uHold"), view.kind === "panel" ? 1 : 0)

  const motion = window.matchMedia("(prefers-reduced-motion: reduce)")
  let still = motion.matches
  let hidden = false
  let raf = 0
  let time = 0
  let last = performance.now()
  let start: number | undefined

  const frameWindow = (): [number, number, number, number] => {
    const { clientWidth: w, clientHeight: h } = canvas
    if (view.kind === "panel") {
      const r = FRAME / (w * view.span)
      return [0, 0, w * r, h * r]
    }
    const height = view.width / (w / h)
    return [view.x - view.width / 2, view.y - height / 2, view.width, height]
  }

  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    raf = still || hidden ? 0 : requestAnimationFrame(draw)
    if (!still) time += dt * SPEED
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = Math.round(canvas.clientWidth * dpr)
    const h = Math.round(canvas.clientHeight * dpr)
    if (!w || !h) return
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    gl.viewport(0, 0, w, h)
    const frame = frameWindow()
    gl.uniform2f(at("uRes"), w, h)
    gl.uniform4f(at("uWindow"), ...frame)
    gl.uniform1f(at("uTime"), time)
    gl.uniform1f(at("uPitch"), strip * (frame[2] / canvas.clientWidth))
    let lift = 0
    if (rise && !still) {
      start ??= now
      lift =
        RISE.distance * (1 - Math.min(1, (now - start) / RISE.duration)) ** 3
    }
    gl.uniform2f(at("uRise"), -0.258819 * lift, 0.9659258 * lift)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  const request = () => {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(draw)
  }

  const resize = new ResizeObserver(request)
  const visible = new IntersectionObserver(([entry]) => {
    hidden = !entry?.isIntersecting
    if (hidden) cancelAnimationFrame(raf)
    else {
      last = performance.now()
      request()
    }
  })
  const onMotion = () => {
    still = motion.matches
    request()
  }
  resize.observe(canvas)
  visible.observe(canvas)
  motion.addEventListener("change", onMotion)
  request()

  return {
    setColors: (colors) => {
      setColors(colors)
      request()
    },
    dispose: () => {
      cancelAnimationFrame(raf)
      resize.disconnect()
      visible.disconnect()
      motion.removeEventListener("change", onMotion)
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    },
  }
}
