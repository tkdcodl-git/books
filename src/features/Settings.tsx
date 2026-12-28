import { Download, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { BookArt } from '@/components/BookArt'
import { ask, toast } from '@/components/feedback'
import { Sheet } from '@/components/Sheet'
import { Button, Card, Chips, Problem, Source, Title } from '@/components/ui'
import { makeBackup, readBackup, restore, type Backup } from '@/data/backup'
import { db, say, setKey } from '@/data/client'
import { useBooks } from '@/data/store'
import { look, LOOKS, wear } from '@/lib/look'
import { saveFile } from '@/lib/save'

const LAST = 'books.backupAt'
const day = (iso: string | Date) => { const d = new Date(iso); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}` }

export function Settings() {
  const [busy, setBusy] = useState(false), [skin, setSkin] = useState(look)
  const lock = async () => {
    if (!(await ask('이 기기를 잠글까요?', '저장한 책은 그대로 있어요. 다시 열 때 비밀번호가 필요해요.', '잠그기'))) return
    setBusy(true)
    const { error } = await db().rpc('books_lock')
    if (error) { console.error(error); setBusy(false); toast('잠그지 못했어요. 다시 시도해 주세요.'); return }
    setKey(null); location.hash = ''; location.reload()
  }
  return (
    <div className="space-y-4">
      <Card><Title>화면 색</Title><div role="radiogroup" aria-label="화면 색" className="grid grid-cols-4 gap-2 min-[769px]:grid-cols-7">{LOOKS.map(([id, name]) => (
        <button key={id} type="button" role="radio" aria-checked={skin === id} onClick={() => { wear(id); setSkin(id) }} className="press flex flex-col items-center gap-1.5 rounded-field py-2 text-[13px] font-semibold text-dim aria-checked:bg-white/[.06] aria-checked:text-fg">
          <i data-look={id} aria-hidden className="flex size-11 items-center justify-center gap-[3px] rounded-full border border-line bg-bg"><i className="h-5 w-2 rounded-[2px] bg-up" /><i className="h-4 w-1.5 rounded-[2px] bg-blue" /><i className="h-[18px] w-1.5 rounded-[2px] bg-gold" /></i>{name}
        </button>))}</div></Card>
      <BackupCard />
      <Card><Title>이 기기</Title><p className="mb-4 text-[13px] leading-5 text-dim">이 기기는 비밀번호 없이 열려 있어요. 기기를 넘기거나 함께 쓰는 기기라면 잠가 두세요.</p><Button small busy={busy} onClick={lock}>이 기기 잠그기</Button></Card>
      <BookArt className="mx-auto w-52" /><Source /><p className="text-center text-xs text-dim">독서관리 {__APP_VERSION__}</p>
    </div>
  )
}

function BackupCard() {
  const { books, load } = useBooks(), file = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState<'save' | 'load' | null>(null), [err, setErr] = useState(''), [data, setData] = useState<Backup | null>(null), [open, setOpen] = useState(false), [mode, setMode] = useState<'add' | 'wipe'>('add'), [last, setLast] = useState(() => localStorage.getItem(LAST))
  const save = async () => {
    setBusy('save'); setErr('')
    try {
      const b = await makeBackup()
      saveFile(`독서관리 백업 ${day(b.saved_at).replaceAll('.', '-')}.json`, JSON.stringify(b, null, 1), 'application/json')
      localStorage.setItem(LAST, b.saved_at); setLast(b.saved_at); toast(`책 ${b.books.length}권을 백업했어요`)
    } catch (e) { setErr(say(e, '백업하지 못했어요. 다시 시도해 주세요.')) } finally { setBusy(null) }
  }
  const choose = async (f?: File) => { if (!f) return; setErr(''); try { setData(readBackup(await f.text())); setMode('add'); setOpen(true) } catch (e) { setErr(say(e, '파일을 읽지 못했어요.')) } }
  const run = async () => {
    if (mode === 'wipe' && books.length && !(await ask(`지금 책 ${books.length}권을 모두 지울까요?`, '요약과 이력까지 지우고 백업 파일의 내용으로 바꿔요. 되돌릴 수 없어요.', '지우고 복원'))) return
    setBusy('load'); setErr('')
    try { const n = await restore(data!, mode === 'wipe'); await load(); setOpen(false); toast(n ? `책 ${n}권을 복원했어요` : '더할 책이 없어요. 모두 서재에 있어요') }
    catch (e) { setErr(say(e, '복원하지 못했어요. 지금 책은 그대로 있어요.')) } finally { setBusy(null) }
  }
  return (
    <Card>
      <Title>백업</Title>
      <p className="mb-4 text-[13px] leading-5 text-dim">책, 목차, 요약, 독서 이력을 파일 하나로 내려받아요.{last && ` 이 기기의 마지막 백업은 ${day(last)}이에요.`}</p>
      <div className="flex flex-wrap gap-2"><Button small busy={busy === 'save'} disabled={!books.length} onClick={save}><Download className="size-4" aria-hidden />내려받기</Button><Button small disabled={busy !== null} onClick={() => file.current?.click()}><Upload className="size-4" aria-hidden />복원</Button></div>
      <input ref={file} type="file" accept=".json,application/json" aria-label="백업 파일" hidden onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = '' }} />
      {!open && err && <div className="mt-3"><Problem>{err}</Problem></div>}
      <Sheet open={open} onClose={() => setOpen(false)} locked={busy === 'load'} title="백업 복원" footer={<><Button onClick={() => setOpen(false)} disabled={busy !== null}>취소</Button><Button kind="primary" busy={busy === 'load'} onClick={run}>복원</Button></>}>
        {data && <div className="space-y-4">
          <p className="text-[15px] leading-6"><b className="font-semibold">{day(data.saved_at)}</b> 백업 · 책 {data.books.length}권, 이력 {data.readings.length}건</p>
          <Chips label="복원 방법" value={mode} options={[['add', '없는 책만 더하기'], ['wipe', '모두 바꾸기']] as const} onChange={setMode} />
          <p className="text-[13px] leading-5 text-dim">{mode === 'add' ? '서재에 이미 있는 책은 건드리지 않아요.' : '지금 책을 모두 지우고 백업할 때 상태로 되돌려요.'}</p>
          <Problem>{err}</Problem>
        </div>}
      </Sheet>
    </Card>
  )
}
