import { flushSync } from 'react-dom'

/** 아이폰은 손짓을 처리하는 동안(click·touchend 안)에 진짜 입력칸을 잡아야만 키보드를 연다.
 *  그래서 show 로 화면을 그 자리에서 바로 그린 다음 입력칸을 잡는다. 타이머나 effect 로 미루면 열리지 않는다 */
export function withKeyboard(id: string, show: () => void) {
  flushSync(show)
  document.getElementById(id)?.focus({ preventScroll: true })
}
