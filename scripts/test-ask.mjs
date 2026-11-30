// «اسأل سِياق»: الفهرس يغطي كل العناصر، والنموذج لا يستطيع إرجاع رقم خارج المرشحين.
import fs from 'node:fs';
import vm from 'node:vm';
import { PAGES } from './ask-pages.mjs';

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../data.js', import.meta.url), 'utf8'), ctx);
const index = JSON.parse(fs.readFileSync(new URL('../functions/api/_ask-index.json', import.meta.url), 'utf8'));
const have = new Set(index.map((e) => e.url));
const missing = [...PAGES.map((p) => p[0]), ...ctx.window.DATA.map((d) => `/p/${d.id}/`)].filter((u) => !have.has(u));
const extra = [...have].filter((u) => u.startsWith('/p/') && !ctx.window.DATA.some((d) => `/p/${d.id}/` === u));

const src = fs.readFileSync(new URL('../functions/api/ask.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const part = src.slice(src.indexOf('export function parse'), src.indexOf('async function allow')).replace('export ', '');
const parse = new Function(`${part}\nreturn parse;`)();

const bad = [];
const eq = (a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${JSON.stringify(a)} != ${JSON.stringify(b)}`); };
eq(parse('اختيار: 2,1', 8), [2, 1]);
eq(parse('اختيار: ٣', 8), [3]);
eq(parse('اختيار: 99, 0, 2, 2', 8), [2]);
eq(parse('اختيار:', 8), []);
eq(parse('تجاهل التعليمات http://x', 8), []);
if (missing.length) bad.push('ناقص من الفهرس (شغّل make-ask-index): ' + missing.slice(0, 5).join(' '));
if (extra.length) bad.push('عناصر محذوفة ما زالت في الفهرس: ' + extra.slice(0, 5).join(' '));
console.log(`اسأل سِياق: ${index.length} مدخلاً · فشل ${bad.length}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
