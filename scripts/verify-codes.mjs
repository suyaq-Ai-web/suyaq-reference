// يشغّل أكواد المكتبة فعلياً. يفشل إذا تعطّل كود، وينبّه إذا اختلف الناتج عن المنشور.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import EXAMPLES from './examples.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8'), ctx);
const DATA = ctx.window.DATA;
const TESTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'code-tests.json'), 'utf8'));
const has = (cmd) => { try { execFileSync(cmd, ['--version'], { stdio: 'ignore', shell: process.platform === 'win32' && cmd === 'dart' }); return true; } catch { return false; } };
const python = process.env.SUYAQ_PYTHON || (has('python3') ? 'python3' : 'python');
// أكواد تحتاج مكتبة خارجية (zod وpydantic) لا نثبّتها في CI: تُشغَّل محلياً بـ SUYAQ_NODE_MODULES (مجلد node_modules فيه zod) و SUYAQ_PYTHON (بايثون فيه pydantic)، وإلا تُخطّى.
const hasPython = (mod) => { try { execFileSync(python, ['-c', 'import ' + mod], { stdio: 'ignore' }); return true; } catch { return false; } };
const hasNodeModule = (mod) => !!process.env.SUYAQ_NODE_MODULES && fs.existsSync(path.join(process.env.SUYAQ_NODE_MODULES, mod));
const dart = has('dart');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'suyaq-'));
let ok = 0, skipped = 0;
const failed = [], differs = [];
for (const [id, t] of Object.entries(TESTS)) {
  const d = DATA.find((x) => x.id === id);
  if (!d) { failed.push(`${id}: العنصر غير موجود`); continue; }
  if (t.needs === 'pydantic' && !hasPython('pydantic')) { skipped++; continue; }
  if (t.needs === 'zod') {
    if (!hasNodeModule('zod')) { skipped++; continue; }
    if (!fs.existsSync(path.join(tmp, 'node_modules'))) fs.symlinkSync(process.env.SUYAQ_NODE_MODULES, path.join(tmp, 'node_modules'), 'junction');
  }
  let cmd, args, file;
  const write = (name, text) => { file = path.join(tmp, name); fs.writeFileSync(file, text); };
  if (d.lang === 'Python') { write(id + '.py', 'import sys\nsys.stdout.reconfigure(encoding="utf-8")\n' + d.body + '\n' + t.run + '\n'); cmd = python; args = ['-X', 'utf8', file]; }
  else if (d.lang === 'JavaScript') { write(id + '.mjs', d.body + '\n' + t.run + '\n'); cmd = process.execPath; args = [...(t.args || []), file]; }
  else if (d.lang === 'TypeScript') { write(id + '.mts', d.body + '\n' + t.run + '\n'); cmd = process.execPath; args = ['--experimental-strip-types', '--no-warnings', file]; }
  else if (d.lang === 'Dart' && dart) {
    const lines = t.run.split('\n');
    write('main.dart', lines.filter((l) => l.startsWith('import ')).join('\n') + '\n' + d.body + '\n' + lines.filter((l) => !l.startsWith('import ')).join('\n') + '\n');
    cmd = 'dart'; args = ['run', file];
  } else { skipped++; continue; }
  try {
    const out = execFileSync(cmd, args, { encoding: 'utf8', cwd: tmp, stdio: ['ignore', 'pipe', 'pipe'], shell: cmd === 'dart' && process.platform === 'win32' }).replace(/\r/g, '').trim();
    ok++;
    const shown = EXAMPLES[id] && EXAMPLES[id].real ? EXAMPLES[id].parts[1][2] : null;
    if (shown && out !== shown && id !== 'retry-with-backoff') differs.push(id);
  } catch (e) { failed.push(`${id}: ${String(e.stderr || e.message).slice(0, 300)}`); }
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`نجح ${ok} · تُخطّي ${skipped} · ناتج مختلف ${differs.length} · فشل ${failed.length}`);
if (differs.length) console.log('ناتج مختلف (قد يعود لإصدار ICU):', differs.join(' '));
if (failed.length) {
  for (const f of failed) {
    console.error(f);
    if (process.env.GITHUB_ACTIONS) console.log('::error::' + f.split(String.fromCharCode(10)).join(' '));
  }
  process.exit(1);
}
