import { CalendarDays, ChartNoAxesColumn, Library as Books, Plus, Search as Glass, Settings as Gear, TextSearch, TriangleAlert, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Feedback } from '@/components/feedback'
import { Bone, Button, Empty } from '@/components/ui'
import { useBooks } from '@/data/store'
import { ADD_BOX, AddBook, type Picked } from '@/features/AddBook'
import { BookPage } from '@/features/BookPage'
import { Dashboard } from '@/features/Dashboard'
import { Gate } from '@/features/Gate'
import { History } from '@/features/History'
import { GRID, Library } from '@/features/Library'
import { goSearch, Search } from '@/features/Search'
import { Settings } from '@/features/Settings'
import { cn } from '@/lib/cn'
import { withKeyboard } from '@/lib/keyboard'
import { go, parse, useHash } from '@/lib/route'
import { useSwipe } from '@/lib/swipe'

const TABS: { id: 'home' | 'library' | 'search' | 'history' | 'settings'; name: string; icon: LucideIcon }[] = [{ id: 'home', name: '대시보드', icon: ChartNoAxesColumn }, { id: 'library', name: '서재', icon: Books }, { id: 'search', name: '검색', icon: TextSearch }, { id: 'history', name: '이력', icon: CalendarDays }, { id: 'settings', name: '설정', icon: Gear }]

export const App = () => <><Gate><Shell /></Gate><Feedback /></>

function Shell() {
  const hash = useHash(), route = parse(hash), [add, setAdd] = useState(false), [picked, setPicked] = useState<Picked | null>(null)
  const load = useBooks((s) => s.load), state = useBooks((s) => s.state)
  useEffect(() => {
    void load()
    // 홈 화면 앱은 며칠씩 떠 있다 → 5분 넘게 떠났다 돌아오면 다른 기기에서 바뀐 것을 조용히 받는다
    let left = 0
    const turn = () => { if (document.visibilityState === 'hidden') left = Date.now(); else if (left && Date.now() - left > 300_000) void load() }
    document.addEventListener('visibilitychange', turn)
    return () => document.removeEventListener('visibilitychange', turn)
  }, [load])
  useEffect(() => { setAdd(false); scrollTo(0, 0) }, [hash])
  const tab = route.page === 'book' ? 'library' : route.page, onAdd = () => withKeyboard(ADD_BOX, () => { setPicked(null); setAdd(true) })
  const main = useRef<HTMLElement>(null), at = TABS.findIndex((t) => t.id === route.page), side = (i: number) => TABS[i] && `#/${TABS[i].id}`
  useSwipe(main, at < 0 ? null : [side(at - 1), side(at + 1)], { '#/search': goSearch })   // 책 상세에서는 넘기지 않는다
  const wait = <div role="status" aria-label="불러오는 중" className={GRID}>{Array.from({ length: 9 }, (_, i) => <div key={i} className="space-y-2"><Bone className="aspect-[2/3]" /><Bone className="h-3 w-4/5" /></div>)}</div>
  const broken = <Empty icon={TriangleAlert} title="책을 불러오지 못했어요" action={<Button small onClick={load}>다시 시도</Button>}>인터넷 연결을 확인하고 다시 시도해 주세요.</Empty>
  const tabs = (phone: boolean) => TABS.map(({ id, name, icon: Icon }) => {
    const on = id === tab
    return (
      <button key={id} type="button" aria-current={on ? 'page' : undefined} aria-label={name} onClick={() => (id === 'search' ? goSearch() : go(`#/${id}`))}
        className={cn('press inline-flex items-center justify-center gap-1.5 rounded-full border border-transparent text-[13px] font-semibold', phone ? cn('h-11', on ? 'flex-[2]' : 'flex-1') : 'hit h-9 px-4', on ? 'border-up/40 bg-tab text-up' : 'text-dim')}>
        <Icon className="size-5" aria-hidden />{(on || !phone) && name}
      </button>
    )
  })
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="sticky top-0 z-30 border-b bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-11 max-w-[1200px] items-center gap-4 px-4 min-[769px]:h-14 min-[769px]:px-6">
          <p className="flex flex-1 items-center gap-2 text-[17px] font-extrabold tracking-tight"><i aria-hidden className="size-3.5 rounded-[5px] bg-[conic-gradient(from_210deg,#B7A4FF,#5B8CFF,var(--color-up),#7DB4FF,#B7A4FF)]" />독서관리</p>
          <nav aria-label="화면" className="hidden rounded-full bg-surface p-1 min-[769px]:flex">{tabs(false)}</nav>
          <button type="button" onClick={onAdd} className="press hit hidden h-9 items-center gap-1.5 rounded-full bg-up px-4 text-[13px] font-semibold text-bg min-[769px]:inline-flex"><Plus className="size-4" aria-hidden />책 추가</button>
        </div>
      </header>
      <main ref={main} className="mx-auto max-w-[1200px] px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+9rem)] min-[769px]:px-6 min-[769px]:pt-6 min-[769px]:pb-16">
        {route.page === 'book' ? <BookPage key={hash} id={route.id} at={route.at} /> : route.page === 'settings' ? <Settings /> : route.page === 'search' ? <Search onPick={(form, manual) => { setPicked({ form, manual }); setAdd(true) }} instead={state === 'error' ? broken : state !== 'ready' ? wait : undefined} /> : state === 'error' ? broken : state !== 'ready' ? wait : route.page === 'history' ? <History /> : route.page === 'library' ? <Library onAdd={onAdd} /> : <Dashboard onAdd={onAdd} />}
      </main>
      {(route.page === 'library' || route.page === 'home') && <button type="button" aria-label="책 추가" onClick={onAdd} className="press fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-20 grid size-14 place-items-center rounded-full bg-up text-bg shadow-[0_16px_48px_rgb(0_0_0/.38)] min-[769px]:hidden"><Glass className="size-6" aria-hidden /></button>}
      <nav aria-label="화면" className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t bg-surface/75 px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+0.25rem)] backdrop-blur-[8px] backdrop-saturate-150 min-[769px]:hidden">{tabs(true)}</nav>
      <AddBook open={add} picked={picked} onClose={() => setAdd(false)} />
    </div>
  )
}
