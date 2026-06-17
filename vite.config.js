import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import path from 'path'

const callOpenAI = async ({ messages }, env) => {
  const apiKey = env.OPENAI_API_KEY
  if (!apiKey) throw new Error('OPENAI_API_KEY not set')
  const model = env.OPENAI_MODEL || 'gpt-4o'

  const body = {
    model,
    messages,
    temperature: 0.7,
    max_tokens: 2048,
  }

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
  })
  if (!resp.ok) throw new Error(`OpenAI ${resp.status}: ${await resp.text()}`)
  const data = await resp.json()
  return data.choices?.[0]?.message?.content ?? ''
}

const callTogether = async ({ messages }, env) => {
  const apiKey = env.TOGETHER_API_KEY
  if (!apiKey) throw new Error('TOGETHER_API_KEY not set')
  const model = env.TOGETHER_MODEL || 'meta-llama/Llama-3.3-70B-Instruct-Turbo'

  const body = {
    model,
    messages,
    temperature: 0.7,
    max_tokens: 2048,
  }

  const resp = await fetch('https://api.together.xyz/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
  })
  if (!resp.ok) throw new Error(`Together ${resp.status}: ${await resp.text()}`)
  const data = await resp.json()
  return data.choices?.[0]?.message?.content ?? ''
}

const PROVIDERS = { openai: callOpenAI, together: callTogether }

const llmProxy = (env) => ({
  name: 'llm-proxy',
  configureServer(server) {
    const provider = (env.LLM_PROVIDER || 'openai').toLowerCase()
    const call = PROVIDERS[provider] || callOpenAI
    console.log(`[llm-proxy] provider: ${provider}`)

    server.middlewares.use('/api/chat', async (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405
        return res.end('Method Not Allowed')
      }
      try {
        const chunks = []
        for await (const c of req) chunks.push(c)
        const { messages } = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')

        const text = await call({ messages }, env)

        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ text }))
      } catch (err) {
        console.error('[llm-proxy]', err)
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({ error: err.message }))
      }
    })
  },
})

export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), '') }
  return {
    logLevel: 'error',
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    plugins: [
      react(),
      llmProxy(env),
    ],
  }
})
