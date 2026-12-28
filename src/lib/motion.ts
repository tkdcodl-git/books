// 움직임의 바탕 — 스프링, 보이는 동안만 도는 그리기, 흩어지는 조각. '동작 줄이기' 를 켜면 모두 멈춘다
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
export const calm = () => reduce.matches
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const rand = (a = 1, b = 0) => b + Math.random() * (a - b)
export const TAU = Math.PI * 2
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, calm() ? 0 : ms))
/** 지금 색 묶음의 색 */
export const tone = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()

/** k 세기, c 감쇠 */
export function spring(x = 0, k = 220, c = 18) {
  return {
    x, v: 0, to: x, k, c,
    step(d: number) {
      if (calm()) { this.x = this.to; this.v = 0; return this.x }
      for (let i = 0; i < 2; i++) { const h = d / 2; this.v += ((this.to - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h }
      return this.x
    },
  }
}

// ── 그리기: 화면에 보이고 깨어 있는 것만 ──
type Step = (d: number, t: number) => boolean | void
const steps = new Map<Element, Step>(), seen = new Set<Element>(), awake = new Set<Element>()
let raf = 0, last = 0
const loop = (n: number) => {
  const d = Math.min(0.033, (n - last) / 1000)
  last = n; raf = 0
  for (const el of awake) if (seen.has(el) && steps.get(el)!(d, n / 1000) === false) awake.delete(el)
  start()
}
const start = () => { if (!raf && !document.hidden && [...awake].some((e) => seen.has(e))) raf = requestAnimationFrame(loop) }
const kick = () => { if (!raf) last = performance.now(); start() }
const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); kick() })
document.addEventListener('visibilitychange', kick)
/** el 이 보이는 동안 장면마다 step 을 부른다. false 를 돌려주면 wake 할 때까지 쉰다 */
export function watch(el: Element, step: Step) {
  steps.set(el, step); awake.add(el); io.observe(el)
  return () => { io.unobserve(el); steps.delete(el); seen.delete(el); awake.delete(el) }
}
export const wake = (el: Element) => { if (steps.has(el)) { awake.add(el); kick() } }

/** 캔버스를 비우고 화면 크기로 맞춘다 */
export function wipe(c: HTMLCanvasElement) {
  const r = Math.min(3, devicePixelRatio || 1), w = Math.round(c.clientWidth * r), h = Math.round(c.clientHeight * r), x = c.getContext('2d')!
  if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
  x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, c.clientWidth, c.clientHeight)
  return x
}

/** el 한가운데에서 종잇조각이 흩어진다 */
export function burst(el: Element, n: number, power: number, names: string[] = ['up', 'gold']) {
  if (calm()) return
  const r = el.getBoundingClientRect(), box = 420, c = document.createElement('canvas'), colors = names.map(tone)
  c.className = 'burst'; c.style.cssText = `left:${r.left + r.width / 2 - box / 2}px;top:${r.top + r.height / 2 - box / 2}px;width:${box}px;height:${box}px`
  document.body.append(c)
  const bits = Array.from({ length: n }, (_, i) => { const a = rand(TAU), v = power * rand(1, 0.35); return { x: box / 2, y: box / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - v * 0.3, l: rand(1.1, 0.5), r: rand(4.5, 1.8), a, w: rand(9, -9), c: colors[i % colors.length] } })
  let from = performance.now(), age = 0
  const draw = (now: number) => {
    const d = Math.min(0.033, (now - from) / 1000), x = wipe(c)
    from = now; age += d
    for (const b of bits) {
      const k = age / b.l
      if (k >= 1) continue
      b.vy += 420 * d; b.vx *= 1 - d * 1.4; b.x += b.vx * d; b.y += b.vy * d
      x.save(); x.globalAlpha = 1 - k * k; x.translate(b.x, b.y); x.rotate(b.a + k * b.w); x.fillStyle = b.c; x.fillRect(-b.r, -b.r * 0.45, b.r * 2, b.r * 0.9); x.restore()
    }
    if (age < 1.1) requestAnimationFrame(draw); else c.remove()
  }
  requestAnimationFrame(draw)
}
