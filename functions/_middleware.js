// functions/_middleware.js - THE AIs THAT READ THIS WEBSITE, seen where its pages are served (a Cloudflare Pages Function).
// Most AI crawlers and assistants (ChatGPT's, Claude's, Perplexity's, Meta's) fetch a page without running its scripts, so
// the visit counting in our pages never sees them. For each request that looks like an AI's, this tells our app
// (POST https://demo.tradescaleplus.com/api/ai-visit), which names the caller from its one crawler list and counts it
// (lib/ai-visits.js in the app's repo); the app decides, this only casts a wide net.
// The page is served exactly as before: it is fetched first, the report goes after the answer (waitUntil), and anything that
// goes wrong in here leaves the page untouched. _routes.json keeps this off images, films, styles and scripts.
// Sent: the host, the path without its query, the user agent, and whether the request carried an AI agent's own signals (a
// Web Bot Auth Signature-Agent, a Poppy session). Never the visitor's address, cookies or anything they typed.

const APP = 'https://demo.tradescaleplus.com/api/ai-visit'
// A wide net, not the list: anything that calls itself a bot, crawler or spider, or an AI company's fetcher.
const MAYBE_AI = /bot|crawl|spider|GPT|OpenAI|Claude|Anthropic|Perplexity|meta-external|Bytespider|cohere|MistralAI|Google-|GoogleOther|Gemini|Applebot|Amazonbot|DuckAssist|agent/i
// The files only agents ask for: a fetch of one is reported whoever asks.
const AGENT_FILES = new Set(['/.well-known/poppy.json', '/llms.txt', '/llms-full.txt'])

export async function onRequest (context) {
  const response = await context.next()
  try {
    const req = context.request
    if (req.method !== 'GET' && req.method !== 'HEAD') return response
    const url = new URL(req.url)
    const ua = req.headers.get('user-agent') || ''
    const sigAgent = req.headers.get('signature-agent') || ''
    const signed = !!(sigAgent || req.headers.get('signature-input'))
    const poppy = !!(req.headers.get('poppy-session') || req.headers.get('poppy-version'))
    const agentFile = AGENT_FILES.has(url.pathname)
    if (response.status >= 400 && !agentFile) return response
    if (!(signed || poppy || agentFile || MAYBE_AI.test(ua))) return response
    const body = JSON.stringify({ host: url.hostname, path: url.pathname, ua: ua.slice(0, 400), signed, sigAgent: sigAgent.slice(0, 200), poppy })
    context.waitUntil(fetch(APP, { method: 'POST', headers: { 'content-type': 'application/json' }, body }).catch(() => {}))
  } catch (e) { /* the page is served whatever happens in here */ }
  return response
}
