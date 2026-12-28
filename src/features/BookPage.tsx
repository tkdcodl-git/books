import { ChevronLeft, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { ask, toast } from '@/components/feedback'
import { Sheet } from '@/components/Sheet'
import { Badge, Bone, Button, Card, Chips, Cover, Empty, IconButton, Problem, Source, Stars, Title } from '@/components/ui'
import { say } from '@/data/client'
import { loadText, useBooks } from '@/data/store'
import { period } from '@/lib/dates'
import { back } from '@/lib/route'
import type { Book, BookText, Reading } from '@/lib/types'
import { BookFields, bookOf, formOf, type BookForm } from './BookFields'
import { editReading, newReading, ReadingFields, readingOf, type ReadingForm } from './ReadingFields'

const TABS = [['about', '책소개'], ['toc', '목차·요약'], ['log', '독서 이력']] as const

export function BookPage({ id }: { id: string }) {
  const { state, books, load, deleteBook } = useBooks(), book = books.find((b) => b.id === id)
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('about')
  const [text, setText] = useState<BookText | 'error' | null>(null), [edit, setEdit] = useState(false)
  const fetchText = useCallback(() => { let on = true; setText(null); loadText(id).then((t) => on && setText(t), (e) => { console.error(e); if (on) setText('error') }); return () => { on = false } }, [id])
  const have = !!book
  useEffect(() => (have ? fetchText() : undefined), [have, fetchText])

  if (state === 'error') return <Empty icon={TriangleAlert} title="책을 불러오지 못했어요" action={<Button small onClick={load}>다시 시도</Button>} />
  if (!book) return state === 'ready' ? <Empty title="서재에 없는 책이에요" action={<Button small onClick={back}>돌아가기</Button>} /> : <div role="status" aria-label="불러오는 중" className="flex gap-4"><Bone className="h-40 w-28" /><div className="flex-1 space-y-3 pt-2"><Bone className="h-5 w-3/4" /><Bone className="h-4 w-1/2" /></div></div>

  const remove = async () => {
    if (!(await ask('이 책을 삭제할까요?', `'${book.title}'의 요약과 독서 이력도 함께 지워지고 되돌릴 수 없어요.`))) return
    try { await deleteBook(id); toast('삭제했어요'); back() } catch (e) { toast(say(e, '삭제하지 못했어요. 다시 시도해 주세요.')) }
  }
  const facts = [['출판사', book.publisher], ['장르', book.genre], ['발행년도', book.published_year && `${book.published_year}년`], ['페이지수', book.page_count && `${book.page_count.toLocaleString()}쪽`]].filter(([, v]) => v)
  const loading = <div role="status" aria-label="불러오는 중" className="space-y-2.5">{[1, 2, 3, 4].map((i) => <Bone key={i} className="h-4" />)}</div>
  const ready = (show: (t: BookText) => ReactNode) => text === null ? loading : text === 'error' ? <Empty icon={TriangleAlert} title="내용을 불러오지 못했어요" action={<Button small onClick={fetchText}>다시 시도</Button>} /> : show(text)
  return (
    <div className="space-y-4">
      <div className="-mt-1 flex items-center justify-between"><button type="button" onClick={back} className="press -ml-1 flex h-11 items-center gap-0.5 pr-3 text-[15px] font-semibold"><ChevronLeft className="size-5" aria-hidden />서재</button>
        <div className="-mr-2 flex gap-1"><IconButton icon={Pencil} label="책 정보 수정" onClick={() => setEdit(true)} disabled={!text || text === 'error'} className="disabled:opacity-40" /><IconButton icon={Trash2} label="책 삭제" onClick={remove} /></div></div>
      <div className="flex gap-4">
        <Cover src={book.cover_url} title={book.title} className="w-28 self-start min-[769px]:w-36" />
        <div className="min-w-0 flex-1">
          <h1 className="text-[17px] leading-6 font-bold min-[769px]:text-[22px] min-[769px]:leading-8">{book.title}</h1>
          {book.author && <p className="mt-1 text-[13px] leading-5 text-dim">{book.author}</p>}
          <dl className="mt-3 space-y-1 text-xs">{facts.map(([k, v]) => <div key={k as string} className="flex gap-2"><dt className="w-12 shrink-0 text-dim">{k}</dt><dd className="min-w-0">{v}</dd></div>)}</dl>
        </div>
      </div>
      <Chips label="책 상세" value={tab} options={TABS} onChange={setTab} />
      {tab === 'about' && <Card>{ready((t) => t.description ? <p className="text-[15px] leading-7 whitespace-pre-line">{t.description}</p> : <Empty title="책소개가 없어요" action={<Button small onClick={() => setEdit(true)}>책소개 입력</Button>} />)}</Card>}
      {tab === 'toc' && <Card>{ready((t) => t.toc_raw ? <p className="text-[15px] leading-7 whitespace-pre-line">{t.toc_raw}</p> : <Empty title="목차가 없어요" action={<Button small onClick={() => setEdit(true)}>목차 붙여넣기</Button>}>서점이나 책의 목차를 복사해 붙여넣으세요.</Empty>)}</Card>}
      {tab === 'log' && <Log book={book} />}
      {book.source_url && <Source href={book.source_url} />}
      {text && text !== 'error' && <EditBook open={edit} book={book} text={text} onClose={() => setEdit(false)} onSaved={setText} />}
    </div>
  )
}

function EditBook({ open, book, text, onClose, onSaved }: { open: boolean; book: Book; text: BookText; onClose: () => void; onSaved: (t: BookText) => void }) {
  const [form, setForm] = useState<BookForm>(() => formOf({ ...book, ...text })), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const update = useBooks((s) => s.updateBook)
  useEffect(() => { if (open) { setForm(formOf({ ...book, ...text })); setErr('') } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    const b = bookOf(form)
    if (typeof b === 'string') { setErr(b); return }
    setBusy(true); setErr('')
    try { await update(book.id, b); onSaved({ description: b.description, toc_raw: b.toc_raw }); onClose(); toast('저장했어요') }
    catch (e) { setErr(say(e, '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.')) } finally { setBusy(false) }
  }
  return <Sheet open={open} onClose={onClose} locked={busy} title="책 정보 수정" footer={<><Button onClick={onClose} disabled={busy}>취소</Button><Button kind="primary" busy={busy} onClick={save}>저장</Button></>}><div className="space-y-4"><BookFields form={form} onChange={(f) => { setForm(f); setErr('') }} /><Problem>{err}</Problem></div></Sheet>
}

function Log({ book }: { book: Book }) {
  const list = useBooks((s) => s.readings[book.id]) ?? [], { saveReading, deleteReading } = useBooks.getState()
  const [open, setOpen] = useState(false), [target, setTarget] = useState<Reading | null>(null), [form, setForm] = useState<ReadingForm>(newReading), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const show = (r: Reading | null) => { setTarget(r); setForm(r ? editReading(r) : newReading()); setErr(''); setOpen(true) }
  const save = async () => {
    const r = readingOf(form)
    if (typeof r === 'string') { setErr(r); return }
    setBusy(true); setErr('')
    try { await saveReading(book.id, r, target?.id); setOpen(false); toast('저장했어요') }
    catch (e) { setErr(say(e, '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.')) } finally { setBusy(false) }
  }
  const remove = async () => {
    if (!target || !(await ask('이 이력을 삭제할까요?', '별점과 감상도 함께 지워지고 되돌릴 수 없어요. 책은 남아요.'))) return
    setBusy(true)
    try { await deleteReading(target); setOpen(false); toast('삭제했어요') } catch (e) { setErr(say(e, '삭제하지 못했어요. 다시 시도해 주세요.')) } finally { setBusy(false) }
  }
  return (
    <Card>
      <Title action={<Button small onClick={() => show(null)}><Plus className="size-4" aria-hidden />이력 추가</Button>}>독서 이력</Title>
      {!list.length ? <Empty title="아직 이력이 없어요" /> : (
        <ul className="divide-y">{list.map((r) => (
          <li key={r.id}><button type="button" onClick={() => show(r)} aria-label={`${period(r) || '날짜 없음'} 이력 수정`} className="press w-full py-3 text-left">
            <span className="flex items-center gap-2"><Badge status={r.status} /><span className="flex-1 text-[15px] font-semibold">{period(r) || (r.status === 'want' ? '' : '날짜 없음')}</span><Stars n={r.rating} /></span>
            {r.review && <span className="mt-1.5 block text-[13px] leading-5 whitespace-pre-line text-dim">{r.review}</span>}
          </button></li>))}</ul>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} locked={busy} title={target ? '이력 수정' : '이력 추가'}
        footer={<>{target && <Button kind="dangerText" onClick={remove} disabled={busy}>삭제</Button>}<Button onClick={() => setOpen(false)} disabled={busy}>취소</Button><Button kind="primary" busy={busy} onClick={save}>저장</Button></>}>
        <div className="space-y-4"><ReadingFields form={form} onChange={(f) => { setForm(f); setErr('') }} /><Problem>{err}</Problem></div>
      </Sheet>
    </Card>
  )
}
