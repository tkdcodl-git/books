import { BookOpen, Star, type LucideIcon } from 'lucide-react'
import { useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { STATUS, type Status } from '@/lib/types'

const KIND = {
  primary: 'bg-up text-bg', secondary: 'bg-white/10 text-fg', danger: 'bg-danger text-white', dangerText: 'bg-white/10 text-down',
}
export function Button({ kind = 'secondary', small, busy, className, children, disabled, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof KIND; small?: boolean; busy?: boolean }) {
  return (
    <button type="button" disabled={disabled || busy} aria-busy={busy} {...rest}
      className={cn('press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap disabled:opacity-40', small ? 'hit h-9 px-4 text-[13px]' : 'h-12 px-5 text-[15px]', KIND[kind], className)}>
      {busy ? <Spinner /> : children}
    </button>
  )
}
export const Spinner = () => <span role="status" aria-label="처리 중" className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent" />

export function IconButton({ icon: Icon, label, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: LucideIcon; label: string }) {
  return <button type="button" aria-label={label} title={label} {...rest} className={cn('press hit grid size-9 shrink-0 place-items-center rounded-full text-dim hover:bg-white/10 hover:text-fg', className)}><Icon className="size-[18px]" aria-hidden /></button>
}

/** 하나를 고르는 칩 줄 */
export function Chips<T extends string>({ label, value, options, onChange, className }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('flex flex-wrap gap-x-1.5 gap-y-3', className)}>
      {options.map(([v, name]) => (
        <button key={v} type="button" role="radio" aria-checked={v === value} onClick={() => onChange(v)}
          className={cn('press hit h-8 rounded-full px-3 text-[13px] font-semibold', v === value ? 'bg-up/20 text-up' : 'bg-white/[.06] text-dim')}>{name}</button>
      ))}
    </div>
  )
}

const field = 'w-full min-w-0 rounded-field bg-white/[.06] px-3.5 text-[16px] text-fg ring-1 ring-white/10 outline-none ring-inset placeholder:text-dim/70 focus:ring-2 focus:ring-up/60 aria-invalid:ring-2 aria-invalid:ring-down'
export const Label = ({ children }: { children: ReactNode }) => <span className="mb-1.5 block text-xs font-semibold text-dim">{children}</span>
export function Input({ label, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label?: string; ref?: Ref<HTMLInputElement> }) {
  const el = <input autoComplete="off" {...rest} className={cn(field, 'h-11', !label && className)} />
  return label ? <label className={cn('block min-w-0', className)}><Label>{label}</Label>{el}</label> : el
}
export function Area({ label, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return <label className="block min-w-0"><Label>{label}</Label><textarea rows={4} {...rest} className={cn(field, 'block resize-y py-2.5 leading-6', className)} /></label>
}
export function Select({ name, className, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { name: string }) {
  return <select aria-label={name} {...rest} className={cn(field, 'h-11 appearance-none px-2 text-center disabled:opacity-40', className)} />
}
/** 아이폰 기본 기능으로 책의 글자를 읽는 방법 */
export const ScanHint = () => <p className="mt-1.5 text-xs leading-[18px] text-dim">아이폰은 빈칸을 길게 누르고 ‘텍스트 스캔’을 고르면 책을 비춰 글자를 넣을 수 있어요. ‘자동 완성’ 안에 있기도 해요.</p>
export const Problem = ({ children }: { children: ReactNode }) => (children ? <p role="alert" className="text-[13px] leading-5 text-down">{children}</p> : null)

export const Card = ({ className, children }: { className?: string; children: ReactNode }) => <section className={cn('rounded-card border border-white/[.07] bg-[#282828]/60 p-4', className)}>{children}</section>
export const Title = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="mb-3 flex min-h-9 items-center gap-2"><i aria-hidden className="size-1.5 rounded-full bg-up" /><h2 className="flex-1 text-[15px] font-bold">{children}</h2>{action}</div>
)

export function Empty({ icon: Icon = BookOpen, title, children, action }: { icon?: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-1.5 px-6 py-12 text-center">
      <Icon className="mb-1 size-6 text-dim" aria-hidden /><p className="text-[15px] font-semibold">{title}</p>
      {children && <p className="text-[13px] leading-5 text-dim">{children}</p>}{action && <div className="mt-3">{action}</div>}
    </div>
  )
}
export const Bone = ({ className }: { className?: string }) => <div aria-hidden className={cn('animate-pulse rounded-lg bg-white/[.07]', className)} />

const TONE: Record<Status, string> = { done: 'bg-up/15 text-up', reading: 'bg-blue/20 text-[#a5b9d8]', want: 'bg-white/10 text-dim', stopped: 'bg-white/10 text-dim' }
export const Badge = ({ status }: { status: Status }) => <span className={cn('inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[11px] font-semibold', TONE[status])}>{STATUS[status]}</span>

/** 표지. 주소가 없거나 깨지면 제목을 적은 판을 보인다 */
export function Cover({ src, title, className }: { src: string | null; title: string; className?: string }) {
  const [bad, setBad] = useState<string | null>(null)
  const box = cn('aspect-[2/3] w-full shrink-0 overflow-hidden rounded-lg bg-pop ring-1 ring-white/10', className)
  if (!src || !/^https:\/\//.test(src) || bad === src) return <div className={cn(box, 'flex items-center justify-center p-1.5 text-center text-[11px] leading-4 font-semibold text-dim')}><span className="line-clamp-4">{title}</span></div>
  return <img src={src} alt="" loading="lazy" decoding="async" onError={() => setBad(src)} className={cn(box, 'object-cover')} />
}

export const Stars = ({ n }: { n: number | null }) => (n ? <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-gold" aria-label={`별점 ${n}점`}><Star className="size-3 fill-current" aria-hidden />{n}</span> : null)
export function StarInput({ value, onChange }: { value: number | null; onChange: (n: number | null) => void }) {
  return (
    <div role="group" aria-label="별점" className="-ml-2 flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n}점`} aria-pressed={value === n} onClick={() => onChange(value === n ? null : n)} className="press grid size-11 place-items-center">
          <Star className={cn('size-6', value && n <= value ? 'fill-gold text-gold' : 'text-white/25')} aria-hidden />
        </button>
      ))}
    </div>
  )
}
/** 도서 정보가 보이는 화면의 출처 표기(YES24 Open API 이용 조건) */
export const Source = ({ href }: { href?: string | null }) => (
  <p className="text-center text-xs text-dim">도서 정보 제공: <a href={href && /^https:\/\/www\.yes24\.com\//.test(href) ? href : 'https://www.yes24.com'} target="_blank" rel="noopener noreferrer" className="hit inline-block font-semibold underline underline-offset-2">예스24{href ? '에서 보기' : ''}</a></p>
)
