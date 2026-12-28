// 표지를 누르면 손가락 쪽으로 기울고, 빛이 따라다니고, 누른 자리에서 잉크가 번진다
import { calm, clamp } from './motion'

let now: HTMLElement | null = null
const lean = (e: PointerEvent) => {
  if (!now) return
  const r = now.parentElement!.getBoundingClientRect(), b = now.getBoundingClientRect(), w = Math.max(b.width, 1), x = clamp((e.clientX - b.left) / w), y = clamp((e.clientY - b.top) / Math.max(b.height, 1))
  if (!r.width) return
  now.style.transform = `perspective(500px) rotateX(${(0.5 - y) * 22}deg) rotateY(${(x - 0.5) * 28}deg)`
  now.style.setProperty('--x', `${x * 100}%`); now.style.setProperty('--y', `${y * 100}%`)
}
const free = () => { if (!now) return; now.style.transform = ''; delete now.dataset.lit; now = null }
/** 화면을 밀기 시작하면 표지를 놓아준다 */
export const untilt = free
export function startTilt() {
  addEventListener('pointerdown', (e) => {
    free()
    if (calm() || !(e.target instanceof Element)) return
    const el = [...(e.target.closest('button')?.querySelectorAll<HTMLElement>('[data-cover]') ?? [])].find((c) => { const r = c.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom })
    if (!el) return
    const r = el.getBoundingClientRect(), ink = document.createElement('i')
    ink.className = 'ink'; ink.style.left = `${e.clientX - r.left}px`; ink.style.top = `${e.clientY - r.top}px`
    ink.addEventListener('animationend', () => ink.remove()); el.append(ink)
    now = el; el.dataset.lit = ''; lean(e)
  }, { passive: true })
  addEventListener('pointermove', lean, { passive: true })
  for (const n of ['pointerup', 'pointercancel'] as const) addEventListener(n, free, { passive: true })
}
