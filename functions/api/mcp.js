// خادم MCP عبر الإنترنت (Streamable HTTP، بدون جلسات): قراءة فقط لمكتبة سِياق. لا يُخزَّن أي شيء.
const TOOLS = [
  { name: 'search_suyaq', description: 'ابحث في مكتبة سِياق عن برومبتات عربية أو أكواد لمعالجة العربية. يعيد معرّفات تُستخدم مع get_suyaq_item.',
    inputSchema: { type: 'object', properties: { query: { type: 'string' }, type: { type: 'string', enum: ['prompt', 'code'] }, limit: { type: 'number' } }, required: ['query'] } },
  { name: 'get_suyaq_item', description: 'اجلب نص برومبت أو كود بمعرّفه، مع متغيراته وملاحظاته.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
];

const norm = (s) => String(s || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type, accept, mcp-protocol-version, mcp-session-id' };
const send = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: HEAD });

async function asset(env, url, path) {
  const r = await env.ASSETS.fetch(new URL(path, url));
  return r.ok ? r.json() : null;
}

async function call(env, url, name, input) {
  const args = input && typeof input === 'object' ? input : {};
  if (name === 'search_suyaq') {
    const terms = norm(args.query).split(/\s+/).filter(Boolean).slice(0, 10);
    const all = await asset(env, url, '/api/v1/search.json');
    return all.filter((d) => !args.type || d.type === args.type)
      .map((d) => {
        const head = norm(`${d.title} ${d.en || ''} ${d.category} ${d.id}`), body = norm(d.description);
        return [d, terms.reduce((n, t) => n + (head.includes(t) ? 3 : 0) + (body.includes(t) ? 1 : 0), 0)];
      })
      .filter(([, score]) => score > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, Math.max(1, Math.min(Number(args.limit) || 10, 30)))
      .map(([d]) => ({ ...d, url: `${url.origin}/p/${d.id}/` }));
  }
  if (name === 'get_suyaq_item') {
    const id = String(args.id || '');
    const item = /^[a-z0-9-]{1,80}$/.test(id) ? await asset(env, url, `/api/v1/snippets/${id}.json`) : null;
    if (!item) throw new Error('لا يوجد عنصر بهذا المعرّف: ' + id.slice(0, 80));
    return item;
  }
  throw new Error('أداة غير معروفة');
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: HEAD });
}

export async function onRequestGet() {
  return send({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'خادم MCP: أرسل الطلبات بطريقة POST. الشرح في /mcp/' } }, 405);
}

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  let req;
  try { req = JSON.parse((await request.text()).slice(0, 20000)); } catch { return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400); }
  if (!req || Array.isArray(req) || typeof req.method !== 'string') return send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid request' } }, 400);
  const { id, method } = req;
  const params = req.params && typeof req.params === 'object' ? req.params : {};
  if (id === undefined) return new Response(null, { status: 202, headers: HEAD }); // إشعار
  const ok = (result) => send({ jsonrpc: '2.0', id, result });
  if (method === 'initialize') return ok({ protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'suyaq', version: '1.0.0' } });
  if (method === 'ping') return ok({});
  if (method === 'tools/list') return ok({ tools: TOOLS });
  if (method === 'tools/call') {
    try { return ok({ content: [{ type: 'text', text: JSON.stringify(await call(env, url, params.name, params.arguments), null, 2) }] }); }
    catch (e) { return ok({ content: [{ type: 'text', text: e.message }], isError: true }); }
  }
  return send({ jsonrpc: '2.0', id, error: { code: -32601, message: 'Method not found' } });
}
