// يبني فهرس «اسأل سِياق»: عنوان ووصف ومتجه لكل عنصر وأداة وصفحة مهمة.
// يحتاج واجهة Workers AI في CF_BASE (جسر محلي أو واجهة Cloudflare). أعد تشغيله عند إضافة محتوى:
//   CF_BASE=http://127.0.0.1:8816 CF_ACCOUNT_ID=x CF_API_TOKEN=x node scripts/make-ask-index.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import { PAGES } from './ask-pages.mjs';

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../data.js', import.meta.url), 'utf8'), ctx);
const entries = [
  ...PAGES.map(([url, title, desc]) => ({ url, title, desc, kind: url.startsWith('/tools/') ? 'أداة' : 'صفحة' })),
  ...ctx.window.DATA.map((d) => ({ url: `/p/${d.id}/`, title: d.title, desc: d.desc, kind: d.type === 'code' ? `كود ${d.lang}` : 'برومبت', cat: d.cat })),
];

const base = process.env.CF_BASE || 'https://api.cloudflare.com/client/v4';
const vectors = [];
for (let i = 0; i < entries.length; i += 50) {
  const text = entries.slice(i, i + 50).map((e) => `${e.title}. ${e.desc}`);
  const res = await fetch(`${base}/accounts/${process.env.CF_ACCOUNT_ID}/ai/run/@cf/baai/bge-m3`, {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(await res.text());
  vectors.push(...(await res.json()).result.data);
}
// نضغط كل متجه إلى بايت لكل بعد بعد توحيد طوله
const pack = (v) => {
  const n = Math.hypot(...v);
  return Buffer.from(Int8Array.from(v, (x) => Math.max(-127, Math.min(127, Math.round((x / n) * 512)))).buffer).toString('base64');
};
const out = entries.map((e, i) => ({ ...e, v: pack(vectors[i]) }));
fs.writeFileSync(new URL('../functions/api/_ask-index.json', import.meta.url), JSON.stringify(out));
console.log('فهرس السؤال:', out.length, 'مدخلاً،', vectors[0].length, 'بعداً');
