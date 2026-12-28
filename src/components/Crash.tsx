import { Component, type ReactNode } from 'react'

/** 예상 못 한 오류에도 빈 화면 대신 다시 여는 버튼을 보인다 */
export class Crash extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: unknown) { console.error(e) }
  render() {
    if (!this.state.bad) return this.props.children
    return <div role="alert" className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center"><p className="text-[15px] font-semibold">화면을 보여 주지 못했어요</p><p className="text-[13px] text-dim">저장한 책은 그대로 있어요.</p><button type="button" onClick={() => { location.hash = ''; location.reload() }} className="press h-12 rounded-full bg-point px-5 text-[15px] font-semibold text-on">다시 열기</button></div>
  }
}
