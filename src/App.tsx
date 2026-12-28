import { Plus, Search as Glass, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Feedback, toast } from '@/components/feedback'
import { Tabs } from '@/components/Tabs'
import { Bone, Button, Empty } from '@/components/ui'
import { useBooks } from '@/data/store'
import { ADD_BOX, AddBook, type Picked } from '@/features/AddBook'
import { BookPage } from '@/features/BookPage'
import { Dashboard } from '@/features/Dashboard'
import { Gate } from '@/features/Gate'
import { History } from '@/features/History'
import { GRID, Library } from '@/features/Library'
import { BOX, goSearch, Search } from '@/features/Search'
import { Settings } from '@/features/Settings'
import { withKeyboard } from '@/lib/keyboard'
import { usePull } from '@/lib/pull'
import { go, goNow, parse, useHash } from '@/lib/route'
import { useSwipe } from '@/lib/swipe'

const TABS = [{ id: 'home', name: '대시보드' }, { id: 'library', name: '서재' }, { id: 'search', name: '검색' }, { id: 'history', name: '이력' }, { id: 'settings', name: '설정' }] as const

const PANE = 'px-4 pt-4 pb-[calc(env(safe-area-inset-bottom)+9rem)] min-[769px]:px-6 min-[769px]:pt-6 min-[769px]:pb-16'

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
  // 칠하기 전에 맨 위로 → 스크롤이 남은 채로 새 화면이 비치지 않는다
  useLayoutEffect(() => { setAdd(false); scrollTo(0, 0) }, [hash])
  const tab = route.page === 'book' ? 'library' : route.page, onAdd = () => withKeyboard(ADD_BOX, () => { setPicked(null); setAdd(true) })
  const main = useRef<HTMLElement>(null), at = TABS.findIndex((t) => t.id === route.page), [near, setNear] = useState<{ id: string; top: number } | null>(null)
  useSwipe(main, {
    at: route.page, to: at < 0 ? null : [TABS[at - 1]?.id, TABS[at + 1]?.id],   // 책 상세에서는 넘기지 않는다
    show: (id) => flushSync(() => setNear(id ? { id, top: scrollY } : null)),
    hop: (id) => { const top = -scrollY; withKeyboard(id === 'search' ? BOX : '', () => { setNear({ id: route.page, top }); goNow(`#/${id}`) }) },
  })
  const mark = useRef<SVGSVGElement>(null), fresh = useCallback(async () => toast(await load() ? '새로 받았어요' : '받지 못했어요. 인터넷 연결을 확인해 주세요'), [load])
  usePull(main, mark, route.page === 'home' || route.page === 'library' || route.page === 'history' ? fresh : null)
  const wait = <div role="status" aria-label="불러오는 중" className={GRID}>{Array.from({ length: 9 }, (_, i) => <div key={i} className="space-y-2"><Bone className="aspect-[2/3]" /><Bone className="h-3 w-4/5" /></div>)}</div>
  const broken = <Empty icon={TriangleAlert} title="책을 불러오지 못했어요" action={<Button small onClick={load}>다시 시도</Button>}>인터넷 연결을 확인하고 다시 시도해 주세요.</Empty>
  const onTab = (id: string) => (id === 'search' ? goSearch() : go(`#/${id}`))
  const show = (id: string) => (id === 'settings' ? <Settings /> : id === 'search' ? <Search onPick={(form, manual) => { setPicked({ form, manual }); setAdd(true) }} instead={state === 'error' ? broken : state !== 'ready' ? wait : undefined} /> : state === 'error' ? broken : state !== 'ready' ? wait : id === 'history' ? <History /> : id === 'library' ? <Library onAdd={onAdd} /> : <Dashboard onAdd={onAdd} />)
  const fab = route.page === 'library' || route.page === 'home'
  return (
    <div className="min-h-dvh overflow-x-clip">
      <header className="sticky top-0 z-30 border-b bg-bg pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-11 max-w-[1200px] items-center gap-4 px-4 min-[769px]:h-14 min-[769px]:px-6">
          <p className="flex flex-1 items-center gap-2 text-[17px] font-extrabold tracking-tight"><i aria-hidden className="size-3.5 rounded-[5px] bg-[conic-gradient(from_210deg,var(--color-blue),var(--color-up),var(--color-gold),var(--color-blue))]" />독서관리</p>
          <Tabs tabs={TABS} at={tab} onGo={onTab} className="hidden rounded-full bg-surface p-1 min-[769px]:flex" />
          <button type="button" onClick={onAdd} className="press hit hidden h-9 items-center gap-1.5 rounded-full bg-point px-4 text-[13px] font-semibold text-on min-[769px]:inline-flex"><Plus className="size-4" aria-hidden />책 추가</button>
        </div>
        <div aria-hidden className="pointer-events-none absolute top-full left-1/2 -ml-[17px] h-px w-[34px]"><svg ref={mark} className="h-[130px] w-[34px] overflow-visible"><path className="fill-up" /></svg></div>
      </header>
      <main ref={main} className="relative mx-auto max-w-[1200px] max-[768px]:min-h-[calc(100dvh-env(safe-area-inset-top)-45px)]">
        {route.page === 'book' ? <div className={PANE}><BookPage key={hash} id={route.id} at={route.at} /></div> : TABS.filter(({ id }) => id === route.page || id === near?.id).map(({ id }) => {
          const beside = id !== route.page && near   // 미는 동안만 곁에 붙는 화면
          return <div key={id} data-pane={id} inert={!!beside} className={PANE} style={beside ? { position: 'absolute', insetInline: 0, top: near.top, height: innerHeight - 45 + Math.max(0, -near.top), overflow: 'clip' } : undefined}>{show(id)}</div>
        })}
      </main>
      {route.page !== 'book' && <button type="button" aria-label="책 추가" onClick={onAdd} data-off={!fab || undefined} className="press fab fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] z-20 grid size-14 place-items-center rounded-full bg-point text-on shadow-[0_16px_48px_rgb(0_0_0/.38)] min-[769px]:hidden"><Glass className="size-6" aria-hidden /></button>}
      <Tabs phone tabs={TABS} at={tab} onGo={onTab} className="fixed inset-x-0 bottom-0 z-30 flex gap-1 border-t bg-surface/75 px-2 pt-1 pb-[calc(env(safe-area-inset-bottom)+0.25rem)] backdrop-blur-[8px] backdrop-saturate-150 min-[769px]:hidden" />
      <AddBook open={add} picked={picked} onClose={() => setAdd(false)} />
    </div>
  )
}
