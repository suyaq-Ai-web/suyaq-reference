// يطابق الأدوات المباشرة مع أكواد المكتبة على آلاف المدخلات. يفشل عند أي اختلاف.
import fs from 'node:fs';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(new URL('../data.js', import.meta.url), 'utf8'), ctx);
const body = (id) => ctx.window.DATA.find((d) => d.id === id).body;
const live = { TextEncoder, btoa, Intl, Date };
vm.runInNewContext(fs.readFileSync(new URL('./live-tools.js', import.meta.url), 'utf8'), live);
const L = live.SLive;

let seed = 7;
const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
const digits = (n) => Array.from({ length: n }, () => rnd(10)).join('');

const amounts = ['0', '0.005', '0.004', '1.005', '2.675', '999999999999.99', '1000000', '2000', '200', '2002', '1000000000', '0.01', '0.02', '0.11'];
for (let i = 0; i <= 1300; i++) amounts.push(String(i));
for (let i = 0; i < 3000; i++) amounts.push(digits(1 + rnd(12)).replace(/^0+(?=\d)/, '') + (rnd(2) ? '.' + digits(1 + rnd(3)) : ''));
const withCheck = (bban) => {
  const mod = BigInt([...(bban + 'SA00')].map((c) => parseInt(c, 36)).join('')) % 97n;
  return 'SA' + String(98n - mod).padStart(2, '0') + bban;
};
const ibans = ['SA03 8000 0000 6080 1016 7519', 'sa0380000000608010167519', 'AE070331234567890123456', '', 'SA', '٠٣'];
for (let i = 0; i < 1000; i++) { const g = withCheck(digits(20)); ibans.push(g, 'SA' + digits(22)); }
const phones = ['٠٥٥١٢٣٤٥٦٧', '00966 55 123 4567', '+966(0)551234567', '12345', '', '0555', '966966551234567', '۰۵۵۱۲۳۴۵۶۷'];
for (let i = 0; i < 2000; i++) phones.push(['0', '+966', '00966', '', '966 0'][rnd(5)] + ['5', '4', '1'][rnd(3)] + digits(7 + rnd(3)));

const py = `
import json, sys
inp = json.load(sys.stdin)
def load(src):
    ns = {}
    exec(src, ns)
    return ns
t, i, p = load(inp["t"]), load(inp["i"]), load(inp["p"])
def taf(a):
    try:
        return t["tafqit"](a)
    except ValueError:
        return "range"
json.dump({"a": [taf(a) for a in inp["amounts"]], "i": [i["is_valid_saudi_iban"](x) for x in inp["ibans"]], "p": [p["normalize_sa_phone"](x) for x in inp["phones"]]}, sys.stdout)
`;
const cmd = (() => { try { execFileSync('python3', ['--version'], { stdio: 'ignore' }); return 'python3'; } catch { return 'python'; } })();
const ref = JSON.parse(execFileSync(cmd, ['-X', 'utf8', '-c', py], { input: JSON.stringify({ t: body('tafqit-sar'), i: body('validate-saudi-iban'), p: body('saudi-phone-normalize'), amounts, ibans, phones }), encoding: 'utf8', maxBuffer: 1e8 }));

const idMod = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(body('validate-saudi-id')));
const ids = ['1000000008', '٢٠٠٠٠٠٠٠٠٦', '1000000000', '3000000000', ''];
for (let i = 0; i < 3000; i++) ids.push((1 + rnd(2)) + digits(9));

const bad = [];
const cmp = (name, input, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) bad.push(`${name} ${JSON.stringify(input)}: ${JSON.stringify(a)} != ${JSON.stringify(b)}`); };
amounts.forEach((x, k) => cmp('tafqit', x, L.tafqit(x), ref.a[k]));
ibans.forEach((x, k) => cmp('iban', x, L.iban(x), ref.i[k]));
phones.forEach((x, k) => cmp('phone', x, L.phone(x), ref.p[k]));
ids.forEach((x) => cmp('id', x, { ...L.saudiId(x) }, idMod.checkSaudiId(x)));
const zMod = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(body('zatca-qr-tlv')));
const names = ['مؤسسة سياق', 'Bobs Records', 'ش'.repeat(100), 'أ'.repeat(127), ''];
for (let i = 0; i < 500; i++) {
  const z = [names[rnd(names.length)] + digits(rnd(3)), '3' + digits(13) + '3', `2026-11-${10 + rnd(19)}T10:00:00Z`, digits(1 + rnd(6)) + '.' + digits(2), digits(1 + rnd(4)) + '.' + digits(2)];
  const run = (fn) => { try { return fn(); } catch { return 'error'; } };
  cmp('zatca', z, run(() => L.zatca(z)), run(() => zMod.zatcaQr({ seller: z[0], vatNumber: z[1], timestamp: z[2], total: z[3], vatTotal: z[4] })));
}
const nMod = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(body('arabic-normalize-javascript')));
const bits = ['أ', 'إ', 'آ', 'ٱ', 'ى', 'ة', 'َ', 'ّ', 'ـ', 'ﻻ', 'ﷲ', ' ', '  ', '\n', 'a', '1', '١', 'ك', 'ٰ'];
for (let i = 0; i < 2000; i++) {
  const t = Array.from({ length: rnd(30) }, () => bits[rnd(bits.length)]).join('');
  cmp('normalize', t, L.normalize(t), nMod.normalize(t));
}
if (!/1448|١٤٤٨/.test(L.hijri('2026-11-29'))) bad.push('hijri: ' + L.hijri('2026-11-29'));
console.log(`رمز الفاتورة: 500 حالة · الأدوات المباشرة: ${amounts.length + ibans.length + phones.length + ids.length} حالة · اختلاف ${bad.length} · آيبان صحيح ${ref.i.filter(Boolean).length} · جوال صحيح ${ref.p.filter(Boolean).length}`);
if (bad.length) { console.error(bad.slice(0, 10).join('\n')); process.exit(1); }
