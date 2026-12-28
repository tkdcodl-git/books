// 월별 막대. 막대를 누르면 그달을 고른다
import { cn } from '@/lib/cn'

/** 눈금은 0과 딱 떨어지는 위쪽 두 개 */
export function ticks(max: number): number[] {
  for (let p = 1; ; p *= 10) for (const s of [1, 2, 5]) if (s * p * 2 >= max) return [0, s * p, s * p * 2]
}
export function Columns({ label, values, value, onPick }: { label: string; values: number[]; value: number | null; onPick: (i: number | null) => void }) {
  const marks = ticks(Math.max(...values)), top = marks[2]
  return (
    <div role="group" aria-label={label} className="relative pl-6">
      {marks.map((t) => <div key={t} aria-hidden className="absolute right-0 left-0 flex items-center" style={{ bottom: `${24 + (t / top) * 132}px`, height: 0 }}><span className="w-6 text-[11px] text-dim">{t}</span><i className="h-px flex-1 bg-white/[.08]" /></div>)}
      <div className="relative flex">
        {values.map((n, i) => (
          <button key={i} type="button" aria-pressed={value === i} aria-label={`${i + 1}월 ${n}권`} title={`${i + 1}월 ${n}권`} onClick={() => onPick(value === i ? null : i)} className="group flex h-[174px] min-w-0 flex-1 flex-col items-center justify-end">
            <span className={cn('mb-1 text-[11px] font-semibold', !n && 'invisible')}>{n}</span>
            <i aria-hidden className={cn('w-3/5 max-w-6 rounded-t-[4px] bg-up transition-opacity group-hover:opacity-100', value !== null && value !== i && 'opacity-40')} style={{ height: `${(n / top) * 132}px` }} />
            <span className={cn('flex h-6 items-end text-[11px]', value === i ? 'font-bold text-fg' : 'text-dim')}>{i + 1}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
