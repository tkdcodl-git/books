/** 글을 파일로 내려받는다 */
export function saveFile(name: string, text: string, type: string) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }))
  a.href = url; a.download = name.replace(/[\\/:*?"<>|]/g, ' ').trim(); a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000)
}
