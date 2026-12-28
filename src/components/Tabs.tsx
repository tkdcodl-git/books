// 화면 탭 — 고른 바탕이 앞끝부터 늘어나며 미끄러진다
import { useLayoutEffect, useRef } from 'react'
import { cn } from '@/lib/cn'
import { calm } from '@/lib/motion'
import { TabIcon } from './TabIcon'

export function Tabs({ tabs, at, phone, onGo, className }: { tabs: readonly { id: string; name: string }[]; at: string; phone?: boolean; onGo: (id: string) => void; className: string }) {
  const nav = useRef<HTMLElement>(null), was = useRef<{ pill: DOMRect; icons: number[] } | null>(null)
  useLayoutEffect(() => {
    const pill = nav.current!.querySelector<HTMLElement>('[data-pill]')!, icons = [...nav.current!.querySelectorAll('svg')], old = was.current, now = { pill: pill.getBoundingClientRect(), icons: icons.map((i) => i.getBoundingClientRect().left) }
    was.current = now
    if (!old || calm() || !now.pill.width || !old.pill.width) return
    const l = old.pill.left - now.pill.left, r = now.pill.right - old.pill.right, time = { duration: 420, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' }
    pill.animate([{ left: `${l}px`, right: `${r}px` }, { left: `${Math.min(0, l)}px`, right: `${Math.min(0, r)}px`, offset: 0.35 }, { left: '0px', right: '0px' }], time)
    icons.forEach((svg, i) => { const d = old.icons[i] - now.icons[i]; if (Math.abs(d) > 0.5) svg.parentElement!.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], time) })
  }, [at])
  return (
    <nav ref={nav} aria-label="화면" className={cn('isolate', className)}>{tabs.map(({ id, name }) => {
      const on = id === at
      return (
        <button key={id} type="button" aria-current={on ? 'page' : undefined} aria-label={name} onClick={() => onGo(id)}
          className={cn('press relative inline-flex items-center justify-center rounded-full text-[13px] font-semibold', phone ? cn('h-11', on ? 'flex-[2]' : 'flex-1') : 'hit h-9 px-4', on ? 'text-up' : 'text-dim')}>
          {on && <i data-pill aria-hidden className="absolute inset-0 -z-10 rounded-full border border-up/40 bg-tab" />}
          <span className="inline-flex items-center gap-1.5"><TabIcon id={id} on={on} />{(on || !phone) && <span className={cn(on && phone && 'tab-name')}>{name}</span>}</span>
        </button>
      )
    })}</nav>
  )
}
