import { Library as Books, Plus, Settings as Gear, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Feedback } from '@/components/feedback'
import { useBooks } from '@/data/store'
import { AddBook } from '@/features/AddBook'
import { BookPage } from '@/features/BookPage'
import { Gate } from '@/features/Gate'
import { Library } from '@/features/Library'
import { Settings } from '@/features/Settings'
import { cn } from '@/lib/cn'
import { go, parse, useHash } from '@/lib/route'

const TABS: { id: 'library' | 'settings'; name: string; icon: LucideIcon }[] = [{ id: 'library', name: '서재', icon: Books }, { id: 'settings', name: '설정', icon: Gear }]

export const App = () => <><Gate><Shell /></Gate><Feedback /></>

function Shell() {
  const hash = useHash(), route = parse(hash), [add, setAdd] = useState(false)
  const load = useBooks((s) => s.load)
  useEffect(() => { void load() }, [load])
  useEffect(() => { setAdd(false); scrollTo(0, 0) }, [hash])
  const tab = route.page === 'settings' ? 'settings' : 'library'
  const tabs = (phone: boolean) => TABS.map(({ id, name, icon: Icon }) => {
    const on = id === tab
    return (
      <button key={id} type="button" aria-current={on ? 'page' : undefined} aria-label={name} onClick={() => go(`#/${id}`)}
        className={cn('press inline-flex items-center justify-center gap-1.5 rounded-full border border-transparent text-[13px] font-semibold', phone ? 'h-11 flex-1' : 'h-9 px-4', on ? 'border-up/40 bg-tab text-up' : 'text-dim')}>
        <Icon className="size-5" aria-hidden />{(on || !phone) && name}
      </button>
    )
  })
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-11 max-w-[1200px] items-center gap-4 px-4 min-[769px]:h-14 min-[769px]:px-6">
          <p className="flex flex-1 items-center gap-2 text-[17px] font-extrabold tracking-tight"><i aria-hidden className="size-3.5 rounded-[5px] bg-[conic-gradient(from_210deg,#B7A4FF,#5B8CFF,var(--color-up),#7DB4FF,#B7A4FF)]" />독서관리</p>
          <nav aria-label="화면" className="hidden rounded-full bg-surface p-1 min-[769px]:flex">{tabs(false)}</nav>
          <button type="button" onClick={() => setAdd(true)} className="press hidden h-9 items-center gap-1.5 rounded-full bg-up px-4 text-[13px] font-semibold text-bg min-[769px]:inline-flex"><Plus className="size-4" aria-hidden />책 추가</button>
        </div>
      </header>
      <main className="mx-auto max-w-[1200px] px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+9rem)] min-[769px]:px-6 min-[769px]:pt-6 min-[769px]:pb-16">
        {route.page === 'book' ? <BookPage key={route.id} id={route.id} /> : route.page === 'settings' ? <Settings /> : <Library onAdd={() => setAdd(true)} />}
      </main>
      {route.page === 'library' && <button type="button" aria-label="책 추가" onClick={() => setAdd(true)} className="press fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-20 grid size-14 place-items-center rounded-full bg-up text-bg shadow-[0_16px_48px_rgb(0_0_0/.38)] min-[769px]:hidden"><Plus className="size-6" aria-hidden /></button>}
      <nav aria-label="화면" className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t bg-surface/75 px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+0.25rem)] backdrop-blur-[8px] backdrop-saturate-150 min-[769px]:hidden">{tabs(true)}</nav>
      <AddBook open={add} onClose={() => setAdd(false)} />
    </div>
  )
}
