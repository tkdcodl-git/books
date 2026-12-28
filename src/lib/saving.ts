import { useState } from 'react'
import { wait } from './motion'

/** 저장 버튼의 세 모습: 쉬는 중 → 저장 중 → 저장했어요. 다 보인 뒤에 after 를 부른다 */
export function useSaving() {
  const [busy, setBusy] = useState<boolean | 'done'>(false)
  const save = async <T,>(work: () => Promise<T>, after: (v: T) => void, bad: (e: unknown) => void) => {
    setBusy(true)
    let v: T
    try { v = await work() } catch (e) { bad(e); setBusy(false); return }
    setBusy('done'); await wait(750); after(v)
    setTimeout(() => setBusy(false), 250)   // 창이 닫히는 동안 글자가 되돌아가 보이지 않게
  }
  return { busy, setBusy, save }
}
