// 독서 이력 추가·수정 창. book 이 없으면 창 안에서 책을 고른다
import { useEffect, useState } from 'react'
import { ask, toast } from '@/components/feedback'
import { Sheet } from '@/components/Sheet'
import { Button, Label, Problem, Select } from '@/components/ui'
import { say } from '@/data/client'
import { useBooks } from '@/data/store'
import type { Reading } from '@/lib/types'
import { editReading, newReading, ReadingFields, readingOf, type ReadingForm } from './ReadingFields'

export function ReadingSheet({ open, book, target, onClose }: { open: boolean; book?: string; target: Reading | null; onClose: () => void }) {
  const { books, saveReading, deleteReading } = useBooks()
  const [id, setId] = useState(''), [form, setForm] = useState<ReadingForm>(newReading), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  useEffect(() => { if (open) { setId(book ?? ''); setForm(target ? editReading(target) : newReading()); setErr('') } }, [open]) // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    const r = readingOf(form)
    if (!id) { setErr('책을 골라 주세요.'); return }
    if (typeof r === 'string') { setErr(r); return }
    setBusy(true); setErr('')
    try { await saveReading(id, r, target?.id); onClose(); toast('저장했어요') }
    catch (e) { setErr(say(e, '저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.')) } finally { setBusy(false) }
  }
  const remove = async () => {
    if (!target || !(await ask('이 이력을 삭제할까요?', '별점과 감상도 함께 지워지고 되돌릴 수 없어요. 책은 남아요.'))) return
    setBusy(true)
    try { await deleteReading(target); onClose(); toast('삭제했어요') } catch (e) { setErr(say(e, '삭제하지 못했어요. 다시 시도해 주세요.')) } finally { setBusy(false) }
  }
  return (
    <Sheet open={open} onClose={onClose} locked={busy} title={target ? '이력 수정' : '이력 추가'}
      footer={<>{target && <Button kind="dangerText" onClick={remove} disabled={busy}>삭제</Button>}<Button onClick={onClose} disabled={busy}>취소</Button><Button kind="primary" busy={busy} onClick={save}>저장</Button></>}>
      <div className="space-y-4">
        {!book && <div><Label>책</Label><Select name="책" value={id} onChange={(e) => { setId(e.target.value); setErr('') }} className="truncate px-3 text-left"><option value="">책 고르기</option>{[...books].sort((a, b) => a.title.localeCompare(b.title, 'ko')).map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}</Select></div>}
        <ReadingFields form={form} onChange={(f) => { setForm(f); setErr('') }} /><Problem>{err}</Problem>
      </div>
    </Sheet>
  )
}
