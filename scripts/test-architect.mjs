// «معمار سِياق»: يفهم أمثلة بالعامية، ويولّد جداول سليمة لكل تركيبة، ورابط المشاركة يرجع نفس المواصفة.
// مع Python متاح: ننشئ الجداول في SQLite للتأكد من الأعمدة والروابط (بعد حذف ما يخص PostgreSQL).
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const ctx = {};
vm.runInNewContext(fs.readFileSync(new URL('./architect.js', import.meta.url), 'utf8'), ctx);
const A = ctx.SArch;
const bad = [];
const eq = (name, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${name}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };
const plain = (x) => JSON.parse(JSON.stringify(x));

const ex = [
  ['أبي تطبيق لغسيل السيارات بالبيت مع دفع مدى ورسائل واتساب', 'app', 'booking', ['payment', 'whatsapp', 'maps']],
  ['موقع متجر عطور مع تقييمات ودفع', 'web', 'store', ['payment', 'reviews']],
  ['بوت واتساب يرد على عملاء العيادة ويحجز موعد', 'bot', 'booking', ['whatsapp', 'ai']],
  ['تطبيق توصيل وجبات من المطعم مع مندوب', 'app', 'delivery', ['maps']],
  ['منصة دورات تعليمية باشتراك شهري', 'web', 'content', ['subs']],
  ['نظام إدارة مخزون وموظفين', 'app', 'system', ['admin']],
  ['ابي تطبيق لعبه', 'app', 'game', []],
  ['أبي لعبة ألغاز للجوال', 'app', 'game', []],
  ['تطبيق دردشة ومنشورات للمجتمع', 'app', 'social', []],
  ['موقع عقار للإيجار والبيع', 'web', 'listing', []],
  ['أبي تطبيق للقطط', 'app', 'general', []],
  ['تطبيق حجز ملعب', 'app', 'booking', []],
  ['أبي تطبيق لمغسلة سيارات متنقلة تجي للبيت والدفع بمدى', 'app', 'booking', ['payment']],
];
for (const [idea, type, kind, must] of ex) {
  const d = A.detect(idea);
  eq('النوع: ' + idea, d.type, type);
  eq('المجال: ' + idea, d.kind, kind);
  for (const m of must) if (!d.features.includes(m)) bad.push(`ميزة ناقصة ${m}: ${idea}`);
}

const keys = Object.keys(A.FEATURES);
const scripts = [];
let combos = 0;
for (const type of Object.keys(A.TYPES)) {
  for (const kind of Object.keys(A.KINDS)) {
    for (let mask = 0; mask < 1 << keys.length; mask++) {
      const spec = { idea: 'تجربة', type, kind, features: keys.filter((_, i) => mask & (1 << i)), users: 100 };
      const t = A.tables(spec);
      const names = t.map((x) => x[0]);
      if (new Set(names).size !== names.length) bad.push('جدول مكرر: ' + type + kind + mask);
      const seen = new Set(['auth.users']);
      for (const [name, cols, policy] of t) {
        for (const c of cols) for (const m of c.matchAll(/references ([a-z_.]+)\(/g)) if (!seen.has(m[1]) && m[1] !== name) bad.push(`ربط بجدول غير منشأ قبله: ${name} -> ${m[1]}`);
        seen.add(name);
        if (policy === 'own' && !cols.some((c) => c.startsWith('user_id '))) bad.push('سياسة بلا user_id: ' + name);
        const colNames = cols.map((c) => c.split(' ')[0]);
        if (new Set(colNames).size !== colNames.length) bad.push('عمود مكرر: ' + name);
      }
      if (mask % 97 === 0 || mask === (1 << keys.length) - 1) scripts.push(A.sql(spec));
      if (mask % 211 === 0) {
        for (const text of [A.rules(spec), A.prompt(spec), A.prd(spec), A.apisText(spec), A.botPrompt(spec), A.costText(spec, 1000, [['نموذج', 1, 2]])]) {
          if (/undefined|NaN|\[object/.test(text)) bad.push('نص معطوب: ' + type + kind + mask);
        }
        eq('رابط المشاركة', plain(A.decode('#' + A.encode(spec))), spec);
      }
      combos++;
    }
  }
}
// مولّد البوت: كل صيغة JSON صالحة وفيها التعليمات
const base = { idea: 'عيادة أسنان', type: 'bot', kind: 'booking', features: ['ai'], users: 100 };
for (const purpose of Object.keys(A.PURPOSES)) for (const dialect of Object.keys(A.DIALECTS)) for (const format of Object.keys(A.FORMATS)) {
  const out = A.botOutput(base, { purpose, dialect, format, name: 'عيادة "النور"' });
  if (/undefined|\[object/.test(out)) bad.push('بوت معطوب: ' + purpose + dialect + format);
  if (format !== 'text') { try { if (!JSON.stringify(JSON.parse(out)).includes('<معلومات>')) bad.push('بلا تعليمات: ' + format); } catch { bad.push('JSON غير صالح: ' + format); } }
  const spec = { ...base, bot: { purpose, dialect, name: 'ن', format }, budget: 'zero' };
  eq('رابط البوت', plain(A.decode('#' + A.encode(spec))), spec);
}
for (const b of Object.keys(A.BUDGETS)) for (const type of Object.keys(A.TYPES)) if (/undefined|NaN/.test(A.alternatives({ ...base, type }, b))) bad.push('بدائل معطوبة: ' + b + type);
const rf = A.rules({ idea: 'متجر', type: 'web', kind: 'store', features: ['payment'], users: 1 });
for (const must of ['## العربية والاتجاه من اليمين', '## الأمان', 'docs/schema.sql', 'orders']) if (!rf.includes(must)) bad.push('ملف القواعد ينقصه: ' + must);
eq('رابط تالف', A.decode('#p=%7Bbad'), null);
eq('نوع غير معروف', A.decode('#p=' + encodeURIComponent('["x","__proto__","store",[],1]')), null);

const py = `
import json, re, sqlite3, sys
bad = []
for k, src in enumerate(json.load(sys.stdin)):
    s = re.sub(r'(?m)^(alter table|create policy).*$', '', src)
    s = s.replace('references auth.users(id)', 'references users(id)').replace('default gen_random_uuid()', '').replace('default now()', 'default current_timestamp')
    db = sqlite3.connect(':memory:')
    db.execute('pragma foreign_keys = on')
    db.execute('create table users (id uuid primary key)')
    try:
        db.executescript(s)
        for (t,) in db.execute("select name from sqlite_master where type='table'").fetchall():
            db.execute('select * from "%s"' % t)
            db.execute('pragma foreign_key_check(%s)' % t)
            for fk in db.execute('pragma foreign_key_list(%s)' % t).fetchall():
                cols = [r[1] for r in db.execute('pragma table_info(%s)' % fk[2])]
                if (fk[4] or 'id') not in cols: bad.append('%s -> %s' % (t, fk[2]))
    except Exception as e:
        bad.append('%d: %s' % (k, e))
print(json.dumps(bad[:5]))
`;
const cmd = (() => { try { execFileSync('python3', ['--version'], { stdio: 'ignore' }); return 'python3'; } catch { return 'python'; } })();
for (const x of JSON.parse(execFileSync(cmd, ['-X', 'utf8', '-c', py], { input: JSON.stringify(scripts), encoding: 'utf8', maxBuffer: 1e8 }))) bad.push('SQL: ' + x);

console.log(`معمار سِياق: ${combos} تركيبة · ${scripts.length} مخطط مجرّب · فشل ${bad.length}`);
if (bad.length) { console.error([...new Set(bad)].slice(0, 12).join('\n')); process.exit(1); }
