// 아이폰은 손가락으로 누른 바로 그 순간에 입력칸을 잡아야만 키보드를 연다.
// 새 화면이나 창의 입력칸은 조금 뒤에 생기므로, 보이지 않는 임시 입력칸으로 먼저 열어 두고 넘겨준다.
let stand: HTMLInputElement | null = null, timer = 0
const drop = () => { clearTimeout(timer); stand?.remove(); stand = null }

/** 누른 순간에 부른다. 입력칸이 이미 화면에 있으면 바로 잡는다 */
export function openKeyboard(id: string) {
  drop()
  const el = document.getElementById(id)
  if (el) { el.focus(); return }
  stand = document.createElement('input')
  stand.type = 'search'; stand.tabIndex = -1; stand.setAttribute('aria-hidden', 'true')
  stand.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;pointer-events:none'
  document.body.append(stand)
  stand.focus({ preventScroll: true })
  timer = window.setTimeout(drop, 3000)   // 책을 아직 받는 중이면 입력칸이 늦게 생긴다
}
/** 새로 생긴 입력칸이 부른다. 열어 둔 키보드가 있을 때만 이어받고 true 를 돌려준다 */
export function takeKeyboard(el: HTMLElement | null): boolean {
  if (!stand || !el) return false
  const mine = document.activeElement === stand
  if (mine) el.focus({ preventScroll: true })
  drop()
  return mine
}
