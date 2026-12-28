// 색 묶음. 값은 styles.css 의 [data-look]
export const LOOKS = [['ink', '먹'], ['blue', '잉크'], ['lilac', '라일락'], ['sea', '바다'], ['lamp', '등불'], ['paper', '종이'], ['coral', '다홍']] as const
export type Look = (typeof LOOKS)[number][0]
const KEY = 'books.color'
export const look = (): Look => { const v = localStorage.getItem(KEY); return LOOKS.find(([id]) => id === v)?.[0] ?? 'ink' }
export function wear(id: Look, keep = true) {
  if (keep) try { localStorage.setItem(KEY, id) } catch { /* 이번에만 바뀐다 */ }
  document.documentElement.dataset.look = id
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--color-bg').trim())
}
