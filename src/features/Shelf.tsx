// 서재의 책장 보기 — 책등을 손가락으로 훑으면 책이 솟고 옆 책이 비켜선다
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { calm, spring, wake, watch } from '@/lib/motion'
import { go } from '@/lib/route'
import type { Book } from '@/lib/types'

/** 책등 천 색. 어느 색 묶음에서도 어두운 글자가 읽힌다 */
const CLOTH = ['#9DB1D3', '#8FB09E', '#DDA08F', '#E0CB92', '#B99AB0', '#A3AFB8', '#C9896F', '#B4C3DD', '#C7B08F', '#7FA8A6']
const hash = (s: string) => { let h = 7; for (const c of s) h = (h * 31 + c.codePointAt(0)!) >>> 0; return h }
const wide = (b: Book) => 30 + Math.round(Math.min(16, Math.max(0, ((b.page_count ?? 280) - 160) / 32)))   // 두꺼운 책은 책등도 넓다

export function Shelf({ books }: { books: Book[] }) {
  const box = useRef<HTMLDivElement>(null), [width, setWidth] = useState(0)
  useLayoutEffect(() => { const el = box.current!, ro = new ResizeObserver(() => setWidth(el.clientWidth)); ro.observe(el); setWidth(el.clientWidth); return () => ro.disconnect() }, [])
  const rows = useMemo(() => {
    const out: Book[][] = []
    let left = 0
    if (width) for (const b of books) { const w = wide(b) + 2; if (left < w) { out.push([]); left = width - 20 } out.at(-1)!.push(b); left -= w }
    return out
  }, [books, width])
  return <div ref={box} data-own className="space-y-6">{rows.map((r, i) => <Plank key={r[0].id} books={r} first={i === 0} />)}</div>
}

function Plank({ books, first }: { books: Book[]; first: boolean }) {
  const ref = useRef<HTMLDivElement>(null), slid = useRef(false), name = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    const el = ref.current!, items = [...el.querySelectorAll<HTMLElement>('[data-spine]')], s = items.map(() => ({ y: spring(0, 260, 15), r: spring(0, 220, 13) }))
    const mid = items.map((b) => b.offsetLeft + b.offsetWidth / 2)
    let at: number | null = null, x0 = 0, demo = first && !calm() ? 0 : 9
    const set = (e: PointerEvent) => { at = e.clientX - el.getBoundingClientRect().left; demo = 9; wake(el) }
    const down = (e: PointerEvent) => { x0 = e.clientX; slid.current = false; set(e) }
    const move = (e: PointerEvent) => { if (e.pointerType !== 'mouse' && !e.buttons) return; if (Math.abs(e.clientX - x0) > 10 && e.buttons) slid.current = true; set(e) }
    const out = () => { at = null; wake(el) }, up = (e: PointerEvent) => { if (e.pointerType !== 'mouse') out() }
    const focus = (e: FocusEvent) => { const i = items.indexOf(e.target as HTMLElement); if (i >= 0 && items[i].matches(':focus-visible')) { at = mid[i]; wake(el) } }
    const stop = watch(el, (d) => {
      demo += d
      const p = at ?? (demo < 1.8 ? el.clientWidth * (demo / 1.8) : null), near = p === null ? -1 : mid.reduce((m, c, i) => (Math.abs(c - p) < Math.abs(mid[m] - p) ? i : m), 0)
      let still = p === null
      name.current!.textContent = at === null || near < 0 ? '' : books[near].title
      s.forEach((q, i) => {
        q.y.to = p === null ? 0 : -Math.exp(-(((mid[i] - p) / 30) ** 2)) * 26; q.r.to = p === null || i === near ? 0 : Math.sign(mid[i] - p) * Math.exp(-Math.abs(mid[i] - p) / 46) * 8
        q.y.step(d); q.r.step(d); items[i].style.transform = `translateY(${q.y.x}px) rotate(${q.r.x}deg)`
        if (Math.abs(q.y.x) + Math.abs(q.r.x) > 0.05 || Math.abs(q.y.v) > 0.5) still = false
      })
      return !still
    })
    const evs = [['pointerdown', down], ['pointermove', move], ['pointerleave', out], ['pointercancel', out], ['pointerup', up], ['focusin', focus], ['focusout', out]] as const
    evs.forEach(([n, f]) => el.addEventListener(n, f as EventListener))
    return () => { stop(); evs.forEach(([n, f]) => el.removeEventListener(n, f as EventListener)) }
  }, [books, first])
  return (
    <div>
      <div ref={ref} className="flex h-[186px] touch-pan-y items-end gap-0.5 px-2.5 select-none">
        {books.map((b) => { const h = hash(b.title); return (
          <button key={b.id} type="button" data-spine aria-label={b.title} onClick={() => { if (!slid.current) go(`#/book/${b.id}`) }}
            className="flex shrink-0 origin-bottom items-center justify-center rounded-t-[3px] text-[12px] font-bold text-[#13181C] shadow-[inset_4px_0_0_rgb(255_255_255/.16),inset_-3px_0_0_rgb(0_0_0/.14)] [-webkit-touch-callout:none]"
            style={{ width: wide(b), height: 122 + (h % 9) * 4, background: CLOTH[(h >>> 4) % CLOTH.length] }}><span className="max-h-full overflow-hidden py-2.5 leading-none whitespace-nowrap [writing-mode:vertical-rl]">{b.title}</span></button>) })}
      </div>
      <div className="flex h-7 items-center rounded-b-md border-t border-white/20 bg-pop px-3"><p ref={name} aria-hidden className="truncate text-xs font-semibold" /></div>
    </div>
  )
}
