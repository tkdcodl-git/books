// 장 요약이 채워졌을 때 — 긴 요약이 장별로 찢어져 제자리에 꽂히고, 체크가 그려지고, 형광펜이 제목을 훑는다
import { burst, calm, wait } from './motion'

const row = (id: string) => document.querySelector<HTMLElement>(`[data-ch="${CSS.escape(id)}"]`)
export function cheer(id: string) {
  const li = row(id), dot = li?.querySelector<HTMLElement>('[data-dot]'), name = li?.querySelector<HTMLElement>('[data-name]')
  if (!li || calm()) return
  if (dot) { dot.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1.35)', offset: 0.5 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); burst(dot, 10, 150, ['up', 'fg']) }
  li.querySelector('[data-dot] path')?.animate([{ strokeDasharray: '24', strokeDashoffset: 24 }, { strokeDasharray: '24', strokeDashoffset: 0 }], { duration: 320, delay: 120, fill: 'backwards' })
  name?.animate([{ backgroundSize: '0% 45%', backgroundPosition: '0 85%' }, { backgroundSize: '100% 45%', backgroundPosition: '0 85%', offset: 0.4 }, { backgroundSize: '100% 45%', backgroundPosition: '100% 85%', offset: 0.7 }, { backgroundSize: '0% 45%', backgroundPosition: '100% 85%' }], { duration: 1500, delay: 120, easing: 'ease-in-out' })
}
/** 방금 요약을 넣은 장들. 화면에 보이는 줄로만 날아간다 */
export async function land(ids: string[]) {
  const first = ids.map(row).find(Boolean)
  if (!first || calm()) return
  const r = first.getBoundingClientRect()
  if (r.top < 60 || r.bottom > innerHeight - 160) { first.scrollIntoView({ block: 'center', behavior: 'smooth' }); await wait(450) }
  const spots = ids.map((id) => ({ id, r: row(id)?.querySelector('[data-dot]')?.getBoundingClientRect() })).filter((s): s is { id: string; r: DOMRect } => !!s.r && s.r.top > 50 && s.r.bottom < innerHeight - 60).slice(0, 8)
  const w = 132, h = 30, x = innerWidth / 2 - w / 2, top = Math.max(70, innerHeight / 2 - (spots.length * h) / 2), ease = { fill: 'both', easing: 'cubic-bezier(.3,.7,.1,1)' } as const
  const papers = spots.map((_, i) => { const p = document.createElement('div'); p.className = 'strip'; p.style.cssText = `width:${w}px;height:${h}px`; document.body.append(p); p.animate([{ transform: `translate(${x}px,${top + i * h - innerHeight * 0.6}px) rotate(-5deg)` }, { transform: `translate(${x}px,${top + i * h}px)` }], { duration: 460, ...ease }); return p })
  try {
    await wait(560)
    await Promise.all(spots.map(async ({ id, r: to }, i) => {
      await wait(i * 100)
      const y = top + i * h, side = i % 2 ? 1 : -1, end = `translate(${to.left + to.width / 2 - w / 2}px,${to.top + to.height / 2 - h / 2}px)`
      await papers[i].animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${x + side * 60}px,${y - 26}px) rotate(${side * 13}deg) scale(1.05)`, offset: 0.4 }, { transform: `${end} scale(.12)`, opacity: 1, offset: 0.95 }, { transform: `${end} scale(.05)`, opacity: 0 }], { duration: 620, ...ease }).finished
      cheer(id)
    }))
  } finally { papers.forEach((p) => p.remove()) }
}
