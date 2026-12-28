// 책 상세의 표지가 읽는 상태에 따라 하는 몸짓. back·front = 표지 뒤·앞의 캔버스(원점은 표지 왼쪽 위), 돌려주는 값 = 표지의 transform
import { calm, clamp, mix, rand, spring, TAU, tone } from './motion'

type Pen = CanvasRenderingContext2D
export interface Scene { go: () => void; draw: (d: number, t: number, back: Pen, front: Pen, W: number, H: number) => string }
interface Bit { x: number; y: number; vx: number; vy: number; l: number; r: number; q: number; t: number; c?: string }
const FONT = '-apple-system,"Apple SD Gothic Neo","Pretendard Variable",sans-serif'
const bits = () => {
  let a: Bit[] = []
  return { add: (p: Omit<Bit, 't'>) => a.push({ ...p, t: 0 }), step(x: Pen, d: number, g: number, draw: (p: Bit, k: number) => void) { a = a.filter((p) => { p.t += d; p.vy += g * d; p.x += p.vx * d; p.y += p.vy * d; const k = p.t / p.l; if (k < 1) draw(p, k); return k < 1 }); x.globalAlpha = 1 } }
}

/** 읽는 중 — 표지가 들리고 책장이 팔락이고 책갈피가 흔들린다 */
const reading = (): Scene => {
  const open = spring(0, 110, 8), tail = spring(0, 60, 3.5), gold = tone('gold')
  let turn = 0
  return {
    go() { open.v = 5; tail.v = 5; turn = 1 },
    draw(d, t, back, front, W, H) {
      open.to = calm() ? 0 : 0.07 + Math.sin(t * 1.7) * 0.03; tail.to = Math.sin(t * 1.3) * 0.12
      const o = clamp(open.step(d), 0, 0.62), s = tail.step(d); turn = Math.max(0, turn - d * 1.1)
      back.save(); back.translate(W * 0.7, H - 8); back.rotate(s); back.fillStyle = gold; back.beginPath(); back.moveTo(-6, 0); back.lineTo(6, 0); back.quadraticCurveTo(6 + s * 14, 12, 6, 21); back.lineTo(0, 16); back.lineTo(-6, 21); back.quadraticCurveTo(-6 + s * 14, 12, -6, 0); back.fill(); back.restore()
      back.fillStyle = '#F4EBE6'; back.beginPath(); back.roundRect(2, 2, W - 3, H - 4, 5); back.fill()
      back.strokeStyle = '#cfc3bd'; for (let i = 0; i < 4; i++) { back.beginPath(); back.moveTo(W - 2 - i * 2, 5); back.lineTo(W - 2 - i * 2, H - 5); back.stroke() }
      if (turn > 0) for (let i = 0; i < 3; i++) {
        const k = clamp((1 - turn) * 2.2 - i * 0.28)
        if (k <= 0 || k >= 0.62) continue
        const c = Math.cos(k * Math.PI), y = Math.sin(k * Math.PI) * 22, X = 3 + W * 0.94 * c
        front.globalAlpha = 1 - k * 1.5; front.fillStyle = '#FBF0EA'; front.beginPath(); front.moveTo(3, 3); front.quadraticCurveTo(W * 0.5 * c + 3, -y * 0.6, X, 3 - y); front.lineTo(X, H - 3 - y); front.quadraticCurveTo(W * 0.5 * c + 3, H - 3 - y * 0.6, 3, H - 3); front.fill(); front.globalAlpha = 1
      }
      return `perspective(640px) rotateY(${-o * 70}deg)`
    },
  }
}
/** 별 다섯 — 높이 떴다가 퐁당 */
const splash = (): Scene => {
  const b = bits(), bob = spring(0, 90, 5), lean = spring(0, 60, 5), rise = spring(0, 30, 9), blue = tone('blue')
  let y = 0, v = 0, air = false, rest = 0
  return {
    go() { if (air) return; v = -260; air = true; lean.v = 2.4; rise.to = 1; rest = 4 },
    draw(d, t, _back, front, W, H) {
      if ((rest -= d) < 0) rise.to = 0
      const deep = rise.step(d), sea = H - H * 0.34 * deep
      if (air) {
        v += 640 * d; y += v * d
        if (y > 0 && v > 0) { air = false; bob.v = v * 0.7; lean.v = -2; y = 0; for (let i = 0; i < 28; i++) b.add({ x: W / 2 + rand(W * 0.45, -W * 0.45), y: sea, vx: rand(130, -130), vy: rand(-80, -290), l: rand(1, 0.6), r: rand(4.5, 1.6), q: 0 }) }
      }
      const wave = (o: number, down: number, a: number) => {
        front.globalAlpha = a * clamp(deep * 1.4); front.fillStyle = blue; front.beginPath(); front.moveTo(-10, H + 6)
        for (let i = -10; i <= W + 10; i += 2) { const n = Math.abs(i - W / 2) / 44; front.lineTo(i, Math.min(H + 6, sea + down + Math.sin(i * 0.06 + t * 2.2 + o) * 2.8 + Math.sin(n * 4 - t * 9) * Math.min(9, Math.abs(bob.x) * 0.4) * Math.exp(-n))) }
        front.lineTo(W + 10, H + 6); front.fill()
      }
      bob.step(d); lean.to = calm() ? 0 : Math.sin(t * 1.2) * 0.05 * deep; const r = lean.step(d), dy = air ? y : bob.x + Math.sin(t * 1.9) * 4 * deep
      if (deep > 0.02) { wave(0, 0, 0.42); wave(2, 9, 0.5) }
      front.fillStyle = blue; b.step(front, d, 620, (p, k) => { front.globalAlpha = 1 - k * k; front.beginPath(); front.ellipse(p.x, p.y, p.r, p.r * (1 + Math.abs(p.vy) / 300), 0, 0, TAU); front.fill() })
      return `translateY(${dy}px) rotate(${r}rad)`
    },
  }
}
/** 읽고 싶음·중단 — 먼지가 쌓이면 부르르 털어 낸다 */
const dust = (): Scene => {
  const b = bits(), N = 14, h = Array<number>(N).fill(5)
  let shake = 0
  return {
    go() { shake = 1; for (let i = 0; i < 42; i++) { const j = i % N; if (h[j] > 0.5) b.add({ x: rand(1, 0) * 112, y: -h[j], vx: rand(90, -90), vy: rand(-30, -130), l: rand(1.6, 0.8), r: rand(6, 1.6), q: 0 }) } h.fill(0) },
    draw(d, t, _back, front, W) {
      shake = Math.max(0, shake - d * 1.5)
      const j = Math.sin(t * 62) * 5 * shake, u = W / (N - 0.5)
      if (shake <= 0) for (let i = 0; i < N; i++) h[i] = Math.min(8 + Math.sin(i * 2.1) * 3, h[i] + d * (1.4 + Math.sin(i * 5) * 0.5))
      front.save(); front.translate(j, 0); front.fillStyle = '#C9C4BC'; front.beginPath(); front.moveTo(2, 1); h.forEach((v, i) => front.quadraticCurveTo(i * u + 2, -v, i * u + u / 2, -v)); front.quadraticCurveTo(W, -h[N - 1], W - 2, 1); front.fill(); front.restore()
      front.fillStyle = '#D6D1C9'; b.step(front, d, 150, (p, k) => { front.globalAlpha = (1 - k) * 0.75; front.beginPath(); front.arc(p.x, p.y, p.r * (1 + k * 1.6), 0, TAU); front.fill() })
      return `translateX(${j}px) rotate(${j * 0.012}rad)`
    },
  }
}
/** 완독 — 도장이 쾅 찍히고 금가루가 흩어진다 */
const stamp = (): Scene => {
  const b = bits(), hit = spring(1, 300, 11), gold = tone('gold')
  let s = 1
  return {
    go() { s = 0 },
    draw(d, _t, _back, front, W, H) {
      const x = W * 0.7, y = H * 0.77
      if (s < 1) { s = calm() ? 1 : Math.min(1, s + d * 3.4); if (s >= 1 && !calm()) { hit.v = -4; for (let i = 0; i < 34; i++) { const a = rand(TAU), v = rand(230, 70); b.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, l: rand(1.3, 0.6), r: rand(4, 1.6), q: rand(TAU) }) } } }
      const q = hit.step(d), z = s < 1 ? mix(2.6, 1, s ** 3) : 1
      front.save(); front.globalAlpha = s * s; front.translate(x, y); front.rotate(-0.24); front.scale(z, z); front.fillStyle = 'rgb(255 244 238/.94)'; front.strokeStyle = '#C2452F'; front.lineWidth = 3.5; front.beginPath(); front.arc(0, 0, 28, 0, TAU); front.fill(); front.stroke()
      front.fillStyle = '#C2452F'; front.font = `800 18px ${FONT}`; front.textAlign = 'center'; front.fillText('완독', 0, 6.5); front.restore()
      front.fillStyle = gold; b.step(front, d, 300, (p, k) => { front.save(); front.globalAlpha = 1 - k * k; front.translate(p.x, p.y); front.rotate(p.q + k * 9); front.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); front.restore() })
      return `translateY(${(1 - q) * H * 0.5}px) scale(${2 - q}, ${q})`
    },
  }
}
/** 다시 읽은 책 — 한 바퀴 돌아 처음으로 */
const again = (): Scene => {
  const a = spring(0, 22, 5.2), gold = tone('gold'), seal = stamp()
  return {
    go() { a.to += TAU },
    draw(d, t, back, front, W, H) {
      a.step(d)
      const sp = Math.abs(a.v), lift = Math.min(18, sp * 2.6), pow = clamp(sp * 0.3)
      if (pow > 0.02) for (let i = 0; i < 16; i++) { const n = a.x * 1.3 - i * 0.16 * Math.min(1.4, 0.45 + sp * 0.2), z = Math.sin(n), x = z > 0 ? front : back; x.globalAlpha = (1 - i / 16) * pow; x.fillStyle = gold; x.beginPath(); x.arc(W / 2 + Math.cos(n) * W * 0.66, H / 2 + z * 16 - lift, 3.4 * (1 - i / 18), 0, TAU); x.fill(); x.globalAlpha = 1 }
      if (pow <= 0.02) seal.draw(d, t, back, front, W, H)
      return `translateY(${-lift}px) perspective(700px) rotateY(${a.x}rad)`
    },
  }
}
/** 밤에 읽는 중 — 불이 켜지고 글자가 떠오른다 */
const night = (): Scene => {
  const b = bits(), g = spring(0.45, 30, 5), gold = tone('gold')
  let em = 0
  return {
    go() { g.to = 1; em = 2.2 },
    draw(d, t, back, front, W, H) {
      em -= d; if (em < 0) g.to = 0.4
      const k = g.step(d) * (calm() ? 1 : 0.95 + Math.sin(t * 7) * 0.02 + Math.sin(t * 2.3) * 0.03), R = W / 2 + 40, r = back.createRadialGradient(W / 2, H * 0.4, 6, W / 2, H * 0.4, R)
      r.addColorStop(0, gold); r.addColorStop(0.55, `${gold}66`); r.addColorStop(1, `${gold}00`); back.globalAlpha = clamp(k * 0.9); back.fillStyle = r; back.fillRect(-R, -R, R * 3, R * 3); back.globalAlpha = 1
      if (em > 0.4 && !calm() && Math.random() < d * 7) b.add({ x: rand(W, 0), y: 0, vx: rand(14, -14), vy: rand(-24, -48), l: rand(1.8, 1), r: 0, q: rand(3), c: '가나다책글밤'[Math.floor(rand(6))] })
      front.fillStyle = gold; front.font = `800 14px ${FONT}`; b.step(front, d, 0, (p, q) => { front.globalAlpha = Math.sin(q * Math.PI); front.fillText(p.c!, p.x + Math.sin(p.t * 3 + p.q) * 5, p.y) })
      return `rotate(${(k - 0.4) * -1.2}deg)`
    },
  }
}
export const SCENES = { reading, night, splash, dust, stamp, again }
export type SceneId = keyof typeof SCENES
