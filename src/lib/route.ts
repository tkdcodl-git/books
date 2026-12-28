import { useSyncExternalStore } from 'react'

export type Route = { page: 'home' | 'library' | 'search' | 'history' | 'settings' } | { page: 'book'; id: string; /** 'log' · 'toc' · 장 id */ at?: string }
export function parse(hash: string): Route {
  const [page, id, at] = hash.replace(/^#\/?/, '').split('/')
  if (page === 'book' && id) return { page, id, at }
  return page === 'library' || page === 'search' || page === 'history' || page === 'settings' ? { page } : { page: 'home' }
}
const seen = new Set<() => void>()
const on = (cb: () => void) => { seen.add(cb); addEventListener('hashchange', cb); return () => { seen.delete(cb); removeEventListener('hashchange', cb) } }
export const useHash = () => useSyncExternalStore(on, () => location.hash)

let inside = 0   // 앱 안에서 넘어온 횟수 — 뒤로 가기가 앱 밖으로 나가지 않게
export const go = (to: string) => { if (location.hash === to) scrollTo(0, 0); else { inside++; location.hash = to } }
/** hashchange 를 기다리지 않고 화면을 곧바로 바꾼다 */
export const goNow = (to: string) => { go(to); seen.forEach((cb) => cb()) }
export const back = () => { if (inside > 0) { inside--; history.back() } else location.replace('#/library') }
