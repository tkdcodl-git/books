// 검색 — 내 서재의 제목·저자, 요약, 예스24의 새 책을 한 번에 찾는다
import { Search as Glass, TextSearch } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { create } from 'zustand'
import { Empty, Input } from '@/components/ui'
import { useBooks } from '@/data/store'
import { withKeyboard } from '@/lib/keyboard'
import { goNow } from '@/lib/route'
import { matches, pick } from '@/lib/stats'
import { ByHand } from './AddBook'
import type { BookForm } from './BookFields'
import { Hits } from './Hits'
import { FoundList, Rows, useFound } from './Library'

export const BOX = 'search-box'
/** 검색 화면으로 가면서 키보드를 연다. 누르거나 민 손짓 안에서 불러야 한다 */
export const goSearch = () => withKeyboard(BOX, () => goNow('#/search'))
/** 책을 보고 돌아와도 검색어가 남는다 */
const useWord = create(() => ({ q: '' }))

/** instead: 책을 받는 중이거나 못 받았을 때 결과 자리에 보일 것. 입력칸은 그때도 있어야 키보드가 열린다 */
export function Search({ onPick, instead }: { onPick: (f: BookForm, manual: boolean) => void; instead?: ReactNode }) {
  const { books, readings } = useBooks(), { q } = useWord(), word = q.trim(), search = useFound(q), box = useRef<HTMLInputElement>(null)
  const pool = useMemo(() => pick(books, readings, { status: 'all', genre: '', year: '', sort: 'read' }), [books, readings])
  const shown = word ? pool.filter((b) => matches(b, q)) : [], found = pool.flatMap((book) => { const x = search.found.find((h) => h.book_id === book.id); return x ? [{ book, x }] : [] })
  // 새 책은 글자를 멈춘 뒤에 묻는다. 자판의 검색을 누르면 바로 묻는다
  const [ask, setAsk] = useState<{ q: string } | null>(null), now = () => setAsk((a) => (word ? (a?.q === word ? a : { q: word }) : null))
  useEffect(() => { const t = setTimeout(now, word ? 500 : 0); return () => clearTimeout(t) }, [word]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-4">
      <form role="search" className="relative" onSubmit={(e) => { e.preventDefault(); box.current?.blur(); now() }}>
        <Glass className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-dim" aria-hidden /><Input ref={box} id={BOX} type="search" enterKeyHint="search" aria-label="통합 검색" placeholder="제목, 저자, ISBN, 요약 속 문장" value={q} onChange={(e) => useWord.setState({ q: e.target.value })} className="pl-10" />
      </form>
      {instead ?? <>
      {!word && <Empty icon={TextSearch} title="내 서재와 새 책을 함께 찾기">적어 둔 요약까지 찾고, 새 책은 눌러서 바로 추가해요.</Empty>}
      {shown.length > 0 && <section><h2 className="text-[13px] font-bold">내 서재 {shown.length}권</h2><Rows books={shown} readings={readings} /></section>}
      <FoundList items={found} bad={search.bad} />
      {word && <><Hits ask={ask} title="새 책" onPick={(f) => onPick(f, false)} /><ByHand title={word} onPick={onPick} /></>}
      </>}
    </div>
  )
}
