import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { calm, clamp } from './motion'
import { untilt } from './tilt'

const EDGE = 24   // 화면 가장자리는 Safari 의 뒤로·앞으로 가기에 양보한다
/** 이 자리에서 시작한 손짓은 화면을 넘기지 않는다: 입력칸, 옆으로 넘기는 줄, 제 손짓이 있는 것(data-own) */
const taken = (el: Element | null, root: Element) => {
  for (; el && el !== root; el = el.parentElement) if (el.matches('input,textarea,select,[data-own]') || (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX))) return true
  return false
}

export type Swipe = {
  /** 지금 화면. 화면마다 [data-pane=이름] 으로 감싼다 */
  at: string
  /** [왼쪽 화면, 오른쪽 화면], 없으면 살짝만 끌린다. null 이면 끈다 */
  to: readonly [string | undefined, string | undefined] | null
  /** 옆 화면을 곁에 그린다. null 이면 치운다. 돌아올 때는 그려져 있어야 한다 */
  show: (id: string | null) => void
  /** 화면을 바꾸고, 떠나는 화면은 곁에 남긴다. 손을 떼는 순간 바로 부른다(검색은 이 안에서 키보드를 연다) */
  hop: (id: string) => void
}
/** 손가락으로 좌우로 민다. 옆 화면이 나란히 붙어 따라오고, 놓으면 그 자리에서 이어서 미끄러진다 */
export function useSwipe(ref: RefObject<HTMLElement | null>, opts: Swipe) {
  const now = useRef(opts), settle = useRef(() => {}), hopping = useRef(false)
  now.current = opts
  // 미끄러지는 사이에 탭을 누르거나 뒤로 가면 그 자리에서 끝낸다
  useLayoutEffect(() => { if (!hopping.current) settle.current() }, [opts.at])
  useEffect(() => {
    const el = ref.current!, pane = (id?: string | null) => (id ? el.querySelector<HTMLElement>(`[data-pane="${id}"]`) : null)
    let start: { x: number; y: number } | null = null, on = false, dx = 0, near: string | null = null, trail: [number, number][] = [], runs: Animation[] = []
    const end = settle.current = () => {
      runs.forEach((a) => { a.onfinish = null; a.cancel() }); runs = []
      el.querySelectorAll<HTMLElement>('[data-pane]').forEach((p) => { p.style.transform = '' })
      start = null; on = false; dx = 0
      if (near) { near = null; now.current.show(null) }
    }
    const place = () => {
      const { at, to } = now.current, side = dx > 0 ? 0 : 1, next = (dx && to?.[side]) || null
      if (next && next !== near) { near = next; now.current.show(next) }
      const here = next ? dx : dx * 0.2
      pane(at)!.style.transform = `translateX(${here}px)`
      if (near) pane(near)!.style.transform = `translateX(${here + (to?.[0] === near ? -innerWidth : innerWidth)}px)`
    }
    /** 지금 자리에서 끝자리까지 두 화면을 같이 민다 */
    const glide = (list: [HTMLElement, number, number][], ms: number) => {
      runs = list.map(([p, a, b]) => { p.style.transform = b ? `translateX(${b}px)` : ''; return p.animate([{ transform: `translateX(${a}px)` }, { transform: `translateX(${b}px)` }], { duration: calm() ? 1 : ms, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }) })
      runs[0].onfinish = end
    }
    const down = (e: TouchEvent) => {
      if (e.touches.length > 1) { end(); return }
      if (runs.length) end()   // 잇달아 밀면 앞의 것을 끝내고 바로 받는다
      const p = e.touches[0]
      if (!now.current.to || p.clientX < EDGE || p.clientX > innerWidth - EDGE || (visualViewport?.scale ?? 1) > 1.01 || !(getSelection()?.isCollapsed ?? true) || taken(e.target as Element, el)) return
      start = { x: p.clientX, y: p.clientY }
    }
    const move = (e: TouchEvent) => {
      if (!start || !now.current.to) return
      const p = e.touches[0], x = p.clientX - start.x, y = p.clientY - start.y
      if (!on) {
        if (Math.abs(x) < 10 && Math.abs(y) < 10) return
        if (Math.abs(x) < Math.abs(y) * 1.5) { start = null; return }   // 위아래 스크롤
        on = true; start.x += x > 0 ? 10 : -10; trail = []; untilt()   // 알아챈 자리부터 재야 화면이 튀지 않는다
      }
      if (e.cancelable) e.preventDefault()
      dx = p.clientX - start.x
      trail = [...trail.filter(([t]) => e.timeStamp - t < 90), [e.timeStamp, dx]]
      place()
    }
    const up = (e: TouchEvent) => {
      if (!start || !on) { start = null; return }
      const { at, to } = now.current, side = dx > 0 ? 0 : 1, next = to?.[side], W = innerWidth, sign = side ? -1 : 1
      const [t0, x0] = trail[0] ?? [0, 0], speed = ((dx - x0) / Math.max(16, e.timeStamp - t0)) * sign   // 놓기 직전 빠르기. 되밀면 음수
      const pass = e.type === 'touchend' && next && dx && (speed > 0.35 ? Math.abs(dx) > 24 : speed > -0.2 && Math.abs(dx) > W * 0.3)
      const spot = next ? dx : dx * 0.2
      start = null; on = false; dx = 0
      if (!pass) {
        const side = near && pane(near), off = to?.[0] === near ? -W : W
        glide([[pane(at)!, spot, 0], ...(side ? [[side, spot + off, off] as [HTMLElement, number, number]] : [])], 260)
        return
      }
      const ms = clamp((W - Math.abs(spot)) / Math.max(speed, 0.9), 220, 340)
      hopping.current = true; now.current.hop(next); hopping.current = false
      near = at
      glide([[pane(next)!, spot - sign * W, 0], [pane(at)!, spot, sign * W]], ms)
    }
    el.addEventListener('touchstart', down, { passive: true }); el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', up); el.addEventListener('touchcancel', up)
    return () => { settle.current = () => {}; el.removeEventListener('touchstart', down); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', up); el.removeEventListener('touchcancel', up) }
  }, [ref])
}
