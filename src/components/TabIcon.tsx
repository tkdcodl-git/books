// 화면 탭 그림 — 멈춰 있을 때는 lucide 그림과 같고, 고른 탭만 4초마다 제 몸짓을 한다(움직임은 styles.css 의 .tabi)
import { useEffect, useRef, type ReactNode } from 'react'
import { calm } from '@/lib/motion'

const DRAW: Record<string, ReactNode> = {
  home: <><path className="b1" d="M5 21v-6" /><path className="b2" d="M12 21V3" /><path className="b3" d="M19 21V9" /></>,
  library: <><path className="s1" d="M4 4v16" /><path className="s2" d="M8 8v12" /><path className="s3" d="M12 6v14" /><path className="s4" d="m16 6 4 14" /></>,
  search: <><path className="q2" d="M21 5H3M10 12H3M10 19H3" /><g className="q1"><circle cx="17" cy="15" r="3" /><path d="m21 19-1.9-1.9" /></g></>,
  history: <><path d="M8 2v4M16 2v4M3 10h18" /><rect x="3" y="4" width="18" height="18" rx="2" /><path className="c1" d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01" /></>,
  settings: <><path className="g1" d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915" /><circle className="g2" cx="12" cy="12" r="3" /></>,
}
export function TabIcon({ id, on }: { id: string; on: boolean }) {
  const ref = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const el = ref.current!
    if (!on || calm()) return
    let rest = 0
    // 몸짓이 끝나면 움직임을 떼어 쉬는 동안 화면을 다시 그리지 않는다
    const act = () => { el.classList.add('live'); clearTimeout(rest); rest = window.setTimeout(() => el.classList.remove('live'), 2050) }
    act()
    const t = setInterval(act, 4000)
    return () => { clearInterval(t); clearTimeout(rest); el.classList.remove('live') }
  }, [on])
  return <svg ref={ref} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="tabi size-5 shrink-0 overflow-visible">{DRAW[id]}</svg>
}
