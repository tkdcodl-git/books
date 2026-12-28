import { useState } from 'react'
import { ask, toast } from '@/components/feedback'
import { Button, Card, Source, Title } from '@/components/ui'
import { db, setKey } from '@/data/client'

export function Settings() {
  const [busy, setBusy] = useState(false)
  const lock = async () => {
    if (!(await ask('이 기기를 잠글까요?', '저장한 책은 그대로 있어요. 다시 열 때 비밀번호가 필요해요.', '잠그기'))) return
    setBusy(true)
    const { error } = await db().rpc('books_lock')
    if (error) { console.error(error); setBusy(false); toast('잠그지 못했어요. 다시 시도해 주세요.'); return }
    setKey(null); location.hash = ''; location.reload()
  }
  return (
    <div className="space-y-4">
      <Card><Title>이 기기</Title><p className="mb-4 text-[13px] leading-5 text-dim">이 기기는 비밀번호 없이 열려 있어요. 기기를 넘기거나 함께 쓰는 기기라면 잠가 두세요.</p><Button small busy={busy} onClick={lock}>이 기기 잠그기</Button></Card>
      <Source /><p className="text-center text-xs text-dim">독서관리 {__APP_VERSION__}</p>
    </div>
  )
}
