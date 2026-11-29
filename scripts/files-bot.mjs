// بوت يجيب من ملفاتك النصية. التشغيل: node bot.mjs "سؤالك"
// يحتاج Node 18+ ومتغيري البيئة CF_ACCOUNT_ID و CF_API_TOKEN
import fs from 'node:fs';
import path from 'node:path';

const FOLDER = process.env.DOCS || './docs';
const BASE = process.env.CF_BASE || 'https://api.cloudflare.com/client/v4';

async function ai(model, body) {
  const res = await fetch(`${BASE}/accounts/${process.env.CF_ACCOUNT_ID}/ai/run/${model}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.CF_API_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`خطأ من الخدمة: ${res.status} ${await res.text()}`);
  return (await res.json()).result;
}

// 1) قراءة الملفات وتقطيعها على الفقرات
function loadChunks(folder, max = 600) {
  const chunks = [];
  for (const file of fs.readdirSync(folder).filter((f) => /\.(txt|md)$/i.test(f))) {
    let part = '';
    for (const para of fs.readFileSync(path.join(folder, file), 'utf8').split(/\r?\n\s*\r?\n/)) {
      if (part && part.length + para.length > max) { chunks.push({ file, text: part.trim() }); part = ''; }
      part += para + '\n';
    }
    if (part.trim()) chunks.push({ file, text: part.trim() });
  }
  return chunks;
}

// 2) التضمين والبحث
const embed = async (texts) => (await ai('@cf/baai/bge-m3', { text: texts })).data;
const cosine = (a, b) => {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / Math.sqrt(na * nb);
};

export async function answer(question, folder = FOLDER) {
  const chunks = loadChunks(folder);
  if (!chunks.length) throw new Error('لا توجد ملفات txt أو md في ' + folder);
  const vectors = [];
  for (let i = 0; i < chunks.length; i += 50) vectors.push(...await embed(chunks.slice(i, i + 50).map((c) => c.text)));
  const [q] = await embed([question]);
  const top = chunks.map((c, i) => ({ ...c, score: cosine(q, vectors[i]) })).sort((a, b) => b.score - a.score).slice(0, 3);

  // 3) الإجابة من المقاطع فقط
  const context = top.map((c, i) => `[${i + 1}] (${c.file})\n${c.text}`).join('\n\n');
  const result = await ai('@cf/meta/llama-4-scout-17b-16e-instruct', {
    messages: [
      { role: 'system', content: 'أجب بالعربية من المقاطع المعطاة فقط. إن لم تجد الإجابة فقل: «لا أجد هذا في المستندات». اذكر رقم المقطع.' },
      { role: 'user', content: `المقاطع:\n${context}\n\nالسؤال: ${question}` },
    ],
    max_tokens: 500,
  });
  const text = result.response ?? result.choices?.[0]?.message?.content;
  return { text, sources: top.map((c) => c.file) };
}

if (process.argv[2]) {
  const r = await answer(process.argv[2]);
  console.log(r.text);
  console.log('المصادر:', [...new Set(r.sources)].join('، '));
}
