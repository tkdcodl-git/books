// 메모·밑줄 보관과 메모용 요청문. 요약은 Claude 앱에서 받아 '요약 붙여넣기' 로 넣는다(앱은 AI 를 부르지 않는다)
import { ClipboardCopy, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ask, toast } from '@/components/feedback'
import { Sheet } from '@/components/Sheet'
import { Area, Button, Card, Label, Problem, ScanHint, Select, Title } from '@/components/ui'
import { say } from '@/data/client'
import { deleteNote, saveMemo } from '@/data/outline'
import type { Memo, Outline } from '@/lib/types'

export function Memos({ book, data, reload, onCopy }: { book: string; data: Outline; reload: () => Promise<void>; onCopy: () => void }) {
  const [open, setOpen] = useState(false), [target, setTarget] = useState<Memo | null>(null), [text, setText] = useState(''), [chapter, setChapter] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const { memos, chapters } = data, name = new Map(chapters.map((c) => [c.id, c.title])), [last, setLast] = useState('')
  const [all, setAll] = useState(false), shown = all ? memos : memos.slice(-3)
  useEffect(() => { if (open) { setText(target?.content ?? ''); setChapter(target ? (target.chapter_id ?? '') : last); setErr('') } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const show = (m: Memo | null) => { setTarget(m); setOpen(true) }
  const run = async (work: () => Promise<void>, ok: string, bad: string) => {
    setBusy(true); setErr('')
    try { await work(); await reload(); setOpen(false); toast(ok) } catch (e) { setErr(say(e, bad)) } finally { setBusy(false) }
  }
  const save = () => { setLast(chapter); void run(() => saveMemo(book, { content: text.trim(), chapter_id: chapter || null }, target?.id), '저장했어요', '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.') }
  const remove = async () => { if (target && (await ask('이 메모를 삭제할까요?', '되돌릴 수 없어요.'))) void run(() => deleteNote(target.id), '삭제했어요', '삭제하지 못했어요. 다시 시도해 주세요.') }
  const close = async () => { if (text.trim() !== (target?.content ?? '') && !(await ask('저장하지 않고 닫을까요?', '적은 메모가 사라져요.', '닫기'))) return; setOpen(false) }
  return (
    <Card>
      <Title action={<Button small onClick={() => show(null)}><Plus className="size-4" aria-hidden />메모 추가</Button>}>메모·밑줄{memos.length > 0 && <span className="ml-1.5 text-xs font-semibold text-dim">{memos.length}개</span>}</Title>
      {memos.length > 0 && <ul className="divide-y">{shown.map((m) => (
        <li key={m.id}><button type="button" onClick={() => show(m)} className="press block w-full py-2.5 text-left">
          {m.chapter_id && <span className="mb-0.5 block truncate text-xs font-semibold text-up">{name.get(m.chapter_id)}</span>}
          <span className="line-clamp-3 text-[13px] leading-5 whitespace-pre-line">{m.content}</span>
        </button></li>))}</ul>}
      {memos.length > 3 && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="h-11 w-full text-[13px] font-semibold text-dim">{all ? '최근 3개만 보기' : `메모 ${memos.length}개 모두 보기`}</button>}
      <p className="mt-1 mb-3 text-[13px] leading-5 text-dim">{memos.length ? '메모와 함께 올린 책 사진만으로 요약을 받아요. 사진 없이 메모만으로도 돼요.' : '책 사진만으로 요약을 받아요. 요청문을 붙여넣을 때 사진을 꼭 함께 올리세요.'}</p>
      <Button className="w-full" onClick={onCopy}><ClipboardCopy className="size-[18px]" aria-hidden />{memos.length ? '메모·사진용' : '사진용'} 요청문 복사</Button>
      <Sheet open={open} onClose={close} locked={busy} title={target ? '메모 수정' : '메모 추가'} footer={<>{target && <Button kind="dangerText" onClick={remove} disabled={busy}>삭제</Button>}<Button onClick={close} disabled={busy}>취소</Button><Button kind="primary" busy={busy} disabled={!text.trim()} onClick={save}>저장</Button></>}>
        <div className="space-y-4">
          <div><Label>장 (선택)</Label><Select name="장" value={chapter} onChange={(e) => setChapter(e.target.value)} className="truncate px-3 text-left"><option value="">장 없이 저장</option>{chapters.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</Select></div>
          <div><Area label="메모나 밑줄 친 문장" rows={8} value={text} onChange={(e) => { setText(e.target.value); setErr('') }} /><ScanHint /></div>
          <Problem>{err}</Problem>
        </div>
      </Sheet>
    </Card>
  )
}
