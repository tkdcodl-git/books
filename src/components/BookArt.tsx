// 앱 아이콘의 책 — 밀면 책장이 넘어가고, 톡 누르면 글자가 피어오른다
import { useEffect, useId, useRef } from 'react'
import { calm, clamp, mix, rand, spring, wake, watch } from '@/lib/motion'

const up = 'var(--color-up)', NS = 'http://www.w3.org/2000/svg'
export function BookArt({ className }: { className?: string }) {
  const ref = useRef<SVGSVGElement>(null), id = useId()
  useEffect(() => {
    const svg = ref.current!, g = <T extends Element>(n: string) => svg.querySelector(`[data-p="${n}"]`) as T
    const book = g('book'), box = g('leaves'), text = g('glyphs'), lens = g('lens'), clip = g('clip'), big = g('big')
    const lx = spring(350, 70, 11), ly = spring(196, 70, 11), sq = spring(1, 320, 13)
    type Leaf = { p: SVGPathElement; s: ReturnType<typeof spring> }
    let leaves: Leaf[] = [], chars: { t: SVGTextElement; x: number; y: number; vx: number; vy: number; r: number; w: number; a: number; l: number }[] = [], next = 0.5, hold = 0, idle = 0
    let drag: { x0: number; l: Leaf | null; moved: number; dir: number } | null = null
    /** 0 = 오른쪽에 누운 장, 1 = 왼쪽에 누운 장 */
    const add = (a: number, to: number) => { const p = document.createElementNS(NS, 'path'), s = spring(a, 46, 11); s.to = to; box.append(p); const l = { p, s }; leaves.push(l); return l }
    const shape = ({ p, s }: Leaf) => {
      const a = clamp(s.x, -0.04, 1.04), co = Math.cos(a * Math.PI), lift = Math.sin(a * Math.PI), X = 256 + co * 150, B = 256 + co * 9, y0 = 159 - lift * 74, y1 = 341 - lift * 74, m = mix(B, X, 0.5) + clamp(s.v * 0.11, -1, 1) * lift * 46
      p.setAttribute('d', `M${B} 196Q${m} ${mix(196, y0, 0.86) - lift * 10} ${X} ${y0}L${X} ${y1}Q${m} ${mix(375, y1, 0.86) - lift * 10} ${B} 375Z`)
      p.style.fill = a < 0.5 ? `color-mix(in srgb, ${up} ${55 + a * 80}%, white)` : `color-mix(in srgb, ${up} ${90 - (1 - a) * 30}%, black)`
    }
    const flip = () => { for (let i = 0; i < 3; i++) setTimeout(() => { if (svg.isConnected) { add(0, 1); wake(svg) } }, i * 150) }
    const bloom = () => {
      sq.v = -5; idle = 0
      if (calm()) return
      for (let i = 0; i < 14; i++) { const t = document.createElementNS(NS, 'text'); t.textContent = '가나다라마바사책글읽'[i % 10]; t.setAttribute('font-size', String(rand(34, 18))); text.append(t); chars.push({ t, x: 256 + (i - 6.5) * 16, y: 190 + rand(30, -30), vx: (i - 6.5) * 18 + rand(30, -30), vy: rand(-150, -320), r: rand(40, -40), w: rand(160, -160), a: 0, l: rand(1.7, 1) }) }
    }
    const at = (e: PointerEvent) => { const r = svg.getBoundingClientRect(); return [40 + ((e.clientX - r.left) / r.width) * 432, 60 + ((e.clientY - r.top) / r.height) * 380] }
    const down = (e: PointerEvent) => { const [x, y] = at(e); drag = { x0: x, l: null, moved: 0, dir: 0 }; svg.setPointerCapture(e.pointerId); lx.to = x; ly.to = y - 34; hold = 2.5; idle = 0; wake(svg) }
    const move = (e: PointerEvent) => {
      if (!drag) return
      const [x, y] = at(e), dx = x - drag.x0
      lx.to = x; ly.to = y - 34; hold = 2.5; drag.moved = Math.max(drag.moved, Math.abs(dx))
      if (!drag.l && drag.moved > 8) { drag.dir = dx < 0 ? 1 : -1; drag.l = add(dx < 0 ? 0 : 1, dx < 0 ? 0 : 1); drag.l.s.k = 400; drag.l.s.c = 34 }
      if (drag.l) { const k = clamp((-dx * drag.dir) / 210); drag.l.s.to = drag.dir > 0 ? k : 1 - k; if (k >= 1) { drag.l.s.k = 46; drag.l.s.c = 11; drag.l = null; drag.x0 = x; drag.moved = 0 } }
    }
    const done = () => {
      if (!drag) return
      if (drag.l) { const s = drag.l.s; s.k = 46; s.c = 11; s.to = drag.dir > 0 ? (s.x > 0.22 ? 1 : 0) : s.x < 0.78 ? 0 : 1 } else if (drag.moved < 8) bloom()
      drag = null; next = 4
    }
    const stop = watch(svg, (d, t) => {
      next -= d; hold -= d; idle += d
      if (next < 0 && !drag && !calm() && idle < 14) { next = 4.5; flip() }
      if (hold < 0 && !calm()) { lx.to = 345 + Math.sin(t * 0.7) * 34; ly.to = 196 + Math.sin(t * 1.1) * 16 }
      leaves = leaves.filter((l) => { l.s.step(d); shape(l); const end = drag?.l !== l && (l.s.to === 0 || l.s.to === 1) && Math.abs(l.s.x - l.s.to) < 0.012 && Math.abs(l.s.v) < 0.05; if (end) l.p.remove(); return !end })
      const x = lx.step(d), y = ly.step(d), q = sq.step(d)
      clip.setAttribute('transform', `translate(${x} ${y})`); lens.setAttribute('transform', `translate(${x} ${y})`); big.setAttribute('transform', `translate(${x} ${y}) scale(1.28) translate(${-x} ${-y})`)
      book.setAttribute('transform', `translate(256 375) scale(${2 - q} ${q}) translate(-256 -375)`)
      chars = chars.filter((c) => { c.a += d; c.vy += 170 * d; c.x += c.vx * d; c.y += c.vy * d; c.r += c.w * d; const k = c.a / c.l; c.t.setAttribute('transform', `translate(${c.x} ${c.y}) rotate(${c.r}) scale(${clamp(k * 8)})`); c.t.setAttribute('opacity', String(clamp((1 - k) * 2.2))); if (k >= 1) c.t.remove(); return k < 1 })
      return !(calm() || (idle > 20 && !drag && !leaves.length))   // 한동안 만지지 않으면 쉰다
    })
    const down0 = (e: Event) => e.preventDefault(), evs = [['pointerdown', down], ['pointermove', move], ['pointerup', done], ['pointercancel', done], ['mousedown', down0]] as const
    evs.forEach(([n, f]) => svg.addEventListener(n, f as EventListener))
    return () => { stop(); evs.forEach(([n, f]) => svg.removeEventListener(n, f as EventListener)); box.replaceChildren(); text.replaceChildren() }
  }, [])
  const n = (s: string) => `${id}${s}`
  return (
    <svg ref={ref} data-own viewBox="40 60 432 380" role="img" aria-label="책장이 넘어가는 책" className={`touch-pan-y overflow-visible select-none ${className ?? ''}`}>
      <defs>
        <linearGradient id={n('l')} x1="0" y1="1" x2="1" y2="0"><stop style={{ stopColor: `color-mix(in srgb, ${up} 78%, black)` }} /><stop offset="1" style={{ stopColor: up }} /></linearGradient>
        <linearGradient id={n('r')} x1="0" y1="1" x2="1" y2="0"><stop style={{ stopColor: up }} /><stop offset="1" style={{ stopColor: `color-mix(in srgb, ${up} 45%, white)` }} /></linearGradient>
        <clipPath id={n('c')}><circle data-p="clip" r="60" transform="translate(350 196)" /></clipPath>
      </defs>
      <g id={n('b')} data-p="book">
        <path d="M247 196c-32-27-78-39-129-37a12 12 0 0 0-12 12v158a12 12 0 0 0 12 12c50-2 96 9 129 34z" fill={`url(#${n('l')})`} />
        <path d="M265 196c32-27 78-39 129-37a12 12 0 0 1 12 12v158a12 12 0 0 1-12 12c-50-2-96 9-129 34z" fill={`url(#${n('r')})`} />
        <path d="M142 214c26 1 49 6 70 16M142 258c26 1 49 6 70 16M370 214c-26 1-49 6-70 16M370 258c-26 1-49 6-70 16" fill="none" stroke="#1B2025" strokeWidth="10" strokeLinecap="round" opacity=".5" />
        <g data-p="leaves" />
      </g>
      <g data-p="glyphs" fontWeight="800" textAnchor="middle" className="fill-up" />
      <g clipPath={`url(#${n('c')})`}><rect width="512" height="512" className="fill-card" /><g data-p="big"><use href={`#${n('b')}`} /></g></g>
      <g data-p="lens" transform="translate(350 196)"><circle r="60" fill="#fff" fillOpacity=".08" stroke="#fff" strokeOpacity=".5" strokeWidth="2.5" /><path d="M-41-19a45 45 0 0 1 39-26" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="6" strokeLinecap="round" /></g>
    </svg>
  )
}
