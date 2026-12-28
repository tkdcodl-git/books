import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

/** 개발 서버에서도 Vercel 처럼 /api 함수를 실행한다 */
const localApi = (): Plugin => ({
  name: 'local-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const url = new URL(req.url ?? '/', 'http://localhost')
      const file = fileURLToPath(new URL(`.${url.pathname}.ts`, import.meta.url))
      if (!/^\/api\/[a-z]+\/[a-z]+$/.test(url.pathname) || !existsSync(file)) return next()
      const run = (await server.ssrLoadModule(file))[req.method ?? 'GET']
      if (!run) { res.statusCode = 405; return res.end() }
      const chunks: Buffer[] = []
      for await (const c of req) chunks.push(c as Buffer)
      const out: Response = await run(new Request(url, { method: req.method, headers: req.headers as Record<string, string>, body: chunks.length ? Buffer.concat(chunks) : undefined }))
      res.writeHead(out.status, Object.fromEntries(out.headers))
      res.end(Buffer.from(await out.arrayBuffer()))
    })
  },
})

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env }
  if (mode === 'development') Object.assign(process.env, env)
  return {
    plugins: [react(), tailwindcss(), localApi()],
    // 브라우저에 넣는 값은 이 셋뿐이다. 다른 환경변수는 절대 넣지 않는다
    define: {
      __APP_VERSION__: JSON.stringify('v' + pkg.version),
      __SUPABASE_URL__: JSON.stringify(env.SUPABASE_URL ?? ''),
      __SUPABASE_KEY__: JSON.stringify(env.SUPABASE_PUBLISHABLE_KEY ?? ''),
    },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  }
})
