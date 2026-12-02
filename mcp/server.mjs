#!/usr/bin/env node
// خادم MCP محلي (stdio) لمكتبة سِياق: يتيح للمساعدات الذكية البحث عن البرومبتات والأكواد وجلبها.
// التشغيل: node mcp/server.mjs   (بدون أي اعتماديات)
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8'), ctx);
const DATA = ctx.window.DATA;
const REMOVED = ctx.window.REMOVED || {};

const norm = (s) => String(s || '').toLowerCase().replace(/[ً-ٰٟـ]/g, '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه');
const search = (query, type, limit = 10) => {
  const terms = norm(query).split(/\s+/).filter(Boolean);
  return DATA.filter((d) => !type || d.type === type)
    .map((d) => {
      const head = norm(`${d.title} ${d.en || ''} ${d.cat} ${d.id}`), body = norm(`${d.desc || ''} ${d.body}`);
      return [d, terms.reduce((n, t) => n + (head.includes(t) ? 3 : 0) + (body.includes(t) ? 1 : 0), 0)];
    })
    .filter(([, score]) => score > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, Math.min(Number(limit) || 10, 30))
    .map(([d]) => ({ id: d.id, title: d.title, type: d.type, category: d.cat, language: d.lang || 'ar', url: `https://suyaq.com/p/${d.id}/` }));
};

const TOOLS = [
  { name: 'search_suyaq', description: 'ابحث في مكتبة سِياق عن برومبتات عربية أو أكواد لمعالجة العربية. يعيد معرّفات تُستخدم مع get_suyaq_item.',
    inputSchema: { type: 'object', properties: { query: { type: 'string' }, type: { type: 'string', enum: ['prompt', 'code'] }, limit: { type: 'number' } }, required: ['query'] } },
  { name: 'get_suyaq_item', description: 'اجلب نص برومبت أو كود بمعرّفه، مع متغيراته وملاحظاته.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
];

function call(name, args = {}) {
  if (name === 'search_suyaq') return search(args.query, args.type, args.limit);
  if (name === 'get_suyaq_item') {
    const id = REMOVED[args.id] || args.id;
    const d = DATA.find((x) => x.id === id);
    if (!d) throw new Error('لا يوجد عنصر بهذا المعرّف: ' + args.id);
    return { id: d.id, title: d.title, titleEn: d.en || null, type: d.type, language: d.lang || 'ar', content: d.body, variables: [...new Set([...d.body.matchAll(/\{\{(.+?)\}\}/g)].map((m) => m[1]))], note: d.note || null, license: d.type === 'code' ? 'MIT' : 'CC BY-NC 4.0', url: `https://suyaq.com/p/${d.id}/` };
  }
  throw new Error('أداة غير معروفة: ' + name);
}

const send = (msg) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n');
readline.createInterface({ input: process.stdin }).on('line', (line) => {
  let req;
  try { req = JSON.parse(line); } catch { return send({ id: null, error: { code: -32700, message: 'Parse error' } }); }
  const { id, method, params = {} } = req;
  if (id === undefined) return; // إشعار لا يحتاج رداً
  if (method === 'initialize') return send({ id, result: { protocolVersion: params.protocolVersion || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'suyaq', version: '1.0.0' } } });
  if (method === 'ping') return send({ id, result: {} });
  if (method === 'tools/list') return send({ id, result: { tools: TOOLS } });
  if (method === 'tools/call') {
    try { return send({ id, result: { content: [{ type: 'text', text: JSON.stringify(call(params.name, params.arguments), null, 2) }] } }); }
    catch (e) { return send({ id, result: { content: [{ type: 'text', text: e.message }], isError: true } }); }
  }
  send({ id, error: { code: -32601, message: 'Method not found: ' + method } });
});
