// 창 — 폰은 아래에서 올라오는 서랍(손잡이를 끌어내리면 닫힘), PC 는 가운데 카드
import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useEffect, useRef, type PointerEvent, type ReactNode } from 'react'
import { takeKeyboard } from '@/lib/keyboard'
import { IconButton } from './ui'

/** 아이폰은 키보드가 화면을 줄이지 않고 덮는다 → 덮은 높이를 --kb 로 알려 창이 그 위로 올라가게 한다 */
function useKeyboard(on: boolean) {
  useEffect(() => {
    const v = window.visualViewport
    if (!on || !v) return
    const root = document.documentElement
    const fit = () => { const h = innerHeight - v.height - v.offsetTop; root.style.setProperty('--kb', h > 80 && v.scale === 1 ? `${Math.round(h)}px` : '0px') }
    fit(); v.addEventListener('resize', fit); v.addEventListener('scroll', fit)
    return () => { v.removeEventListener('resize', fit); v.removeEventListener('scroll', fit); root.style.removeProperty('--kb') }
  }, [on])
}

export function Sheet({ open, onClose, title, focus, children, footer, locked }: { open: boolean; onClose: () => void; title: string; /** 열리자마자 잡을 입력칸의 id. 키보드는 openKeyboard 로 연 때만 함께 열린다 */ focus?: string; children: ReactNode; footer?: ReactNode; /** 저장하는 동안 닫지 않는다 */ locked?: boolean }) {
  useKeyboard(open)
  const box = useRef<HTMLDivElement>(null), from = useRef<number | null>(null)
  const close = () => { if (!locked) onClose() }
  const move = (e: PointerEvent) => { if (from.current !== null && box.current) box.current.style.transform = `translateY(${Math.max(0, e.clientY - from.current)}px)` }
  const drop = (e: PointerEvent) => {
    if (from.current === null) return
    const far = e.type === 'pointerup' && e.clientY - from.current > 90
    from.current = null
    if (box.current) box.current.style.transform = ''
    if (far) close()
  }
  return (
    <Dialog.Root open={open} onOpenChange={(o) => { if (!o) close() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="shade fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content ref={box} aria-describedby={undefined} className="sheet fixed z-50 flex flex-col outline-none" onOpenAutoFocus={(e) => { e.preventDefault(); if (!focus || !takeKeyboard(document.getElementById(focus))) box.current?.focus({ preventScroll: true }) }}>
          <div className="shrink-0 touch-none pt-2 md:touch-auto" onPointerDown={(e) => { if (innerWidth <= 768 && !(e.target as Element).closest('button')) { from.current = e.clientY; e.currentTarget.setPointerCapture(e.pointerId) } }} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop}>
            <i aria-hidden className="mx-auto block h-1 w-8 rounded-full bg-white/30 min-[769px]:hidden" />
            <div className="flex h-12 items-center pr-3 pl-5"><Dialog.Title className="flex-1 text-[17px] font-semibold">{title}</Dialog.Title><IconButton icon={X} label="닫기" onClick={close} disabled={locked} /></div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pt-1 pb-5">{children}</div>
          {footer && <div className="flex shrink-0 gap-2 border-t px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] *:flex-1">{footer}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
