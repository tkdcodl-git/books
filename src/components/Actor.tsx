// 책 상세의 표지 — 읽는 상태에 맞춰 스스로 움직인다. 톡 누르면 바로 하고, 읽는 중에는 꾹 누르면 완독으로 적는다
import { useEffect, useRef, useState } from 'react'
import { calm, clamp, wake, watch, wipe } from '@/lib/motion'
import { SCENES, type Scene, type SceneId } from '@/lib/scenes'
import { cn } from '@/lib/cn'
import { Cover } from './ui'

const TOP = 60, SIDE = 40, HOLD = 0.85
export function Actor({ src, title, scene, className, onHold }: { src: string | null; title: string; scene: SceneId | null; className?: string; /** 꾹 눌렀을 때 */ onHold?: () => Promise<void> }) {
  const box = useRef<HTMLButtonElement>(null), body = useRef<HTMLSpanElement>(null), a = useRef<HTMLCanvasElement>(null), b = useRef<HTMLCanvasElement>(null), ring = useRef<SVGRectElement>(null)
  const live = useRef<Scene | null>(null), hold = useRef({ on: false, k: 0, fired: false }), last = useRef(onHold), [busy, setBusy] = useState(false)
  last.current = onHold
  useEffect(() => {
    const el = box.current!
    if (!scene) { live.current = null; return }
    const s = (live.current = SCENES[scene]())
    let next = 0.7, idle = 0
    const mark = () => { idle = 0 }
    el.addEventListener('pointerdown', mark)
    const stop = watch(el, (d, t) => {
      const h = hold.current
      idle += d
      if (!calm() && (next -= d) < 0 && idle < 16) { next = 5.5; s.go() }
      if (h.on || h.k > 0) {
        h.k = clamp(h.k + (h.on ? d / HOLD : -d * 2.6))
        ring.current!.style.strokeDasharray = `${h.k} 1`; ring.current!.style.opacity = h.k > 0.12 ? '1' : '0'
        if (h.k >= 1 && h.on) { h.on = false; h.k = 0; h.fired = true; ring.current!.style.opacity = '0'; setBusy(true); void last.current?.().finally(() => setBusy(false)) }
      }
      const back = wipe(a.current!), front = wipe(b.current!)
      back.translate(SIDE, TOP); front.translate(SIDE, TOP)
      const shake = h.on && !calm() ? Math.sin(t * 70) * h.k * h.k * 2 : 0
      body.current!.style.transform = `translateX(${shake}px) ${s.draw(d, t, back, front, el.clientWidth, el.clientHeight)}`
      if (calm() || (idle > 24 && !h.on && h.k === 0)) return false   // 한동안 만지지 않으면 쉰다
    })
    return () => { stop(); el.removeEventListener('pointerdown', mark) }
  }, [scene])
  const press = () => { hold.current.fired = false; if (onHold && !busy) hold.current.on = true; wake(box.current!) }, free = () => { hold.current.on = false }
  const plate = 'pointer-events-none absolute max-w-none', size = { left: -SIDE, top: -TOP, width: `calc(100% + ${SIDE * 2}px)`, height: `calc(100% + ${TOP + 40}px)` }
  return (
    <button ref={box} type="button" aria-label={onHold ? '표지. 꾹 누르면 완독으로 적기' : '표지'} aria-busy={busy} className={cn('relative block shrink-0 touch-pan-y self-start select-none [-webkit-touch-callout:none]', className)}
      onPointerDown={press} onPointerUp={free} onPointerCancel={free} onPointerLeave={free} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === ' ' && !e.repeat) press() }} onKeyUp={free} onClick={() => { if (!hold.current.fired) { live.current?.go(); wake(box.current!) } }}>
      <canvas ref={a} aria-hidden className={plate} style={size} />
      <span ref={body} className={cn('relative block', scene === 'reading' && 'origin-left')}><Cover src={src} title={title} /></span>
      <canvas ref={b} aria-hidden className={cn(plate, 'z-10')} style={size} />
      <svg aria-hidden className="pointer-events-none absolute -inset-[7px] z-10 size-[calc(100%+14px)] overflow-visible" fill="none"><rect ref={ring} width="100%" height="100%" rx="14" pathLength="1" strokeWidth="4" strokeLinecap="round" className="stroke-up" style={{ opacity: 0, strokeDasharray: '0 1' }} /></svg>
    </button>
  )
}
