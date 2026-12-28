// /api 함수 공통: 응답, 오류, 기기 열쇠 확인
export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message) }
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })

/** 비밀번호로 연 기기인지 DB 에 물어본다. 아니면 남이 API 한도를 쓰지 못하게 거절한다 */
async function requireDevice(req: Request) {
  const key = req.headers.get('x-books-key') ?? ''
  const url = process.env.SUPABASE_URL, pub = process.env.SUPABASE_PUBLISHABLE_KEY
  if (!url || !pub) throw new ApiError(500, '서버에 Supabase 설정이 없어요. Vercel 환경변수를 확인해 주세요.')
  if (!/^[0-9a-f]{64}$/.test(key)) throw new ApiError(401, '이 기기는 잠겨 있어요. 비밀번호를 다시 입력해 주세요.')
  const res = await fetch(`${url}/rest/v1/rpc/books_status`, {
    method: 'POST', headers: { apikey: pub, 'x-books-key': key, 'content-type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(8000),
  })
  if (!res.ok) throw new ApiError(502, '기기를 확인하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
  if ((await res.json()) !== 'open') throw new ApiError(401, '이 기기는 잠겨 있어요. 비밀번호를 다시 입력해 주세요.')
}

export const handler = (run: (req: Request) => Promise<unknown>) => async (req: Request) => {
  try {
    await requireDevice(req)
    return json(await run(req))
  } catch (e) {
    if (e instanceof ApiError) return json({ error: e.message }, e.status)
    const slow = e instanceof Error && e.name === 'TimeoutError'
    console.error('api', e instanceof Error ? `${e.name}: ${e.message}` : 'unknown')
    return json({ error: slow ? '응답이 너무 늦어요. 잠시 뒤 다시 시도해 주세요.' : '요청을 처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.' }, slow ? 504 : 500)
  }
}
