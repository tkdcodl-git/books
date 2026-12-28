import { LayoutGrid, Library as Books, List, Plus, Search, SearchX } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { create } from 'zustand'
import { Badge, Button, Chips, Cover, Empty, IconButton, Input, Select, Source, Stars } from '@/components/ui'
import { searchSummaries, type Found } from '@/data/backup'
import { useBooks } from '@/data/store'
import { period } from '@/lib/dates'
import { go } from '@/lib/route'
import { matches, NO_GENRE, pick, SORT, yearOf, type Filter, type Sort } from '@/lib/stats'
import { STATUS, type Book, type Reading, type Status } from '@/lib/types'
import { Shelf } from './Shelf'

const VIEW = 'books.view'
export const GRID = 'grid grid-cols-3 gap-x-3 gap-y-5 min-[480px]:grid-cols-4 min-[769px]:grid-cols-6 min-[1200px]:grid-cols-8'
const START: Filter = { q: '', status: 'all', genre: '', year: '', sort: 'read' }
/** 책을 보고 돌아와도 검색과 필터가 남는다 */
const useFilter = create<Filter>(() => START)

/** 요약에서 찾기. 글자를 멈춘 뒤에 한 번만 묻는다 */
export function useFound(q: string) {
  const [s, set] = useState<{ q: string; found: Found[]; bad: boolean }>({ q: '', found: [], bad: false }), word = q.trim()
  useEffect(() => {
    if (!word) return
    let on = true
    const t = setTimeout(() => searchSummaries(word).then((found) => on && set({ q: word, found, bad: false }), (e) => { console.error(e); if (on) set({ q: word, found: [], bad: true }) }), 300)
    return () => { on = false; clearTimeout(t) }
  }, [word])
  return s.q === word && word ? { ...s, busy: false } : { found: [], bad: false, busy: !!word }
}

