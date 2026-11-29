// يشغّل كود درس «بوت من ملفاتك» أمام خادم محلي يقلّد واجهة Cloudflare، بدون مفاتيح ولا تكلفة.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';

let asked;
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', () => {
    const j = JSON.parse(body);
    const vec = (t) => ['ضمان', 'شحن', 'دفع'].map((w) => (t.includes(w) ? 1 : 0.01));
    if (req.url.includes('bge-m3')) return res.end(JSON.stringify({ result: { data: j.text.map(vec) } }));
    asked = j.messages[1].content;
    res.end(JSON.stringify({ result: { response: 'الضمان سنتان [1]' } }));
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
process.env.CF_BASE = `http://127.0.0.1:${server.address().port}`;
process.env.CF_ACCOUNT_ID = 'test';
process.env.CF_API_TOKEN = 'test';
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bot-'));
fs.writeFileSync(path.join(dir, 'a.txt'), 'مدة ضمان الأجهزة سنتان.\n');
fs.writeFileSync(path.join(dir, 'b.md'), 'مدة شحن الطلب يومان.\n');
fs.writeFileSync(path.join(dir, 'c.txt'), 'وسائل دفع: مدى وفيزا.\n');
const { answer } = await import('./files-bot.mjs');
const r = await answer('كم مدة ضمان الجهاز؟', dir);
server.close();
fs.rmSync(dir, { recursive: true, force: true });
const ok = r.text === 'الضمان سنتان [1]' && r.sources[0] === 'a.txt' && r.sources.length === 3 && asked.includes('[1] (a.txt)');
console.log('كود البوت:', ok ? 'نجح' : 'فشل ' + JSON.stringify(r));
if (!ok) process.exit(1);
