// 짧은 알림(토스트)과 확인 질문
import { AlertDialog } from 'radix-ui'
import { useEffect } from 'react'
import { create } from 'zustand'
import { Button } from './ui'

const useToast = create<{ msg: string; n: number }>(() => ({ msg: '', n: 0 }))
export const toast = (msg: string) => useToast.setState((s) => ({ msg, n: s.n + 1 }))
interface Ask { q: string; sub: string; ok: string; open: boolean; done: (v: boolean) => void }
const useAsk = create<Ask>(() => ({ q: '', sub: '', ok: '', open: false, done: () => {} }))
/** await ask('삭제할까요?', '설명') → 확인을 누르면 true */
export const ask = (q: string, sub: string, ok = '삭제') => new Promise<boolean>((done) => useAsk.setState({ q, sub, ok, open: true, done }))

export function Feedback() {
  const { msg, n } = useToast(), a = useAsk()
  useEffect(() => { if (!msg) return; const t = setTimeout(() => useToast.setState({ msg: '' }), 2600); return () => clearTimeout(t) }, [msg, n])
  const end = (v: boolean) => { useAsk.setState({ open: false }); a.done(v) }
  return (
    <>
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6rem)] z-[70] flex justify-center px-4 min-[769px]:bottom-8">
        {msg && <div key={n} className="toast rounded-full bg-[#2a3036]/95 px-4 py-2.5 text-[13px] font-semibold shadow-lg ring-1 ring-white/10">{msg}</div>}
      </div>
      <AlertDialog.Root open={a.open} onOpenChange={(o) => { if (!o && a.open) end(false) }}>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="shade fixed inset-0 z-[60] bg-black/50" />
          <AlertDialog.Content className="dialog fixed z-[60] p-5 outline-none">
            <AlertDialog.Title className="text-[17px] font-semibold">{a.q}</AlertDialog.Title>
            <AlertDialog.Description className="mt-1.5 text-[13px] leading-5 text-dim">{a.sub}</AlertDialog.Description>
            <div className="mt-5 flex gap-2 *:flex-1"><Button onClick={() => end(false)}>취소</Button><Button kind={a.ok === '저장' ? 'primary' : 'danger'} onClick={() => end(true)}>{a.ok}</Button></div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </>
  )
}
