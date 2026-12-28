import { useEffect, type RefObject } from 'react'
import { spring, wait, wake, watch } from './motion'

const FAR = 70   // 이만큼 당기면 새로 받는다
/** 맨 위에서 아래로 당기면 책갈피가 늘어나고, 충분히 당겨 놓으면 run 을 부른다 */
export function usePull(ref: RefObject<HTMLElement | null>, mark: RefObject<SVGSVGElement | null>, run: (() => Promise<unknown>) | null) {
  useEffect(() => {
    const el = ref.current!, svg = mark.current!, path = svg.firstElementChild!
    if (!run) return
    const y = spring(0, 170, 11), sway = spring(0, 80, 4)
    let from: { x: number; y: number } | null = null, on = false, busy = false
    const stop = watch(svg.parentElement!, (d, t) => {
      y.step(d); sway.step(d)
      const h = Math.max(0, y.x), L = h * 1.05, w = 15 - Math.min(1, h / 110) * 4, a = sway.x + (busy ? Math.sin(t * 7) * 7 : 0), still = !on && !busy && y.to === 0 && Math.abs(y.x) < 0.4 && Math.abs(y.v) < 4
      path.setAttribute('d', still || L < 2 ? '' : `M${17 - w} 0H${17 + w}C${17 + w + a * 0.2} ${L * 0.4} ${17 + w + a * 0.7} ${L * 0.7} ${17 + w + a} ${L}L${17 + a} ${Math.max(0, L - 11)}L${17 - w + a} ${L}C${17 - w + a * 0.7} ${L * 0.7} ${17 - w + a * 0.2} ${L * 0.4} ${17 - w} 0Z`)
      if (still) { el.style.transform = ''; return false }
      el.style.transform = `translateY(${h * 0.85}px)`
    })
    const down = (e: TouchEvent) => { from = !busy && e.touches.length === 1 && scrollY <= 0 && (visualViewport?.scale ?? 1) <= 1.01 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; on = false }
    const move = (e: TouchEvent) => {
      if (!from) return
      const dx = e.touches[0].clientX - from.x, dy = e.touches[0].clientY - from.y
      if (!on) {
        if (Math.abs(dx) > 8 && Math.abs(dx) > dy) { from = null; return }   // 옆으로 넘기기
        if (dy < -4) { from = null; return }
        if (dy > 0 && dy > Math.abs(dx) && e.cancelable) e.preventDefault()
        if (dy < 12) return
        on = true; y.k = 700; y.c = 50
      }
      if (e.cancelable) e.preventDefault()
      y.to = 120 * (1 - Math.exp(-Math.max(0, dy - 12) / 130)); sway.to = Math.max(-26, Math.min(26, dx * 0.25)); wake(svg.parentElement!)
    }
    const up = async (e: TouchEvent) => {
      if (!on) { from = null; return }
      from = null; on = false; y.k = 170; y.c = 11; sway.to = 0; sway.v += y.x * 2
      if (e.type === 'touchend' && y.to > FAR) { busy = true; y.to = 56; wake(svg.parentElement!); await Promise.all([run(), wait(600)]); busy = false }
      y.to = 0; wake(svg.parentElement!)
    }
    el.addEventListener('touchstart', down, { passive: true }); el.addEventListener('touchmove', move, { passive: false }); el.addEventListener('touchend', up); el.addEventListener('touchcancel', up)
    return () => { stop(); path.setAttribute('d', ''); el.style.transform = ''; el.removeEventListener('touchstart', down); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', up); el.removeEventListener('touchcancel', up) }
  }, [ref, mark, run])
}
