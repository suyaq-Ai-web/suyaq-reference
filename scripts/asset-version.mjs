// رقم نسخة لملفات الأدوات من محتواها: يتغير لما يتغير الكود، فيجيب المتصفح النسخة الجديدة
// (إعداد Cloudflare للدومين يخزّن ملفات JS عند الزائر 4 ساعات ويتجاوز _headers).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

export function assetVersion(rel) {
  const full = path.join(PUBLIC, rel);
  const files = fs.statSync(full).isDirectory()
    ? fs.readdirSync(full).filter((f) => f.endsWith('.js')).sort().map((f) => path.join(full, f))
    : [full];
  const h = crypto.createHash('sha256');
  for (const f of files) h.update(fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'));
  return h.digest('hex').slice(0, 10);
}

// يضيف ?v= لكل import نسبي داخل ملفات المجلد بعد نسخها إلى dist.
export function stampImports(dir, v) {
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js'))) {
    const p = path.join(dir, f);
    const src = fs.readFileSync(p, 'utf8');
    const out = src.replace(/(from\s+['"])(\.\/[\w-]+\.js)(['"])/g, `$1$2?v=${v}$3`);
    if (out !== src) fs.writeFileSync(p, out);
  }
}
