const callOpenAI = async ({ messages }, env) => {
  const apiKey = env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY not set');
  const model = env.OPENAI_MODEL || 'gpt-4o';

  const body = {
    model,
    messages,
    temperature: 0.7,
    max_tokens: 2048,
  };

  const resp = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error(`OpenAI ${resp.status}: ${await resp.text()}`);
  const data = await resp.json();
  return data.choices?.[0]?.message?.content ?? '';
};

const callTogether = async ({ messages }, env) => {
  const apiKey = env.TOGETHER_API_KEY;
  if (!apiKey) throw new Error('TOGETHER_API_KEY not set');
  const model = env.TOGETHER_MODEL || 'meta-llama/Llama-3.3-70B-Instruct-Turbo';

  const body = {
    model,
    messages,
    temperature: 0.7,
    max_tokens: 2048,
  };

  const resp = await fetch('https://api.together.xyz/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify(body),
  });
  if (!resp.ok) throw new Error(`Together ${resp.status}: ${await resp.text()}`);
  const data = await resp.json();
  return data.choices?.[0]?.message?.content ?? '';
};

const PROVIDERS = { openai: callOpenAI, together: callTogether };

export const onRequestPost = async ({ request, env }) => {
  try {
    const { messages } = await request.json();
    const provider = (env.LLM_PROVIDER || 'openai').toLowerCase();
    const call = PROVIDERS[provider] || callOpenAI;
    const text = await call({ messages }, env);
    return Response.json({ text });
  } catch (err) {
    console.error('[chat]', err);
    return Response.json({ error: err.message }, { status: 500 });
  }
};

export const onRequest = () => new Response('Method Not Allowed', { status: 405 });
