// 검색 — 내 서재의 제목·저자와 요약에서 찾는다
import { Search as Glass, SearchX, TextSearch } from 'lucide-react'
import { useMemo, useRef, type ReactNode } from 'react'
import { create } from 'zustand'
import { Button, Empty, Input, Source } from '@/components/ui'
import { useBooks } from '@/data/store'
import { withKeyboard } from '@/lib/keyboard'
import { goNow } from '@/lib/route'
import { matches, pick } from '@/lib/stats'
import { FoundList, Rows, useFound } from './Library'

const BOX = 'search-box'
/** 검색 화면으로 가면서 키보드를 연다. 누르거나 민 손짓 안에서 불러야 한다 */
export const goSearch = () => withKeyboard(BOX, () => goNow('#/search'))
/** 책을 보고 돌아와도 검색어가 남는다 */
const useWord = create(() => ({ q: '' }))

/** instead: 책을 받는 중이거나 못 받았을 때 결과 자리에 보일 것. 입력칸은 그때도 있어야 키보드가 열린다 */
export function Search({ onAdd, instead }: { onAdd: () => void; instead?: ReactNode }) {
  const { books, readings } = useBooks(), { q } = useWord(), word = q.trim(), search = useFound(q), box = useRef<HTMLInputElement>(null)
  const pool = useMemo(() => pick(books, readings, { status: 'all', genre: '', year: '', sort: 'read' }), [books, readings])
  const shown = word ? pool.filter((b) => matches(b, q)) : [], found = pool.flatMap((book) => { const x = search.found.find((h) => h.book_id === book.id); return x ? [{ book, x }] : [] })
  return (
    <div className="space-y-4">
      <form role="search" className="relative" onSubmit={(e) => { e.preventDefault(); box.current?.blur() }}>
        <Glass className="pointer-events-none absolute top-3.5 left-3.5 size-4 text-dim" aria-hidden /><Input ref={box} id={BOX} type="search" enterKeyHint="search" aria-label="내 책 검색" placeholder="제목, 저자, 요약 속 문장" value={q} onChange={(e) => useWord.setState({ q: e.target.value })} className="pl-10" />
      </form>
      {instead ?? <>
      {!word && <Empty icon={TextSearch} title="내 책에서 찾기">제목과 저자, 적어 둔 요약까지 한 번에 찾아요.</Empty>}
      {shown.length > 0 && <section><h2 className="text-[13px] font-bold">책 {shown.length}권</h2><Rows books={shown} readings={readings} /></section>}
      <FoundList items={found} bad={search.bad} />
      {word && !shown.length && !found.length && !search.busy && !search.bad && <Empty icon={SearchX} title="내 서재에는 없어요" action={<Button kind="primary" small onClick={onAdd}><Glass className="size-4" aria-hidden />새 책 찾기</Button>}>검색어를 줄여 보거나 새 책으로 추가해 보세요.</Empty>}
      {(shown.length > 0 || found.length > 0) && <Source />}
      </>}
    </div>
  )
}
