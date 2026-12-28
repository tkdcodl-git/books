import { useSyncExternalStore } from 'react'

export type Route = { page: 'library' } | { page: 'settings' } | { page: 'book'; id: string }
export function parse(hash: string): Route {
  const [page, id] = hash.replace(/^#\/?/, '').split('/')
  if (page === 'book' && id) return { page, id }
  return page === 'settings' ? { page } : { page: 'library' }
}
const on = (cb: () => void) => { addEventListener('hashchange', cb); return () => removeEventListener('hashchange', cb) }
export const useHash = () => useSyncExternalStore(on, () => location.hash)

let inside = 0   // 앱 안에서 넘어온 횟수 — 뒤로 가기가 앱 밖으로 나가지 않게
export const go = (to: string) => { if (location.hash === to) scrollTo(0, 0); else { inside++; location.hash = to } }
export const back = () => { if (inside > 0) { inside--; history.back() } else location.replace('#/library') }
