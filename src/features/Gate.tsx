// 로그인 대신: 기기마다 처음 한 번 비밀번호
import { TriangleAlert } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { BookArt } from '@/components/BookArt'
import { Button, Empty, Input, Problem } from '@/components/ui'
import { configured, db, say, setKey } from '@/data/client'

const WHY: Record<string, string> = {
  wrong: '비밀번호가 맞지 않아요.', wait: '여러 번 틀려서 잠시 막았어요. 15분 뒤 다시 시도해 주세요.', length: '비밀번호는 8자 이상으로 정해 주세요. (한글은 24자까지)', exists: '이미 비밀번호가 있어요. 새로고침하고 입력해 주세요.',
}
export function Gate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<'wait' | 'new' | 'locked' | 'open' | 'error'>('wait')
  const check = useCallback(async () => {
    setState('wait')
    const { data, error } = await db().rpc('books_status')
    if (error) console.error(error)
    setState(error ? 'error' : data)
  }, [])
  useEffect(() => { if (configured) void check() }, [check])
  if (!configured) return <Middle><Empty icon={TriangleAlert} title="Supabase 설정이 없어요">SUPABASE_URL과 SUPABASE_PUBLISHABLE_KEY를 등록하고 다시 배포해 주세요.</Empty></Middle>
  if (state === 'open') return children
  if (state === 'wait') return <Middle><div role="status" aria-label="여는 중"><BookArt className="mx-auto w-40" /></div></Middle>
  if (state === 'error') return <Middle><Empty icon={TriangleAlert} title="연결하지 못했어요" action={<Button small onClick={check}>다시 시도</Button>}>인터넷 연결을 확인하고 다시 시도해 주세요.</Empty></Middle>
  return <Middle><Password fresh={state === 'new'} onOpen={check} /></Middle>
}
const Middle = ({ children }: { children: ReactNode }) => <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">{children}</main>

function Password({ fresh, onOpen }: { fresh: boolean; onOpen: () => void }) {
  const [pass, setPass] = useState(''), [again, setAgain] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (fresh && pass.length < 8) { setErr(WHY.length); return }
    if (fresh && pass !== again) { setErr('두 비밀번호가 달라요.'); return }
    setBusy(true); setErr('')
    try {
      const { data, error } = await db().rpc(fresh ? 'books_setup' : 'books_unlock', { pass })
      if (error) throw error
      if (!data.key) { setErr(WHY[data.error] ?? '다시 시도해 주세요.'); return }
      setKey(data.key); onOpen()
    } catch (x) { console.error(x); setErr(say(x, '확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.')) } finally { setBusy(false) }
  }
  return (
    <form onSubmit={submit} className="space-y-4">
      <BookArt className="-ml-3 w-44" />
      <div><h1 className="text-[22px] font-bold">{fresh ? '비밀번호를 정해 주세요' : '비밀번호를 입력해 주세요'}</h1>
        <p className="mt-1.5 text-[13px] leading-5 text-dim">{fresh ? '다른 기기에서 처음 열 때 쓰는 비밀번호예요. 이 기기에서는 다시 묻지 않아요.' : '이 기기에서는 처음 한 번만 입력하면 돼요.'}</p></div>
      <input type="text" name="username" autoComplete="username" value="독서관리" readOnly hidden />
      <Input type="password" label="비밀번호" autoComplete={fresh ? 'new-password' : 'current-password'} value={pass} onChange={(e) => setPass(e.target.value)} aria-invalid={!!err} />
      {fresh && <Input type="password" label="한 번 더 입력" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />}
      <Problem>{err}</Problem>
      <Button type="submit" kind="primary" busy={busy} disabled={!pass} className="w-full">{fresh ? '시작하기' : '열기'}</Button>
    </form>
  )
}