export function Library({ onAdd }: { onAdd: () => void }) {
  const { books, readings } = useBooks(), f = useFilter(), set = (p: Partial<Filter>) => useFilter.setState(p)
  const [view, setView] = useState(() => (['list', 'shelf'] as const).find((v) => v === localStorage.getItem(VIEW)) ?? 'grid')
  const show = (v: typeof view) => { localStorage.setItem(VIEW, v); setView(v) }
  const search = useFound(f.q)
  const genres = useMemo(() => [...new Set(books.map((b) => b.genre || NO_GENRE))].sort((a, b) => a.localeCompare(b, 'ko')), [books])
  const years = useMemo(() => [...new Set(Object.values(readings).flat().filter((r) => r.status === 'done').map(yearOf))].filter((y) => y !== null).sort((a, b) => b - a), [readings])
  const { status, genre, year, sort } = f
  const pool = useMemo(() => pick(books, readings, { status, genre, year, sort }), [books, readings, status, genre, year, sort])

  if (!books.length) return <Empty title="아직 책이 없어요" action={<Button kind="primary" small onClick={onAdd}><Plus className="size-4" aria-hidden />책 추가</Button>}>제목이나 저자로 찾아 첫 책을 추가해 보세요.</Empty>
  const shown = pool.filter((b) => matches(b, f.q)), found = pool.flatMap((book) => { const x = search.found.find((h) => h.book_id === book.id); return x ? [{ book, x }] : [] })
  const narrowed = status !== 'all' || !!genre || !!year
  return (
    <div className="space-y-4">
      <div className="relative"><Search className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-dim" aria-hidden /><Input type="search" enterKeyHint="search" aria-label="서재 검색" placeholder="제목, 저자, 요약" value={f.q} onChange={(e) => set({ q: e.target.value })} className="pl-10" /></div>
      <Chips label="상태 필터" value={status as Status | 'all'} onChange={(v) => set({ status: v })} options={[['all', '전체'], ...(Object.entries(STATUS) as [Status, string][])]} />
      <div className="grid grid-cols-3 gap-2 min-[769px]:max-w-[480px]">
        <Select name="장르" value={genre} onChange={(e) => set({ genre: e.target.value })} className="truncate"><option value="">모든 장르</option>{genres.map((g) => <option key={g}>{g}</option>)}</Select>
        <Select name="읽은 연도" value={year} onChange={(e) => set({ year: e.target.value })}><option value="">모든 연도</option>{years.map((y) => <option key={y} value={y}>{y}년</option>)}</Select>
        <Select name="정렬" value={sort} onChange={(e) => set({ sort: e.target.value as Sort })}>{Object.entries(SORT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>
      </div>
      <div className="flex min-h-9 items-center gap-3"><p className="text-xs text-dim">{shown.length === books.length ? `${books.length}권` : `${shown.length}권 / 전체 ${books.length}권`}</p>{(narrowed || f.q) && <button type="button" onClick={() => useFilter.setState({ ...START, sort })} className="hit text-xs font-semibold text-up">조건 지우기</button>}<div className="-mr-2 ml-auto flex gap-1"><IconButton icon={Books} label="책장으로 보기" aria-pressed={view === 'shelf'} onClick={() => show('shelf')} className={view === 'shelf' ? 'text-up' : ''} /><IconButton icon={view === 'grid' ? List : LayoutGrid} label={view === 'grid' ? '목록으로 보기' : '표지로 보기'} onClick={() => show(view === 'grid' ? 'list' : 'grid')} /></div></div>
      {!shown.length ? !found.length && !search.busy && <Empty icon={SearchX} title="조건에 맞는 책이 없어요">검색어나 필터를 바꿔 보세요.</Empty> : view === 'shelf' ? <Shelf books={shown} /> : view === 'grid' ? (
        <ul className={GRID}>
          {shown.map((b) => { const r = readings[b.id]?.[0]; return (
            <li key={b.id} className="min-w-0"><button type="button" onClick={() => go(`#/book/${b.id}`)} className="press block w-full text-left">
              <Cover src={b.cover_url} title={b.title} /><span className="mt-2 line-clamp-2 text-[13px] leading-[18px] font-semibold">{b.title}</span>
              <span className="mt-1 flex items-center gap-1.5">{r && <Badge status={r.status} />}<Stars n={r?.rating ?? null} /></span>
            </button></li>) })}
        </ul>
      ) : (
        <Rows books={shown} readings={readings} />
      )}
      <FoundList items={found} bad={search.bad} />
      <div className="pt-4"><Source /></div>
    </div>
  )
}

/** 책 목록. 검색 화면도 함께 쓴다 */
export const Rows = ({ books, readings }: { books: Book[]; readings: Record<string, Reading[]> }) => (
  <ul className="divide-y">
    {books.map((b) => { const r = readings[b.id]?.[0]; return (
      <li key={b.id}><button type="button" onClick={() => go(`#/book/${b.id}`)} className="press flex w-full items-center gap-3 py-2.5 text-left">
        <Cover src={b.cover_url} title={b.title} className="w-10 rounded" />
        <span className="min-w-0 flex-1"><span className="line-clamp-1 text-[15px] font-semibold">{b.title}</span><span className="mt-0.5 line-clamp-1 text-xs text-dim">{[b.author, b.genre].filter(Boolean).join(' · ')}</span></span>
        <span className="flex shrink-0 flex-col items-end gap-1">{r && <Badge status={r.status} />}<span className="flex items-center gap-1.5 text-xs text-dim"><Stars n={r?.rating ?? null} />{r && period(r).split(' ~ ').at(-1)}</span></span>
      </button></li>) })}
  </ul>
)
/** 요약에서 찾은 책 */
export const FoundList = ({ items, bad }: { items: { book: Book; x: Found }[]; bad: boolean }) => (
  <>
    {bad && <p role="alert" className="text-[13px] text-gold">요약은 찾지 못했어요. 인터넷 연결을 확인해 주세요.</p>}
    {items.length > 0 && (
      <section><h2 className="border-t pt-4 text-[13px] font-bold">요약에서 찾음 {items.length}권</h2>
        <ul className="divide-y">{items.map(({ book, x }) => (
          <li key={book.id}><button type="button" onClick={() => go(`#/book/${book.id}/${x.chapter_id ?? 'toc'}`)} className="press flex w-full items-start gap-3 py-3 text-left">
            <Cover src={book.cover_url} title={book.title} className="w-10 rounded" />
            <span className="min-w-0 flex-1"><span className="line-clamp-1 text-[15px] font-semibold">{book.title}</span><span className="mt-0.5 line-clamp-1 text-xs font-semibold text-up">{x.title}</span><span className="mt-1 line-clamp-2 text-[13px] leading-5 text-dim">{x.snippet}</span></span>
          </button></li>))}</ul>
      </section>
    )}
  </>
)
