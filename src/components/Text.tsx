// 요약 글 보기 — 제목·글머리표·굵게만 꾸미고 나머지는 글자 그대로. HTML 로 해석하지 않는다
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

const bold = (s: string): ReactNode => s.split(/\*\*(.+?)\*\*/g).map((x, i) => (i % 2 ? <b key={i} className="font-semibold">{x}</b> : x))
export function Text({ children }: { children: string }) {
  return (
    <div className="space-y-1.5 text-[15px] leading-7 break-words">
      {children.split('\n').map((line, i) => {
        const head = /^\s*(?:#{1,6}\s+|[■▸]\s*)(.+)$/.exec(line), item = /^(\s*)(?:[-*•]|(\d+[.)]))\s+(.+)$/.exec(line)
        if (!line.trim()) return null
        if (head) return <p key={i} className="pt-3 text-[13px] leading-5 font-bold text-up first:pt-0">{bold(head[1])}</p>
        if (item) return <p key={i} className={cn('flex gap-2', item[1].length > 1 && 'pl-4')}><span className="shrink-0 text-dim">{item[2] ?? '•'}</span><span className="min-w-0">{bold(item[3])}</span></p>
        return <p key={i}>{bold(line)}</p>
      })}
    </div>
  )
}
