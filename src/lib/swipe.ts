import { useEffect, useRef, type RefObject } from 'react'
import { go } from './route'

const EDGE = 24   // 화면 가장자리는 Safari 의 뒤로·앞으로 가기에 양보한다
/** 이 자리에서 시작한 손짓은 화면을 넘기지 않는다: 입력칸, 옆으로 넘기는 줄, 제 손짓이 있는 것(data-own) */
const taken = (el: Element | null, root: Element) => {
  for (; el && el !== root; el = el.parentElement) if (el.matches('input,textarea,select,[data-own]') || (el.scrollWidth > el.clientWidth + 1 && /auto|scroll/.test(getComputedStyle(el).overflowX))) return true
  return false
}

/** 손가락으로 좌우로 밀어 옆 화면으로 간다. to = [왼쪽 화면, 오른쪽 화면], 없으면 살짝만 끌린다. null 이면 끈다.
 *  at 에 적은 주소는 손을 떼는 순간 바로 부른다(키보드를 열 화면) */
export function useSwipe(ref: RefObject<HTMLElement | null>, to: readonly [string | undefined, string | undefined] | null, at: Record<string, () => void> = {}) {
  const now = useRef(to), jump = useRef(at)
  now.current = to; jump.current = at
  useEffect(() => {
    const el = ref.current!
    let start: { x: number; y: number; t: number } | null = null, on = false, dx = 0, busy = false
    const calm = matchMedia('(prefers-reduced-motion: reduce)')
    const slide = (from: string, end: string, ms: number) => el.animate([{ transform: from }, { transform: end }], { duration: calm.matches ? 1 : ms, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }).finished.catch(() => {})
    const clear = () => { start = null; on = false; dx = 0; el.style.transform = '' }
    const down = (e: TouchEvent) => {
      if (e.touches.length > 1) { if (on) void slide(el.style.transform, 'none', 200); clear(); return }
      const p = e.touches[0]
      if (busy || !now.current || p.clientX < EDGE || p.clientX > innerWidth - EDGE || (visualViewport?.scale ?? 1) > 1.01 || !(getSelection()?.isCollapsed ?? true) || taken(e.target as Element, el)) return
      start = { x: p.clientX, y: p.clientY, t: e.timeStamp }
    }
    const move = (e: TouchEvent) => {
      if (!start || !now.current) return
      const x = e.touches[0].clientX - start.x, y = e.touches[0].clientY - start.y
      if (!on) {
        if (Math.abs(x) < 10 && Math.abs(y) < 10) return
        if (Math.abs(x) < Math.abs(y) * 1.5) { start = null; return }   // 위아래 스크롤
        on = true
      }
      if (e.cancelable) e.preventDefault()
      dx = now.current[x > 0 ? 0 : 1] ? x : x * 0.2
      el.style.transform = `translateX(${dx}px)`
    }
    const up = async (e: TouchEvent) => {
      if (!start || !on) { start = null; return }
      const side = dx > 0 ? 0 : 1, next = now.current?.[side], fast = Math.abs(dx) / Math.max(1, e.timeStamp - start.t) > 0.4 && Math.abs(dx) > 40, spot = `translateX(${dx}px)`
      const pass = e.type === 'touchend' && next && (fast || Math.abs(dx) > innerWidth * 0.3)
      clear()
      if (!pass) { void slide(spot, 'none', 220); return }
      // 입력칸을 잡은 채 화면을 옆에서 밀어 오면 아이폰이 따라 스크롤하므로 서서히 나타나게만 한다
      if (jump.current[next]) { jump.current[next](); el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm.matches ? 1 : 200 }); return }
      busy = true
      const sign = side ? -1 : 1
      await slide(spot, `translateX(${sign * 100}%)`, 130)
      addEventListener('hashchange', () => requestAnimationFrame(() => { void slide(`translateX(${-sign * 60}%)`, 'none', 240); busy = false }), { once: true })
      go(next)
    }
    el.addEventListener('touchstart', down, { passive: true }); el.addEventListener('touchmove', move, { passive: false })
    el.addEventListener('touchend', up); el.addEventListener('touchcancel', up)
    return () => { el.removeEventListener('touchstart', down); el.removeEventListener('touchmove', move); el.removeEventListener('touchend', up); el.removeEventListener('touchcancel', up) }
  }, [ref])
}
