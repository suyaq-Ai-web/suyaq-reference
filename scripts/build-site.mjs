// scripts/build-site.mjs — مولّد موقع ثابت لـ suyaq.com (بدون أي اعتماديات)
// الاستخدام: node scripts/build-site.mjs   → ينتج مجلد dist/
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import EXAMPLES from './examples.mjs';
import PITFALLS from './pitfalls.mjs';
import { assetVersion, stampImports } from './asset-version.mjs';
const PITFALL = Object.fromEntries(PITFALLS.flatMap(([key, title, , ids]) => ids.map((id) => [id, [key, title]])));

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SITE = 'https://suyaq.com';
const NAME = 'سِياق';
const TAGLINE = 'مرجع المطوّر العربي للذكاء الاصطناعي';
const REPO = 'https://github.com/suyaq-Ai-web/suyaq-reference';
const NOW = new Date().toISOString().slice(0, 10);

// صاحب المحتوى في البيانات المنظمة: الموقع نفسه، بلا اسم شخص
const OWNER = 'خليل الشمردل';
const ORG = { '@type': 'Organization', name: NAME, url: SITE + '/', founder: { '@type': 'Person', name: OWNER } };

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'data.js'), 'utf8'), ctx);
const DATA = ctx.window.DATA;
const DATES = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts', 'dates.json'), 'utf8'));
const SUGGESTIONS = { 'اللهجة المطلوبة': ['سعودية بيضاء', 'فصحى رسمية', 'خليجية', 'مصرية', 'شامية', 'مغربية'], 'النبرة': ['ودّية', 'رسمية', 'اعتذارية', 'حماسية'], 'النبرة المطلوبة': ['ودّية', 'رسمية', 'مختصرة'], 'اللغة': ['Python', 'JavaScript', 'TypeScript', 'PHP', 'Dart', 'SQL'], 'اللغة أو الإطار': ['Python / FastAPI', 'Node.js / Express', 'Laravel', 'Flutter', 'React'], 'نوع قاعدة البيانات': ['PostgreSQL', 'MySQL', 'SQLite', 'SQL Server'], 'مستوى الشخص': ['طفل عمره 9 سنوات', 'طالب جامعي', 'متخصص'], 'المنصة': ['سناب', 'إنستغرام', 'X', 'تيك توك', 'لينكدإن'] }; const REMOVED = ctx.window.REMOVED || {}; const relatedOf = (d) => ctx.window.related(d, DATA); const SUGGEST = REPO + '/issues/new?template=prompt_suggestion.yml';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isoAr = (h) => h.replace(/&quot;((?:(?!&quot;)[^\n])*)&quot;/g, (m, t) => (/[\u0600-\u06FF]/.test(t) ? `&quot;<bdi>${t}</bdi>&quot;` : m)).replace(/'([^'\n]*)'/g, (m, t) => (/[\u0600-\u06FF]/.test(t) ? `'<bdi>${t}</bdi>'` : m));
const exRtl = (h) => h.split('\n').map((l) => l.replace(/^([\u0600-\u06FF ]+: )([\x20-\x7E]*[A-Za-z][\x20-\x7E]*)$/, '$1<bdi dir="ltr">$2</bdi>')).join('\n');
const clip = (s, n) => { s = s.replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, '') + '…'; };

// slug لكل تصنيف
const CATS = {
'برمجة': 'programming', 'كتابة': 'writing', 'لهجات': 'dialects', 'بيانات': 'data',
'تعليم': 'education', 'أعمال': 'business', 'تسويق': 'marketing', 'بحث': 'research',
'معالجة النص': 'text-processing', 'أرقام وتواريخ': 'numbers-dates',
'ملفات وبيانات': 'files-data', 'أدوات مساعدة': 'utilities', 'ذكاء اصطناعي': 'ai',
'عقار': 'real-estate', 'سياحة وتراث': 'tourism-heritage', 'محتوى سريع': 'fast-content', 'خدمة عملاء': 'customer-service', 'واجهات عربية': 'arabic-ui', 'دفع ورسائل وبوتات': 'payments-bots',
};
const slugOf = (c) => CATS[c] || encodeURIComponent(c);

DATA.forEach((d) => {
d.desc = d.desc || (d.type === 'prompt' ? ((b) => { const ls = b.split(String.fromCharCode(10)).map((x) => x.trim()).filter(Boolean); return (ls.find((x) => !/^أنت /.test(x)) || ls[0]).replace(/«?[{][{](.+?)[}][}]»?/g, '«$1»'); })(d.body).split('\n')[0] : `${d.lang} · ${d.title}`);
if (d.desc.length > 160) d.desc = d.desc.slice(0, 157).replace(/\s+\S*$/, '') + '…';
d.url = `/p/${d.id}/`;
d.kind = d.type === 'prompt' ? 'برومبت' : `كود ${d.lang}`;
if (d.type === 'code') {
  const credit = `سِياق (suyaq.com${d.url}) · © 2026 ${OWNER} · رخصة MIT: أبقِ هذا السطر عند النسخ`;
  const hash = ['Python', 'Modelfile'].includes(d.lang), slash = ['JavaScript', 'TypeScript', 'Dart', 'React', 'PHP'].includes(d.lang);
  const line = hash ? `# ${credit}` : slash ? `// ${credit}` : d.lang === 'SQL' ? `-- ${credit}` : d.lang === 'HTML' ? `<!-- ${credit} -->` : null;
  if (line) d.body = /^<\?php/.test(d.body) ? d.body.replace(/^(<\?php[^\n]*\n)/, `$1${line}\n`) : `${line}\n${d.body}`;
}
});
const GEN = ['كن محدداً: كلما زادت التفاصيل في طلبك تحسّنت النتيجة.', 'جرّب البرومبت على مثال صغير قبل استخدامه في عمل حقيقي.', 'عدّل الصياغة بما يناسبك، وأعد المحاولة إن لم تعجبك النتيجة.', 'راجع الناتج بنفسك قبل الاعتماد عليه.']; const TIPS = { 'خدمة عملاء': ['ألصق سياسة المتجر الفعلية حتى لا يخترع النموذج وعوداً.', 'حدّد اللهجة والطول ونبرة الاعتذار.', 'اطلب ألا يعد بشيء غير موجود في السياسة.', 'احذف أسماء العملاء وأرقامهم قبل اللصق.'], 'ذكاء اصطناعي': ['اكتب System Prompt فيه الدور والحدود وما يفعله عند الشك.', 'جهّز حالات اختبار ثابتة وقارن قبل التعديل وبعده.', 'عامل كل نص خارجي كبيانات لا كأوامر (حقن البرومبت).', 'ضع المدخلات بين وسوم واضحة وحدد صيغة المخرج.', 'سجّل اسم النموذج وتاريخ التجربة مع كل نتيجة.'], 'عقار': ['اذكر المساحة والحي والعمر والسعر كما هي، ولا تترك النموذج يخمّن.', 'لا تضع وعوداً قانونية أو استثمارية.', 'حدّد هل الإعلان للبيع أو الإيجار ولمن.'], 'سياحة وتراث': ['اذكر اسم المكان والمدينة بدقة.', 'تحقق من أوقات الزيارة والأسعار من الجهة الرسمية.', 'اطلب تمييز المعلومة المؤكدة من المشهورة غير المؤكدة.'], 'محتوى سريع': ['حدّد المنصة ومدة الفيديو أو عدد الأحرف.', 'اطلب 3 صيغ مختلفة واختر الأقوى.', 'راجع أي رقم أو ادعاء قبل النشر.'], 'برمجة': ['اذكر لغة البرمجة وإصدارها وسياق المشروع.', 'الصق رسالة الخطأ كاملة مع الكود المتعلق بها.', 'اطلب شرح الحل قبل الكود إن أردت أن تفهمه.', 'شغّل الاختبارات وراجع الكود قبل اعتماده.'], 'كتابة': ['حدّد الجمهور والنبرة والطول في طلبك.', 'أعطِ النموذج مثالاً على أسلوبك إن وجد.', 'اطلب نسخة ثانية بنبرة مختلفة للمقارنة.', 'راجع النص بنفسك قبل نشره أو إرساله.'], 'لهجات': ['حدّد اللهجة بدقة، مثل السعودية البيضاء، لا العامية بشكل عام.', 'اطلب شرح الكلمات التي بُدّلت لتفهم سبب اختيارها.', 'اعرض النتيجة على متحدث من اللهجة نفسها للتأكد.'], 'بيانات': ['اذكر نوع قاعدة البيانات وبنية الجداول.', 'جرّب على عيّنة صغيرة قبل التشغيل على البيانات الكاملة.', 'لا ترسل بيانات حساسة أو شخصية إلى النموذج.'], 'تعليم': ['حدّد المرحلة الدراسية أو مستوى المتعلّم.', 'اطلب أمثلة من حياة المتعلّم اليومية.', 'تحقق من صحة المعلومات من مصدر موثوق.'], 'أعمال': ['اذكر المجال والجمهور والهدف المطلوب بدقة.', 'لا تضع معلومات سرية أو بيانات عملاء في الطلب.', 'عدّل النتيجة لتناسب هوية شركتك ونبرتها.'], 'تسويق': ['حدّد المنصة والجمهور والميزانية.', 'اطلب عدة أفكار ثم اختر الأنسب وطوّره.', 'اختبر الرسالة على جمهور صغير قبل التوسع.'], 'بحث': ['اطلب من النموذج ذكر مصادره ثم تحقق منها بنفسك.', 'قسّم السؤال الكبير إلى أسئلة أصغر.', 'لا تعتمد على الأرقام والتواريخ دون التأكد منها.'] }; const apiEx2 = (k, b) => { const NL = String.fromCharCode(10); const vs = [...new Set([...b.matchAll(/[{][{](.+?)[}][}]/g)].map((m) => m[1]))]; const pre = ['prompt = ' + JSON.stringify(b)].concat(vs.length ? ['values = {' + vs.map((v) => JSON.stringify(v) + ': "..."').join(', ') + '}  # املأ القيم قبل التشغيل', 'for key, val in values.items():', '    prompt = prompt.replace("{{" + key + "}}", val)'] : []); const imp = k === 'openai' ? ['from openai import OpenAI'] : k === 'claude' ? ['import anthropic'] : ['from google import genai']; const call = k === 'openai' ? ['client = OpenAI()  # المفتاح من OPENAI_API_KEY', 'res = client.chat.completions.create(', '    model="gpt-6-luna",', '    messages=[{"role": "user", "content": prompt}],', ')', 'print(res.choices[0].message.content)'] : k === 'claude' ? ['client = anthropic.Anthropic()  # المفتاح من ANTHROPIC_API_KEY', 'msg = client.messages.create(', '    model="claude-sonnet-5-5",', '    max_tokens=2048,  # الحد الأقصى لطول الرد', '    messages=[{"role": "user", "content": prompt}],', ')', 'print(msg.content[0].text)'] : ['client = genai.Client()  # المفتاح من GEMINI_API_KEY', 'interaction = client.interactions.create(', '    model="gemini-3.8-flash",', '    input=prompt,', ')', 'print(interaction.output_text)']; return imp.concat([''], pre, [''], call).join(NL); }; const ids = new Set(); DATA.forEach((d) => { if (ids.has(d.id)) throw new Error('معرّف مكرر: ' + d.id); ids.add(d.id); });

const write = (rel, content) => {
const f = path.join(DIST, rel);
fs.mkdirSync(path.dirname(f), { recursive: true });
if (typeof content === 'string') content = content.replace(/\r\n/g, '\n'); // CSP: المتصفح يحسب البصمة بنهايات LF
fs.writeFileSync(f, content, 'utf8');
};

const ogFor = (p) => { const k = p.replace(/^\/p\//, '').replace(/^\/|\/$/g, '').replace(/\//g, '-'); return k && fs.existsSync(path.join(ROOT, 'public', 'og', k + '.png')) ? `/og/${k}.png` : '/og.png'; };
const head = ({ title, description, path: p, type = 'website', ld = [] }) => `<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${p}">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">
<meta name="theme-color" content="#0F1714" media="(prefers-color-scheme: dark)">
<meta name="theme-color" content="#F5F7F5" media="(prefers-color-scheme: light)">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="alternate" type="application/rss+xml" title="${NAME}" href="/rss.xml">
<meta property="og:site_name" content="${NAME}">
<meta property="og:locale" content="ar_AR">
<meta property="og:type" content="${type}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${p}">
<meta property="og:image" content="${SITE}${ogFor(p)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}${ogFor(p)}">
<meta name="author" content="${NAME} — ${OWNER}">
${ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`).join('\n')}`;

// ---------- الصفحة الرئيسية: التطبيق الحالي + SEO + فهرس مقروء للزواحف ----------
const byCat = {};
DATA.forEach((d) => (byCat[d.cat] ||= []).push(d));
const catNames = Object.keys(byCat);

let app = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/^\uFEFF/, '');
app = app.replace('__SEARCHV__', assetVersion('search.js'));
const homeTitle = `${NAME} | أنشئ موقعك أو تطبيقك مجاناً بالذكاء الاصطناعي وشوف شكله`;
const nPrompts = DATA.filter((d) => d.type === 'prompt').length;
const homeDesc = `أنشئ موقعك أو تطبيقك مجاناً وشوف كيف شكله. ومعه ${nPrompts} برومبتاً و${DATA.length - nPrompts} كوداً بالعربية، وأدوات مجانية لإطلاق تطبيقك.`;
const homeLd = [
{ '@context': 'https://schema.org', '@type': 'Organization', name: NAME, alternateName: ['سياق', 'Suyaq', 'Siyaq'], url: SITE + '/', logo: SITE + '/icon-512.png', sameAs: [REPO] },
{ '@context': 'https://schema.org', '@type': 'WebSite', author: ORG, name: NAME, alternateName: ['Suyaq', 'Siyaq', 'سياق', 'سياق AI', 'سياق للذكاء الاصطناعي'], url: SITE + '/', inLanguage: 'ar', description: homeDesc, publisher: ORG },
{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: homeTitle, url: SITE + '/', inLanguage: 'ar', hasPart: DATA.slice(0, 20).map((d) => ({ '@type': 'CreativeWork', name: d.title, url: SITE + d.url })) },
];
app = app.replace(/<meta charset="utf-8">\s*<meta name="viewport"[^>]*>\s*<title>[\s\S]*?<meta name="description"[^>]*>/, head({ title: homeTitle, description: homeDesc, path: '/', ld: homeLd }));
app = app.replace('href="https://github.com/khly500/suyaq-ai"', `href="${REPO}"`);
app = app.replace('<div class="logo"><div class="mark">س</div>سِياق</div>', `<div class="logo"><div class="mark" aria-hidden="true">س</div>${NAME}</div>`);
const index = `<noscript><main style="padding:24px;max-width:860px;margin:auto;overflow:auto;height:100vh"><h2>${NAME} — ${TAGLINE}</h2><p>${esc(homeDesc)}</p>${catNames.map((c) => `<h3><a href="/c/${slugOf(c)}/">${esc(c)}</a></h3><ul>${byCat[c].map((d) => `<li><a href="${d.url}">${esc(d.title)}</a></li>`).join('')}</ul>`).join('')}</main></noscript>\n<nav aria-label="فهرس المكتبة" hidden>${DATA.map((d) => `<a href="${d.url}">${esc(d.title)}</a>`).join(' ')}</nav>\n`;
app = app.replace('<script src="data.js"></script>', index + '<script src="/data.js?v=' + DATA.length + '-' + fs.statSync(path.join(ROOT, 'data.js')).size + '"></script>');
write('index.html', app);
fs.copyFileSync(path.join(ROOT, 'data.js'), path.join(DIST, 'data.js'));

// ---------- قالب الصفحات الفرعية ----------
const CSS = `:root{--bg:#0F1714;--p1:#151F1B;--p2:#1B2722;--bd:#283731;--tx:#E9EEEA;--mut:#A3B3AC;--ac:#46B98E;--acink:#06140E;--gold:#E0A63E;--mono:'IBM Plex Mono','IBM Plex Sans Arabic',ui-monospace,Consolas,monospace;color-scheme:dark}
@media (prefers-color-scheme:light){:root:not([data-theme=dark]){--bg:#F5F7F5;--p1:#FFFFFF;--p2:#EEF2EF;--bd:#DCE3DF;--tx:#13201A;--mut:#4A5A52;--ac:#1A6E4E;--acink:#FFFFFF;--gold:#8A5400;color-scheme:light}}
:root[data-theme=light]{--bg:#F5F7F5;--p1:#FFFFFF;--p2:#EEF2EF;--bd:#DCE3DF;--tx:#13201A;--mut:#4A5A52;--ac:#1A6E4E;--acink:#FFFFFF;--gold:#8A5400;color-scheme:light}
*{box-sizing:border-box;margin:0}.skip{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.skip:focus{width:auto;height:auto;clip:auto;top:8px;right:8px;z-index:90;background:var(--ac);color:var(--acink);padding:8px 14px;border-radius:9px;font-weight:600}main:focus{outline:none}body{font-family:'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif;background:var(--bg);color:var(--tx);line-height:1.8;font-size:16px}
a{color:var(--ac);text-decoration:none}a:hover{text-decoration:underline}main a:not(.btn),footer a{text-decoration:underline;text-underline-offset:3px}
header{display:flex;flex-wrap:wrap;row-gap:6px;gap:16px;align-items:center;padding:14px 20px;border-bottom:1px solid var(--bd)}header .logo{font-family:'Reem Kufi','IBM Plex Sans Arabic',sans-serif;font-weight:700;font-size:21px;color:var(--tx);display:flex;gap:10px;align-items:center;text-decoration:none!important}
.mark{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:var(--ac);color:var(--acink);font-family:'Reem Kufi',sans-serif;font-weight:700;font-size:16px;line-height:1}
header .sp{flex:1}header a.gstar{white-space:nowrap;border:1px solid #f5a524;border-radius:999px;padding:6px 12px;color:var(--tx)}header a.sug{white-space:nowrap;margin-inline-start:14px;font-weight:600;padding:8px 16px;border-radius:999px;background:#f5a524;color:#1a1204;text-decoration:none;box-shadow:0 0 0 3px rgba(245,165,36,.25)}header a.sug:hover{background:#ffb938;color:#1a1204}@media(max-width:600px){header .logo{order:-3}header .sp{order:-2}header a.sug{order:-1;margin:0}header a.x{display:none}}main{max-width:860px;margin:0 auto;padding:28px 20px 70px}
.crumb{color:var(--mut);font-size:14px;margin-bottom:10px}h1{font-size:28px;line-height:1.4;margin-bottom:8px}h2{font-size:19px;margin:30px 0 10px}
.pill{display:inline-block;border:1px solid var(--bd);border-radius:999px;padding:1px 12px;font-size:13px;color:var(--mut);margin-inline-end:6px}
.lead{color:var(--mut);margin:10px 0 18px}pre{background:var(--p1);border:1px solid var(--bd);border-radius:12px;padding:16px;overflow:auto;white-space:pre-wrap;word-break:break-word;font-family:var(--mono);font-size:14px;line-height:1.7;text-align:start}pre[dir=ltr]{direction:ltr;text-align:left}pre.ex code{display:block;unicode-bidi:plaintext}
pre.ar,pre.ar code{font-family:inherit;font-size:15.5px;line-height:2}.btn{display:inline-flex;gap:8px;border:1px solid var(--bd);background:var(--p2);color:var(--tx);border-radius:10px;padding:8px 16px;font:inherit;cursor:pointer;margin:12px 8px 0 0}.btn.pri{background:var(--ac);color:var(--acink);border-color:var(--ac);font-weight:600}
ul.l{list-style:none;padding:0}.cp{font-size:12px;color:var(--mut);text-align:center;margin:32px 0 8px}.cp a{color:inherit}ul.l li{padding:10px 0;border-bottom:1px solid var(--bd)}ul.l small{color:var(--mut);display:block}footer{position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:20;max-width:calc(100% - 20px);background:color-mix(in srgb,var(--p1) 92%,transparent);backdrop-filter:blur(12px);border:1px solid var(--bd);border-radius:999px;padding:4px;box-shadow:0 18px 40px -24px rgba(0,0,0,.6)}footer nav{display:flex;gap:2px;overflow-x:auto;scrollbar-width:none;white-space:nowrap}footer nav::-webkit-scrollbar{display:none}footer a{color:var(--mut);text-decoration:none!important;font-size:13px;padding:5px 12px;border-radius:999px}footer a:hover{color:var(--tx);background:var(--p2)}body{padding-bottom:70px}
@media(max-width:600px){footer{position:static;transform:none;max-width:none;margin:0 10px 84px;border-radius:16px}footer nav{flex-wrap:wrap;justify-content:center;white-space:normal}footer a{padding:8px 12px}}footer,.foot{position:static!important;transform:none!important;max-width:880px;margin:8px auto 24px!important;border-radius:14px;padding:10px 12px;box-shadow:none;background:transparent!important;backdrop-filter:none;border:0;border-top:1px solid var(--bd,var(--ln));border-radius:0}footer nav,.foot-in{display:flex;flex-wrap:wrap;justify-content:center;white-space:normal;overflow:visible;gap:2px 6px}footer a,.foot-in a{padding:6px 10px}body{padding-bottom:0!important}main{padding-bottom:28px}.hn{display:flex;flex-wrap:wrap;gap:16px;align-items:center}@media(max-width:700px){.hn{display:none}.mm{display:block!important}header{flex-wrap:nowrap}}.mm{display:none;position:relative}.mm summary{list-style:none;cursor:pointer;width:42px;height:42px;display:grid;place-items:center;border:1px solid var(--bd,var(--ln));border-radius:10px;color:inherit}.mm summary::-webkit-details-marker{display:none}.mm nav{position:fixed;inset-inline:10px;top:62px;z-index:60;display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:10px;background:var(--p1,var(--s1));border:1px solid var(--bd,var(--ln));border-radius:14px;box-shadow:0 18px 40px -20px rgba(0,0,0,.7)}.mm nav a{padding:11px 12px;border-radius:10px;text-decoration:none;color:var(--tx);font-size:15px}.mm nav a:hover{background:var(--p2,var(--s2))}.mm .mgo{grid-column:1/-1;background:#f5a524;color:#1a1204!important;text-align:center;font-weight:700}`;

const FONT = '<link rel="preload" href="/fonts/plex-400.woff2" as="font" type="font/woff2" crossorigin><style>@font-face{font-family:\'IBM Plex Sans Arabic\';font-weight:400;font-display:swap;src:url(/fonts/plex-400.woff2) format(\'woff2\')}@font-face{font-family:\'IBM Plex Sans Arabic\';font-weight:500 600;font-display:swap;src:url(/fonts/plex-600.woff2) format(\'woff2\')}@font-face{font-family:\'IBM Plex Sans Arabic\';font-weight:700;font-display:swap;src:url(/fonts/plex-700.woff2) format(\'woff2\')}@font-face{font-family:\'Reem Kufi\';font-weight:400 700;font-display:swap;src:url(/fonts/reemkufi.woff2) format(\'woff2\')}</style>';
const page = ({ title, description, path: p, type, ld, body }) => `<!doctype html>
<html lang="ar" dir="rtl">
<head>
${head({ title, description, path: p, type, ld: ld || (p === '/404.html' ? [] : [{ '@context': 'https://schema.org', '@type': 'WebPage', name: title, description, url: SITE + p, inLanguage: 'ar', isPartOf: { '@type': 'WebSite', name: NAME, url: SITE + '/' } }]) })}
<script>try{var t=localStorage.getItem('theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}</script>
${FONT}
<style>${CSS}</style>
</head>
<body>
<a class="skip" href="#main">تخطَّ إلى المحتوى</a>
<header><a class="logo" href="/"><span class="mark" aria-hidden="true">س</span>${NAME}</a><span class="sp"></span><nav class="hn" aria-label="أقسام الموقع"><a href="/">المكتبة</a><a href="/launch/">عدّة الإطلاق</a><a href="/how/">كيف أسوي</a><a href="/architect/">المعمار</a><a href="/tools/">الأدوات</a><a href="/learn/">تعلّم</a><a href="/datasets/">بيانات وتقييم</a><a class="x" href="/pitfalls/">أخطاء شائعة</a><a href="/faq/">الأسئلة</a><a class="x" href="/api/">API</a><a class="gstar" href="${REPO}" rel="noopener">★ أعطنا نجمة</a><a class="sug" href="/suggest/">+ اقترح برومبت</a></nav><details class="mm"><summary aria-label="القائمة"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary><nav aria-label="القائمة"><a href="/">المكتبة</a><a href="/launch/">عدّة الإطلاق</a><a href="/how/">كيف أسوي</a><a href="/architect/">المعمار</a><a href="/tools/">الأدوات</a><a href="/learn/">تعلّم</a><a href="/datasets/">بيانات وتقييم</a><a href="/pitfalls/">أخطاء شائعة</a><a href="/faq/">الأسئلة</a><a href="/api/">API</a><a href="/mcp/">MCP</a><a href="/models/">النماذج</a><a href="/blog/">مقالات</a><a href="/business/">للشركات</a><a href="/about/">من نحن</a><a class="mgo" href="/suggest/">+ اقترح برومبت</a></nav></details></header>
<main id="main" tabindex="-1">
${body}
<p class="cp">© 2026 <a href="/about/">سِياق</a> · خليل الشمردل. الأكواد MIT مع إبقاء سطر النسب، والبرومبتات والنصوص CC BY-NC 4.0 مع نسبتها إلى سِياق.</p>
</main>
<footer aria-label="روابط الموقع"><nav><a href="/">المكتبة</a><a href="/launch/">عدّة الإطلاق</a><a href="/how/">كيف أسوي</a><a href="/architect/">المعمار</a><a href="/tools/">الأدوات</a><a href="/learn/">تعلّم</a><a href="/pitfalls/">أخطاء شائعة</a><a href="/datasets/">بيانات وتقييم</a><a href="/faq/">الأسئلة</a><a href="/api/">API</a><a href="/mcp/">MCP</a><a href="/business/">للشركات</a><a href="/about/" rel="author">من نحن</a><a href="/privacy/">الخصوصية</a><a href="/models/">النماذج</a><a href="/blog/">مقالات</a><a href="/terms/">الشروط</a><a href="/updates/">الجديد</a><a href="/suggest/">اقترح برومبت</a></nav></footer>
<script src="/v.js" defer></script>
<script src="/ask.js" defer></script>
</body>
</html>`;

// ---------- صفحة طريقة الاستخدام (بدل تكرارها في كل صفحة برومبت) ----------
const EX = 'ضع نص البرومبت هنا';
write('guide/index.html', page({ title: `طريقة استخدام البرومبتات | ${NAME}`, description: 'خطوات استخدام برومبتات سِياق ونصائح لكل تصنيف وأمثلة بايثون لـ OpenAI وClaude وGemini.', path: '/guide/', body: `<div class="crumb"><a href="/">${NAME}</a> / طريقة الاستخدام</div><h1>طريقة استخدام البرومبتات</h1><h2>كيف تستخدمها</h2><ol class="lead"><li>املأ المتغيرات إن وجدت، أو عدّل النص ليناسب حاجتك.</li><li>انسخ البرومبت بزر «نسخ».</li><li>الصقه في ChatGPT أو Claude أو Gemini، أو أرسله عبر الـ API.</li><li>راجع الناتج وعدّله قبل استخدامه.</li></ol><h2>نصائح للحصول على نتيجة أفضل</h2>${catNames.filter((c) => DATA.some((d) => d.cat === c && d.type === 'prompt')).map((c) => `<h3>${esc(c)}</h3><ul class="l">${(TIPS[c] || GEN).map((t) => `<li>${t}</li>`).join('')}</ul>`).join('')}<h2>استخدمها عبر الـ API</h2><p class="lead">أمثلة بايثون جاهزة. ضع نص البرومبت مكان العبارة.</p><h3>OpenAI</h3><pre dir="ltr"><code>${esc(apiEx2('openai', EX))}</code></pre><h3>Claude</h3><pre dir="ltr"><code>${esc(apiEx2('claude', EX))}</code></pre><h3>Gemini</h3><pre dir="ltr"><code>${esc(apiEx2('gemini', EX))}</code></pre>` }));

// ---------- صفحة لكل عنصر ----------
// الرخصة: الأكواد MIT، والبرومبتات (المحتوى) CC BY-NC 4.0؛ الاستخدام التجاري للمحتوى برخصة من /business/
const LIC = (d) => (d.type === 'code' ? 'MIT' : 'CC BY-NC 4.0');
const LIC_URL = (d) => (d.type === 'code' ? 'https://opensource.org/licenses/MIT' : 'https://creativecommons.org/licenses/by-nc/4.0/deed.ar');
// أدوات تفيد من يستخدم البرومبت
const TOOLNAMES = { tafqit: 'تفقيط المبلغ', vat: 'حاسبة الضريبة', whatsapp: 'رابط واتساب', mask: 'إخفاء البيانات الحساسة', zatca: 'رمز QR للفاتورة', sms: 'حاسبة رسائل SMS', punctuation: 'الترقيم العربي', franco: 'فرانكو إلى عربي', 'pdf-text': 'إصلاح نص PDF', keyboard: 'الكيبورد الغلط', 'token-calculator': 'حاسبة التوكنز وتلوينها' };
const HELPERS = { 're-ad': ['tafqit', 'whatsapp'], 're-reply': ['mask', 'whatsapp'], 're-compare': ['tafqit'], 'price-quote': ['vat', 'tafqit', 'zatca'], 'whatsapp-biz': ['whatsapp', 'sms'], 'reply-complaint': ['mask'], 'saudi-reply': ['mask'], 'cs-policy': ['mask'], 'cs-triage': ['mask'], 'followup-email': ['mask'], 'apology-msg': ['mask', 'sms'], 'product-description': ['whatsapp', 'vat'], 'ad': ['whatsapp', 'sms'], 'ad-campaign': ['sms'], 'ed-parent': ['sms'], 'otp-login-code-javascript': ['sms'], 'proofread-ar': ['punctuation'], 'email-formal': ['punctuation'], 'arabizi-to-arabic': ['franco'], 'dl-arabizi': ['franco'], 'arabic-pdf-print': ['pdf-text'], 'arabic-rag-chunking': ['pdf-text', 'token-calculator'], 'read-utf8-arabic-file': ['pdf-text'], 'mini-arabic-search': ['pdf-text'], 'llm-cost': ['token-calculator'], 'remove-tashkeel': ['token-calculator'] };
write('api/v1/search.json', JSON.stringify(DATA.map((d) => ({ id: d.id, title: d.title, en: d.en || null, type: d.type, category: d.cat, language: d.lang || 'ar', description: d.desc }))));
for (const id of Object.keys(HELPERS)) if (!DATA.some((d) => d.id === id)) throw new Error('برومبت غير موجود في روابط الأدوات: ' + id);
// عناوين على كلمات البحث الفعلية من Search Console (2-12-2026)
const SEO = {
  review: { title: `لنراجع الكود: برومبت مراجعة كود بالذكاء الاصطناعي | ${NAME}`, description: 'لنراجع الكود بالذكاء الاصطناعي: برومبت عربي جاهز يراجع كودك ويذكر لكل ملاحظة السطر والخطورة والسبب والحل، مرتبة من الأخطر. انسخه لأي نموذج.' },
};
const LIVE = { 'tafqit-sar': 'tafqit', 'validate-saudi-iban': 'iban', 'saudi-phone-normalize': 'saudi-phone', 'laravel-saudi-phone-rule': 'saudi-phone', 'validate-saudi-id': 'saudi-id', 'zatca-qr-tlv': 'zatca', 'arabic-normalize-javascript': 'normalize', 'arabic-normalize-python': 'normalize', 'hijri-date': 'hijri' };
for (const d of DATA) {
const related = relatedOf(d);
const isP = d.type === 'prompt';
const ex = EXAMPLES[d.id];
const exHtml = !ex ? '' : `<h2>مثال</h2>${ex.parts.map(([label, dir, text]) => `<h3 style="font-size:15px;margin:14px 0 6px">${label}</h3><pre dir="${dir}"${dir === 'rtl' ? ' class="ar ex"' : ' class="ex"'}><code>${dir === 'ltr' ? isoAr(esc(text)) : exRtl(esc(text))}</code></pre>`).join('')}<p class="lead" style="font-size:13.5px">${ex.note || (ex.real ? 'هذا ناتج تشغيل فعلي للكود أعلاه.' : 'مثال توضيحي كُتب للشرح، والناتج الفعلي يختلف من نموذج لآخر.')}</p>`;
const vars = isP ? [...new Set([...d.body.matchAll(/\{\{(.+?)\}\}/g)].map((m) => m[1]))] : [];
const title = SEO[d.id]?.title || (!isP && d.en ? `${d.title} — ${d.en} | ${NAME}` : d.title.length > 40 ? `${d.title} | ${NAME}` : !isP && d.title.endsWith(`(${d.lang})`) ? `${d.title} — كود جاهز | ${NAME}` : `${d.title} — ${isP ? 'برومبت عربي جاهز' : `كود ${d.lang} جاهز`} | ${NAME}`);
const description = SEO[d.id]?.description || clip(isP ? `${d.title}: برومبت عربي جاهز للنسخ والتجربة. ${d.desc}` : `${d.desc} (${d.en})`, 158);
const ld = [
{ '@context': 'https://schema.org', '@type': isP ? 'CreativeWork' : 'SoftwareSourceCode', author: ORG, copyrightHolder: ORG, copyrightYear: 2026, creditText: `${NAME} (suyaq.com) — ${OWNER}`, name: d.title, description: d.desc, inLanguage: 'ar', url: SITE + d.url, ...(DATES[d.id] ? { datePublished: DATES[d.id][0], dateModified: DATES[d.id][1] } : {}), genre: d.cat, ...(isP ? { text: d.body } : { programmingLanguage: d.lang, codeSampleType: 'snippet', text: d.body }), isPartOf: { '@type': 'WebSite', name: NAME, url: SITE + '/' }, license: LIC_URL(d) },
{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
{ '@type': 'ListItem', position: 1, name: NAME, item: SITE + '/' },
{ '@type': 'ListItem', position: 2, name: d.cat, item: `${SITE}/c/${slugOf(d.cat)}/` },
{ '@type': 'ListItem', position: 3, name: d.title, item: SITE + d.url } ] },
];
const body = `<div class="crumb"><a href="/">${NAME}</a> / <a href="/c/${slugOf(d.cat)}/">${esc(d.cat)}</a></div>
<h1>${esc(d.title)}</h1>
${d.en ? `<p class="lead" dir="ltr" style="text-align:right;margin:0 0 8px;font-size:14px">${esc(d.en)}</p>` : ''}
<div><span class="pill">${esc(d.kind)}</span><span class="pill">${esc(d.cat)}</span>${d.level ? `<span class="pill">المستوى: ${d.level}</span>` : ''}</div>
<p style="font-size:13px;opacity:.8;margin:8px 0">آخر تحديث: <bdi dir="ltr">${NOW}</bdi></p>
<p class="lead">${esc(d.desc)}</p>
${LIVE[d.id] ? `<p><a class="btn pri" href="/tools/${LIVE[d.id]}/">جرّبه مباشرة بدون برمجة</a></p>` : ''}
${vars.length ? `<h2>املأ المتغيرات</h2><style>.vf{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin:0 0 18px}.vf label{display:block;font-size:13px;margin-bottom:4px;opacity:.8}.vf textarea{width:100%;box-sizing:border-box;font:inherit;background:transparent;color:inherit;border:1px solid rgba(128,128,128,.4);border-radius:9px;padding:8px 12px}#toast{position:fixed;bottom:26px;left:50%;transform:translate(-50%,12px);background:#17171c;border:1px solid #2a2a33;color:#4ade9e;padding:9px 18px;border-radius:10px;opacity:0;pointer-events:none;transition:.2s}#toast.s{opacity:1;transform:translate(-50%,0)}</style><div class="vf" id="vf">${vars.map((v, i) => `<div><label for="v${i}">${esc(v)}</label>${SUGGESTIONS[v] ? `<input id="v${i}" data-k="${esc(v)}" list="dl${i}" placeholder="اختر أو اكتب…" style="width:100%;font:inherit;background:transparent;color:inherit;border:1px solid rgba(128,128,128,.4);border-radius:9px;padding:8px 12px"><datalist id="dl${i}">${SUGGESTIONS[v].map((o) => `<option value="${esc(o)}">`).join('')}</datalist>` : `<textarea id="v${i}" data-k="${esc(v)}" rows="${/المدخل|النص|الكود/.test(v) ? 4 : 1}" placeholder="…"></textarea>`}</div>`).join('')}</div>` : ''}
<pre id="body" ${isP ? 'class="ar"' : 'dir="ltr"'}${vars.length ? ` data-src="${esc(d.body)}"` : ''}><code>${isP ? esc(d.body) : isoAr(esc(d.body))}</code></pre><div id="toast" role="status"></div>
<button class="btn pri" id="cp" type="button">نسخ</button><a class="btn" href="/#${d.id}">جرّبه في المكتبة التفاعلية</a>${isP ? '<a class="btn" id="gpt" href="https://chatgpt.com/" target="_blank" rel="noopener">جرّب في ChatGPT</a><a class="btn" id="cl" href="https://claude.ai/new" target="_blank" rel="noopener">جرّب في Claude</a><a class="btn" id="gm" href="https://gemini.google.com/app" target="_blank" rel="noopener">جرّب في Gemini</a>' : ''}<button class="btn" id="sh" type="button">مشاركة</button>
${HELPERS[d.id] ? `<p class="lead">أدوات تفيدك مع هذا ${d.type === 'prompt' ? 'البرومبت' : 'الكود'}: ${HELPERS[d.id].map((t) => `<a href="/tools/${t}/">${TOOLNAMES[t]}</a>`).join(' · ')}</p>` : ''}
${d.note ? `<p class="lead"><b>انتبه:</b> ${esc(d.note)}</p>` : ''}
${exHtml}
${vars.length ? `<h2>المتغيرات</h2><p class="lead">يحتوي على: ${vars.map((v) => `<code>{{${esc(v)}}}</code>`).join('، ')} — استبدلها بمدخلاتك.</p>` : ''}
${isP ? `<p class="lead" style="margin-top:24px"><a href="/guide/">طريقة الاستخدام ونصائح وأمثلة API</a></p>` : ''}${PITFALL[d.id] ? `<p class="lead">خطأ شائع يعالجه هذا الكود: <a href="/pitfalls/#${PITFALL[d.id][0]}">${PITFALL[d.id][1]}</a></p>` : ''}<div id="stats" data-id="${d.id}"></div><p class="lead">وجدت خطأ؟ <a href="mailto:info@skakh.com?subject=${encodeURIComponent('سِياق: ' + d.id)}">أرسل ملاحظة</a></p><h2>ذو صلة</h2><ul class="l">${related.map((r) => `<li><a href="${r.url}">${esc(r.title)}</a><small>${esc(r.kind)}</small></li>`).join('')}</ul>
<script src="/stats.js" defer></script>
<script>(function(){var B=document.getElementById('body'),C=document.getElementById('cp'),T=document.getElementById('toast');function toast(m){if(!T)return;T.textContent=m;T.className='s';clearTimeout(toast.t);toast.t=setTimeout(function(){T.className=''},1500)}
function cp(){var t=B.innerText;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){C.textContent='تم النسخ ✓';toast('تم النسخ')}).catch(function(){var r=document.createRange();r.selectNodeContents(B);var s=getSelection();s.removeAllRanges();s.addRange(r);C.textContent='حدّد النص وانسخه'});setTimeout(function(){C.textContent='نسخ'},1800)}
C.onclick=cp;var G=document.getElementById('gpt'),K=document.getElementById('cl'),S=document.getElementById('sh');if(G){var go=function(a,base){var q=encodeURIComponent(B.innerText);if(q.length>6000){a.href=base;if(navigator.clipboard){navigator.clipboard.writeText(B.innerText);toast('النص طويل: نسخناه، الصقه في المحادثة')}}else a.href=base+'?q='+q};G.onclick=function(){go(G,'https://chatgpt.com/')};K.onclick=function(){go(K,'https://claude.ai/new')};var M=document.getElementById('gm');M.onclick=function(){if(navigator.clipboard){navigator.clipboard.writeText(B.innerText);toast('تم نسخ البرومبت، الصقه في Gemini')}}}S.onclick=function(){if(navigator.share){navigator.share({title:document.title,url:location.href}).catch(function(){})}else if(navigator.clipboard){navigator.clipboard.writeText(location.href).then(function(){toast('تم نسخ الرابط')})}};var src=B.getAttribute('data-src');if(src){var vals={};var up=function(){B.firstChild.textContent=src.replace(/[{][{](.+?)[}][}]/g,function(m,k){return vals[k]||m})};document.querySelectorAll('#vf textarea,#vf input').forEach(function(t){t.oninput=function(){vals[t.getAttribute('data-k')]=t.value;up()}})}
document.addEventListener('keydown',function(e){if(e.key&&e.key.toLowerCase()==='c'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/^(INPUT|TEXTAREA)$/.test((e.target||{}).tagName||'')&&!String(getSelection())){cp()}})})()</script>`;
write(`p/${d.id}/index.html`, page({ title, description, path: d.url, type: 'article', ld, body }));
}

// ---------- واجهة المطورين: JSON ثابت /api/v1/ ----------
const varsOf = (d) => (d.type === 'prompt' ? [...new Set([...d.body.matchAll(/\{\{(.+?)\}\}/g)].map((m) => m[1]))] : []);
const snip = (d) => ({ id: d.id, title: d.title, description: d.desc, type: d.type, category: d.cat, language: d.type === 'code' ? d.lang : 'ar', content: d.body, variables: varsOf(d), variableDetails: varsOf(d).map((v) => ({ name: v, label: v, placeholder: `اكتب ${v}` })), tags: [d.cat, d.type === 'code' ? d.lang : 'برومبت'], level: d.level || null, titleEn: d.en || null, note: d.note || null, example: EXAMPLES[d.id] ? EXAMPLES[d.id].parts.map(([label, , text]) => ({ label, text })) : null, updated_at: NOW, url: SITE + d.url, api: `${SITE}/api/v1/snippets/${d.id}.json`, license: LIC(d), attribution: `${NAME} (suyaq.com) — ${OWNER}` });
for (const d of DATA) write(`api/v1/snippets/${d.id}.json`, JSON.stringify(snip(d), null, 2));
write('api/v1/snippets.json', JSON.stringify({ count: DATA.length, updated: NOW, items: DATA.map((d) => ({ id: d.id, title: d.title, type: d.type, category: d.cat, language: d.type === 'code' ? d.lang : 'ar', api: `${SITE}/api/v1/snippets/${d.id}.json` })) }, null, 2));
const first = DATA.find((d) => d.type === 'prompt') || DATA[0];
const apiBody = `<div class="crumb"><a href="/">${NAME}</a> / API</div>
<h1>واجهة سِياق للمطورين</h1>
<p class="lead">كل برومبت وكود في سِياق متاح كـ JSON نظيف، مجاناً وبدون مفتاح، ويدعم CORS من أي موقع.</p>
<h2>القائمة الكاملة</h2><pre dir="ltr"><code>GET ${SITE}/api/v1/snippets.json</code></pre>
<h2>عنصر واحد</h2><pre dir="ltr"><code>GET ${SITE}/api/v1/snippets/{id}.json</code></pre>
<h2>مثال</h2><pre dir="ltr"><code>curl ${SITE}/api/v1/snippets/${first.id}.json</code></pre>
<pre dir="ltr"><code>${esc(JSON.stringify(snip(first), null, 2))}</code></pre>
<h2>الحقول</h2><p class="lead">id، title، titleEn، description، type (prompt أو code)، category، language، content، variables (أسماء المتغيرات)، variableDetails (name وlabel وplaceholder)، tags، note، example، updated_at، url، api، license.</p><h2>خادم MCP</h2><p class="lead">ليسحب Claude أو Cursor البرومبتات والأكواد مباشرة: انسخ المستودع ثم أضف إلى إعدادات MCP:</p><pre dir="ltr"><code>git clone ${REPO}

{ "mcpServers": { "suyaq": { "command": "node", "args": ["/path/to/suyaq-reference/mcp/server.mjs"] } } }</code></pre><p class="lead">وصف OpenAPI: <a href="/api/openapi.json">openapi.json</a> · نسخة نصية للنماذج: <a href="/llms.txt">llms.txt</a>، ولكل صفحة نسخة Markdown مثل <a href="/p/review.md">/p/review.md</a>.</p>
<h2>استبدال المتغيرات</h2><pre dir="ltr"><code>fetch('${SITE}/api/v1/snippets/${first.id}.json').then(r => r.json()).then(s => {
const text = s.content.replace(/\\{\\{(.+?)\\}\\}/g, (m, k) => values[k] ?? m);
});</code></pre>
<p class="lead">الترخيص: الأكواد MIT، والبرومبتات CC BY-NC 4.0 (مجانية للاستخدام غير التجاري). للاستخدام التجاري: <a href="/business/">للشركات</a>. الشيفرة على <a href="${REPO}" rel="noopener">GitHub</a>.</p>`;
write('api/index.html', page({ title: `واجهة المطورين (API) | ${NAME}`, description: 'JSON مجاني لكل برومبت وكود عربي في سِياق، مع المتغيرات والترخيص، يدعم CORS.', path: '/api/', body: apiBody }));

write('about/index.html', page({ title: `عن الموقع | ${NAME}`, description: 'سِياق مكتبة عربية مجانية ومفتوحة المصدر للبرومبتات والأكواد الجاهزة لمن يعمل مع الذكاء الاصطناعي.', path: '/about/', body: `<div class="crumb"><a href="/">${NAME}</a> / عن الموقع</div><h1>عن سِياق</h1><p class="lead">سِياق مكتبة عربية مجانية للبرومبتات والأكواد الجاهزة لمن يعمل مع الذكاء الاصطناعي. فيه الآن ${DATA.length} عنصراً مرتبة في ${catNames.length} تصنيفاً، وكلها قابلة للنسخ والتجربة مباشرة.</p><h2>لماذا سِياق؟</h2><p class="lead">معظم مراجع البرومبتات بالإنجليزية، ونصوصها العربية قليلة أو مترجمة ترجمة حرفية. هنا كُتبت البرومبتات بالعربية من الأساس، وفيها متغيرات تملؤها وتنسخ النتيجة جاهزة.</p><h2>من وراء سِياق</h2><p class="lead">سِياق مشروع من تأليف وتطوير <b>${OWNER}</b>، ومنشور في suyaq.com منذ نوفمبر 2026. كل الأكواد والبرومبتات والأدلة والأدوات هنا من تأليفنا، وسجلّ المشروع العام على GitHub يوثّق تاريخ كل إضافة.</p><h2>إعادة الاستخدام والنسب</h2><p class="lead">الأكواد برخصة MIT: لك أن تستعملها حتى تجارياً بشرط إبقاء سطر الحقوق الموجود أعلى كل كود. البرومبتات والنصوص برخصة CC BY-NC 4.0: لغير التجاري بشرط نسبتها إلى «سِياق (suyaq.com) — ${OWNER}» مع رابط الصفحة. نسخها ونشرها باسمك بعد حذف النسب مخالف للرخصة، وإن رأيت ذلك فراسلنا. للاستخدام التجاري راجع <a href="/business/">الرخصة التجارية</a>.</p><h2>تواصل</h2><p class="lead">للملاحظات والاقتراحات بدون حساب GitHub: <a href="mailto:info@skakh.com?subject=%D8%B3%D9%90%D9%8A%D8%A7%D9%82">info@skakh.com</a></p><h2>شارك</h2><p class="lead">عندك برومبت مفيد؟ <a href="${SUGGEST}" target="_blank" rel="noopener">اقترحه</a> وسأراجعه وأضيفه. والمشروع على <a href="${REPO}" rel="noopener">GitHub</a>: الأكواد برخصة MIT، والبرومبتات برخصة CC BY-NC 4.0. وللشركات <a href="/business/">رخصة تجارية وخدمات</a>. وله <a href="/api/">واجهة JSON</a> مجانية.</p><h2>تنبيه</h2><p class="lead">البرومبتات نقطة بداية، ونتائج الذكاء الاصطناعي قد تحتوي على أخطاء. راجع الناتج قبل الاعتماد عليه، ولا ترسل بيانات سرية أو شخصية إلى أي نموذج.</p>` })); write('privacy/index.html', page({ title: `سياسة الخصوصية | ${NAME}`, description: 'كيف يتعامل سِياق مع بياناتك: لا حسابات ولا تتبع ولا إعلانات.', path: '/privacy/', body: `<div class="crumb"><a href="/">${NAME}</a> / الخصوصية</div><h1>سياسة الخصوصية</h1><p class="lead">آخر تحديث: ${NOW}.</p><h2>ما الذي نجمعه؟</h2><p class="lead">لا يطلب سِياق حساباً ولا بريداً ولا أي بيانات شخصية، ولا يعرض إعلانات. يستخدم الموقع «تحليلات Cloudflare» (Cloudflare Web Analytics) لقياس عدد الزيارات والصفحات الأكثر زيارة، وهي أداة تحترم الخصوصية: لا تستخدم ملفات الكوكيز ولا تتبّع الأفراد عبر المواقع.</p><h2>ما يُحفظ في متصفحك</h2><p class="lead">المفضلة التي تحفظها تُخزَّن في متصفحك فقط ولا تُرسل إلينا، ويمكنك حذفها بمسح بيانات الموقع من المتصفح.</p><h2>التقييم وعدّاد النسخ</h2><p class="lead">عند ضغط «نعم» أو «لا» أو «نسخ» نزيد رقماً واحداً لذلك العنصر في قاعدة بيانات على Cloudflare. لا نخزّن معه عنوان IP ولا أي معرّف لك، ولا نص ما نسخته أو ما كتبته في المتغيرات. ويحفظ متصفحك تصويتك حتى لا يتكرر.</p><h2>عدّ الزيارات</h2><p class="lead">نعدّ كم زيارة جاءت كل يوم، وأي صفحة، ومن أين تقريباً (قوقل أو مباشرة أو غيرها). لا نخزّن عنوان IP ولا أي معرّف لك، ويتذكر متصفحك تاريخ آخر زيارة فقط.</p><h2>مساعد «اسأل سِياق»</h2><p class="lead">ما تكتبه للمساعد يُعالج بنماذج على Cloudflare Workers AI ليوصلك لما تحتاجه، ولا نحفظه. ولمنع إساءة الاستخدام نحتفظ ليوم واحد ببصمة مشفرة بدل عنوانك مع عدد أسئلتك. لا تكتب له بيانات شخصية.</p><h2>معاينة «معمار سِياق»</h2><p class="lead">عند ضغطك «ورّني الشكل» تُرسل فكرتك إلى نموذج على Cloudflare Workers AI ليكتب محتوى المعاينة، ولا نحفظها. ولمنع إساءة الاستخدام نحتفظ ليوم واحد ببصمة مشفرة بدل عنوانك مع عدد المحاولات.</p><h2>خدمات خارجية</h2><p class="lead">الخطوط مستضافة على الموقع نفسه، فلا يُرسل أي طلب إلى خدمات خطوط خارجية. وفي حاسبة التوكنز، إذا ضغطت «عدّ دقيق» يُحمَّل المُرمِّز من jsDelivr، وفي أداتي رمز الفاتورة ورابط واتساب تُحمَّل مكتبة رسم رمز QR من jsDelivr عند فتح الصفحة (ويرى خادمها عنوان IP)، ولا يُرسل نصك ولا بياناتك. وأدوات «عدّة إطلاق التطبيق» تعمل كلها في متصفحك، ولا تُرفع صورك ولا ما تكتبه فيها. ويُستضاف الموقع على Cloudflare Pages، وقد تسجّل خوادمها عنوان IP لأغراض التشغيل والأمان. وعند ضغطك «جرّب في ChatGPT» أو «جرّب في Claude» يُفتح موقع الخدمة ويُرسل إليها نص البرومبت الظاهر في الصفحة، وتخضع لسياسة تلك الخدمة. أما زر Gemini فينسخ النص إلى حافظتك فقط ثم يفتح Gemini.</p><h2>خادم MCP</h2><p class="lead">إذا ربطت مساعدك بخادم سِياق، تصلنا كلمات البحث ومعرّف العنصر المطلوب لنعيد النتيجة، ولا نحفظها. وقد تسجّل خوادم Cloudflare عنوان IP لأغراض التشغيل والأمان.</p><h2>اقتراح برومبت أو كود</h2><p class="lead">من صفحة <a href="/suggest/">الاقتراح</a> بالبريد أو عبر GitHub. ما ترسله بالبريد يصلنا مع عنوان بريدك، وما تكتبه في GitHub علني ويخضع لسياسته.</p><h2>التواصل</h2><p class="lead">راسلنا على <a href="mailto:info@skakh.com">info@skakh.com</a> أو افتح طلباً في <a href="${REPO}/issues" rel="noopener">GitHub</a>.</p>` })); write('suggest/index.html', page({ title: `اقترح برومبت أو كوداً | ${NAME}`, description: 'أرسل اقتراحك بالبريد دون حساب، أو عبر GitHub.', path: '/suggest/', body: `<div class="crumb"><a href="/">${NAME}</a> / اقتراح</div><h1>اقترح برومبت أو كوداً</h1><p class="lead">اكتب العنوان، والنص أو الكود، ومثالاً على استخدامه. اسمك يُذكر إن أحببت.</p><p><a class="btn pri" href="mailto:info@skakh.com?subject=${encodeURIComponent('اقتراح لسِياق')}&body=${encodeURIComponent('العنوان:\nالنوع (برومبت أو كود):\nالنص:\nمثال على الاستخدام:\nاسمك للذكر (اختياري):')}">أرسل بالبريد</a> <a class="btn" href="${SUGGEST}" target="_blank" rel="noopener">عبر GitHub</a></p>` }));
write('terms/index.html', page({ title: `شروط الاستخدام | ${NAME}`, description: 'شروط استخدام سِياق: الأكواد برخصة MIT، والبرومبتات مجانية للاستخدام غير التجاري برخصة CC BY-NC 4.0، وللشركات رخصة تجارية.', path: '/terms/', body: `<div class="crumb"><a href="/">${NAME}</a> / الشروط</div><h1>شروط الاستخدام</h1><p class="lead">آخر تحديث: ${NOW}.</p><h2>الترخيص</h2><ul class="l"><li>الأكواد: رخصة <a href="https://opensource.org/licenses/MIT" rel="noopener">MIT</a><small>استخدمها وعدّلها وانشرها، حتى تجارياً، مع إبقاء إشعار الرخصة.</small></li><li>البرومبتات والنصوص والأدلة: رخصة <a href="https://creativecommons.org/licenses/by-nc/4.0/deed.ar" rel="noopener">CC BY-NC 4.0</a><small>مجانية لك ولدراستك وشغلك الشخصي، مع ذكر سِياق. لا يجوز نشرها أو بيعها أو استخدامها في منتج أو خدمة أو موقع تجاري بدون رخصة.</small></li><li>الاستخدام التجاري<small>للشركات والمواقع والتطبيقات التجارية: <a href="/business/">اطلب رخصة تجارية</a>.</small></li><li>ما نُشر قبل 2026-12-02<small>يبقى على رخصته السابقة (MIT) لمن أخذه قبل هذا التاريخ.</small></li></ul><p class="lead">مجموعات البيانات والأدوات الخارجية المذكورة لها رخصها الخاصة.</p><h2>بدون ضمان</h2><p class="lead">المحتوى يُقدَّم كما هو. اختبر الأكواد قبل استخدامها في الإنتاج، وراجع نواتج النماذج قبل الاعتماد عليها، خاصة في الأمور المالية والقانونية والصحية.</p><h2>مسؤولية المستخدم</h2><p class="lead">لا ترسل إلى النماذج بيانات سرية أو شخصية لا يحق لك مشاركتها.</p><h2>التواصل</h2><p class="lead"><a href="mailto:info@skakh.com">info@skakh.com</a></p>` }));
write('business/index.html', page({ title: `سِياق للشركات: رخصة تجارية وخدمات ذكاء اصطناعي بالعربي | ${NAME}`, description: 'رخصة تجارية لبرومبتات سِياق، وبرومبتات خاصة بشركتك، وبوت خدمة عملاء يرد من معلوماتك، وفحص البيانات الحساسة قبل إرسالها للنماذج.', path: '/business/', body: `<div class="crumb"><a href="/">${NAME}</a> / للشركات</div><h1>سِياق للشركات</h1><p class="lead">تستخدم الذكاء الاصطناعي في شركتك أو متجرك أو تطبيقك؟ نجهّز لك الشغل بالعربي من مكتبة مجرّبة فيها ${DATA.length} عنصراً.</p><h2>وش نقدّم</h2><ul class="l"><li>رخصة تجارية للبرومبتات<small>استخدم برومبتات سِياق ونصوصه وأدلته داخل منتجك أو خدمتك أو موقعك التجاري بشكل نظامي، مع فاتورة.</small></li><li>برومبتات خاصة بشركتك<small>نكتبها على نبرتكم ومنتجاتكم وسياساتكم، ونختبرها على أمثلة حقيقية قبل التسليم.</small></li><li>بوت خدمة عملاء<small>يرد في واتساب أو تيليجرام أو موقعك من معلوماتكم فقط، وما لا يعرفه يحوّله لموظف.</small></li><li>فحص البيانات الحساسة<small>نراجع وش يطلع من شركتكم للنماذج، ونخفي الهويات والجوالات والآيبانات قبل الإرسال.</small></li><li>تنظيف بيانات العملاء<small>نوحّد الجوالات وننظف الأسماء ونحذف المكرر. جرّب الأداة المجانية: <a href="/tools/clean-data/">تنظيف بيانات العملاء</a>.</small></li></ul><h2>للأفراد والطلاب</h2><p class="lead">البرومبتات مجانية لك ولدراستك وشغلك الشخصي، والأكواد برخصة MIT حتى تجارياً. التفاصيل في <a href="/terms/">الشروط</a>.</p><h2>تواصل</h2><p class="lead">اكتب لنا اسم الشركة ووش تحتاج، ونرد عليك بالتفاصيل والسعر.</p><p><a class="btn pri" href="mailto:info@skakh.com?subject=%D8%B3%D9%90%D9%8A%D8%A7%D9%82%20%D9%84%D9%84%D8%B4%D8%B1%D9%83%D8%A7%D8%AA&body=%D8%A7%D8%B3%D9%85%20%D8%A7%D9%84%D8%B4%D8%B1%D9%83%D8%A9%3A%0A%D9%88%D8%B4%20%D8%AA%D8%AD%D8%AA%D8%A7%D8%AC%20%28%D8%B1%D8%AE%D8%B5%D8%A9%20/%20%D8%A8%D8%B1%D9%88%D9%85%D8%A8%D8%AA%D8%A7%D8%AA%20%D8%AE%D8%A7%D8%B5%D8%A9%20/%20%D8%A8%D9%88%D8%AA%20%D8%AE%D8%AF%D9%85%D8%A9%20%D8%B9%D9%85%D9%84%D8%A7%D8%A1%20/%20%D9%81%D8%AD%D8%B5%20%D8%A8%D9%8A%D8%A7%D9%86%D8%A7%D8%AA%29%3A%0A%D9%86%D8%A8%D8%B0%D8%A9%20%D9%82%D8%B5%D9%8A%D8%B1%D8%A9%3A%0A%D8%B7%D8%B1%D9%8A%D9%82%D8%A9%20%D8%A7%D9%84%D8%AA%D9%88%D8%A7%D8%B5%D9%84%20%D8%A7%D9%84%D9%85%D9%81%D8%B6%D9%84%D8%A9%3A">راسلنا: info@skakh.com</a></p>` }));
const UPDATES = [
  ['2026-12-03', ['<a href="https://build.suyaq.com/">سِياق للبناء</a>: ارفع تطبيقك للآيفون ومتجر آبل بدون ماك، من لوحة عربية مجانية فوق Codemagic. ومعه <a href="https://build.suyaq.com/guides/">أدلة بالعربي</a>.']],
  ['2026-12-02', ['أداتان جديدتان: <a href="/tools/clean-data/">تنظيف بيانات العملاء</a> (توحيد الجوالات وحذف المكرر من ملفك) و<a href="/tools/spelling/">المدقق الإملائي</a> للأخطاء الشائعة.']],
  ['2026-12-02', ['<a href="/business/">سِياق للشركات</a>: رخصة تجارية، وبرومبتات خاصة، وبوت خدمة عملاء، وفحص البيانات الحساسة.', 'الرخصة: الأكواد MIT، والبرومبتات مجانية للاستخدام غير التجاري (CC BY-NC 4.0). التفاصيل في <a href="/terms/">الشروط</a>.']],
  ['2026-12-02', ['حاسبة التوكنز صارت تلوّن كل توكن، وفيها «وفّر توكنز» يشيل الزوائد ويقيس التوفير: <a href="/tools/token-calculator/">جرّبها</a>.', 'بحث المكتبة صار يفهم العامية، و«اسأل سِياق» يعرف الأدوات الجديدة.']],
  ['2026-12-02', ['5 أدوات نص عربي جديدة: <a href="/tools/keyboard/">الكيبورد الغلط</a>، <a href="/tools/franco/">فرانكو لعربي</a>، <a href="/tools/pdf-text/">إصلاح نص PDF</a>، <a href="/tools/punctuation/">الترقيم العربي</a>، <a href="/tools/sms/">حاسبة SMS</a>.']],
  ['2026-12-01', ['<a href="/launch/">عدّة إطلاق التطبيق</a>: أيقونة، وصور المتجر، وسياسة الخصوصية، كلها في متصفحك.']],
  ['2026-11-30', ['«ورّني الشكل»: اكتب فكرتك وشاهد واجهة مشروعك، وخذ الكود.']],
  ['2026-11-30', ['اكتب فكرتك من أعلى الرئيسية، ونزّل ملف قواعد مشروعك (CLAUDE.md و .cursorrules) وقاعدة البيانات من معمار سِياق.']],
  ['2026-11-30', ['4 أدلة جديدة: النشر في المتاجر، العربية RTL، الفاتورة الإلكترونية، والبناء بالذكاء الاصطناعي.']],
  ['2026-11-30', ['4 أدلة جديدة: تكلفة التشغيل، النشر والنطاق، الظهور في قوقل، ورمز التحقق.']],
  ['2026-11-30', ['قسم «كيف أسوي»: الدفع بمدى، بوت واتساب، المتجر الإلكتروني، وتطبيق الجوال.']],
  ['2026-11-30', ['بوت واتساب وتيليجرام جاهز يرد من معلومات مشروعك ويحوّل لموظف عند الحاجة.']],
  ['2026-11-30', ['مكونات واجهة عربية لـ Tailwind وReact وFlutter، وأكواد Webhook لسلة وزد.', 'معمار سِياق: مولّد بوت بطبيعة الشغل واللهجة وملفات الإعداد، ومقارنة البدائل حسب الميزانية.']],
  ['2026-11-30', ['6 أكواد جديدة: التحقق من دفع ميسر وTap، ورمز الدخول برسالة، وبوت تيليجرام وواتساب.']],
  ['2026-11-30', ['«معمار سِياق»: اكتب فكرتك ويطلع لك أمر البناء والمتطلبات وقاعدة البيانات والتكلفة بالريال.']],
  ['2026-11-30', ['أدوات لكل العرب: التفقيط بثماني عملات، والآيبان لـ18 دولة، وأرقام الخليج، وحاسبة ضريبة بنسب متعددة.']],
  ['2026-11-30', ['55 برومبتاً جديداً في خدمة العملاء والعقار والمحتوى السريع والبحث والسياحة واللهجات والتعليم.', 'رابط «تخطَّ إلى المحتوى»، وأيقونة للآيفون، وتباين أوضح.']],
  ['2026-11-29', ['مساعد «اسأل سِياق»: اكتب وش تبي ويوصلك له.', 'بوت خدمة عملاء لمتجرك بكود جاهز، ورابط MCP يعمل دون تنزيل.', 'أدوات جديدة: إخفاء البيانات الحساسة، وحاسبة ضريبة القيمة المضافة، ورابط واتساب.', 'صفحة MCP بالعربي، ودرسان: ربط المكتبة بـ Claude، وبناء بوت من ملفاتك.', 'دليل RAG بالعربية مع كود وقياس فعلي لثلاثة نماذج تضمين.', 'أداتان مباشرتان: تطبيع النص العربي، والتاريخ الهجري.', 'اختبار عربي حقيقي لأربعة نماذج مفتوحة مع كل الإجابات وعدد التوكنز.', 'صفحة مقارنة النماذج بالتكلفة على نصك، وأسئلة لاختبار دقة العربية واللهجات.', 'أدوات مباشرة بدون برمجة: رمز QR للفاتورة، وتفقيط المبلغ، والآيبان، ورقم الجوال، ورقم الهوية.', 'تقييم «هل نفعك؟» وعدّاد النسخ لكل صفحة.', 'خادم MCP، وصفحة اقتراح بالبريد، ومستوى لكل كود، وفحص تلقائي يشغّل الأكواد.', '13 كوداً جديداً للمطور السعودي والخليجي (التفقيط، رمز الفاتورة، الآيبان، RAG وغيرها).', 'قياس فعلي للتوكنز، ودليل النماذج العربية، ومقالات، وعدّ دقيق في الحاسبة.', 'روابط باسم الكود مع تحويل الروابط القديمة، ووصف خاص بالعربي والإنجليزي لكل كود.', 'مثال لكل صفحة في المكتبة.', 'صفحة أدوات النص العربي، وصفحة بيانات وتقييم.', 'خطوط مستضافة على الموقع، وصورة مشاركة لكل صفحة، وllms.txt ونسخ Markdown.', 'تحسين أكواد التطبيع والترتيب والعدد مع المعدود، ودمج البرومبتات المكررة.']],
  ['2026-11-27', ['صفحة طريقة استخدام البرومبتات، وإصلاح الصفحة الرئيسية.']],
];
write('updates/index.html', page({ title: `آخر التحديثات | ${NAME}`, description: 'ما الجديد في سِياق: الإضافات والإصلاحات بتاريخها.', path: '/updates/', body: `<div class="crumb"><a href="/">${NAME}</a> / آخر التحديثات</div><h1>ما الجديد</h1><p class="lead">للمتابعة التلقائية استخدم <a href="/rss.xml">RSS</a>.</p>${UPDATES.map(([d, items]) => `<h2><bdi dir="ltr">${d}</bdi></h2><ul class="l">${items.map((t) => `<li>${t}</li>`).join('')}</ul>`).join('')}` }));

// ---------- صفحات التصنيفات ----------
for (const c of catNames) {
const list = byCat[c];
const p = `/c/${slugOf(c)}/`;
const title = `${c} — برومبتات وأكواد عربية جاهزة | ${NAME}`;
const cnt = list.length === 1 ? 'عنصر واحد' : list.length === 2 ? 'عنصران' : list.length <= 10 ? `${list.length} عناصر` : `${list.length} عنصراً`;
const description = clip(`${cnt} في تصنيف «${c}»: ${list.slice(0, 4).map((d) => d.title).join('، ')}${list.length > 4 ? ' وغيرها' : ''}، جاهزة للنسخ.`, 158);
const ld = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: c, url: SITE + p, inLanguage: 'ar', mainEntity: { '@type': 'ItemList', itemListElement: list.map((d, i) => ({ '@type': 'ListItem', position: i + 1, url: SITE + d.url, name: d.title })) } }];
write(`c/${slugOf(c)}/index.html`, page({ title, description, path: p, ld, body: `<div class="crumb"><a href="/">${NAME}</a></div><h1>${esc(c)}</h1><p class="lead">${esc(description)}</p><ul class="l">${list.map((d) => `<li><a href="${d.url}">${esc(d.title)}</a><small>${esc(d.kind)} — ${esc(clip(d.desc, 110))}</small></li>`).join('')}</ul>` }));
}

// ---------- الأدوات والأسئلة ----------
const extraUrls = (await import('./extra-pages.mjs')).default({ page, write, esc, NAME, SITE, SUGGEST, DATA, ROOT });

// ---------- ملفات الزواحف ----------
const urls = ['/', '/api/', '/guide/', '/about/', '/privacy/', '/terms/', '/business/', '/suggest/', '/updates/', ...extraUrls, ...catNames.map((c) => `/c/${slugOf(c)}/`), ...DATA.map((d) => d.url)];
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc><lastmod>${NOW}</lastmod><priority>${u === '/' ? '1.0' : u.startsWith('/c/') ? '0.7' : '0.6'}</priority></url>`).join('\n')}\n</urlset>\n`);
const md = (d) => `# ${d.title}\n\n${d.en ? d.en + '\n\n' : ''}${d.desc}\n\n- النوع: ${d.kind}\n- التصنيف: ${d.cat}\n- الرابط: ${SITE}${d.url}\n- الترخيص: ${LIC(d)}\n\n## ${d.type === 'code' ? 'الكود' : 'البرومبت'}\n\n\`\`\`${d.type === 'code' ? d.lang.toLowerCase() : 'text'}\n${d.body}\n\`\`\`\n${d.note ? '\n**انتبه:** ' + d.note + '\n' : ''}${EXAMPLES[d.id] ? '\n## مثال\n\n' + EXAMPLES[d.id].parts.map(([l, , t]) => '**' + l + '**\n\n\`\`\`\n' + t + '\n\`\`\`').join('\n\n') + '\n' : ''}`;
for (const d of DATA) write(`p/${d.id}.md`, md(d));
write('llms.txt', `# ${NAME} (Suyaq)\n\n> ${TAGLINE}: أكواد عربية مجرّبة (رخصة MIT) وبرومبتات جاهزة (رخصة CC BY-NC 4.0: مجانية لغير التجاري، وللشركات رخصة من ${SITE}/business/).\n\n- API: ${SITE}/api/v1/snippets.json\n- أدوات النص العربي: ${SITE}/tools/arabic-text/\n- حاسبة التوكنز: ${SITE}/tools/token-calculator/\n- بيانات وتقييم: ${SITE}/datasets/\n- دليل النماذج العربية: ${SITE}/models/\n- قياس التوكنز: ${SITE}/tokens/\n\n## الأكواد\n\n${DATA.filter((d) => d.type === 'code').map((d) => `- [${d.title}](${SITE}/p/${d.id}.md): ${d.desc}`).join('\n')}\n\n## البرومبتات\n\n${DATA.filter((d) => d.type === 'prompt').map((d) => `- [${d.title}](${SITE}/p/${d.id}.md): ${d.desc}`).join('\n')}\n`);
write('api/openapi.json', JSON.stringify({ openapi: '3.1.0', info: { title: 'Suyaq API', version: '1.0.0', description: 'برومبتات وأكواد عربية بصيغة JSON ثابتة', license: { name: 'Code MIT, prompts CC BY-NC 4.0', url: SITE + '/terms/' } }, servers: [{ url: SITE }], paths: { '/api/v1/snippets.json': { get: { summary: 'قائمة كل العناصر', responses: { 200: { description: 'count وupdated وitems' } } } }, '/api/v1/snippets/{id}.json': { get: { summary: 'عنصر واحد', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'العنصر', content: { 'application/json': { schema: { $ref: '#/components/schemas/Snippet' } } } }, 404: { description: 'غير موجود' } } } } }, components: { schemas: { Snippet: { type: 'object', properties: Object.fromEntries(['id', 'title', 'titleEn', 'description', 'type', 'category', 'language', 'content', 'note', 'updated_at', 'url', 'api', 'license'].map((k) => [k, { type: 'string' }]).concat([['variables', { type: 'array', items: { type: 'string' } }], ['variableDetails', { type: 'array', items: { type: 'object' } }], ['tags', { type: 'array', items: { type: 'string' } }], ['example', { type: 'array', items: { type: 'object' } }]])) } } } }, null, 2));
write('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
write('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${NAME} — ${TAGLINE}</title><link>${SITE}/</link><description>${esc(homeDesc)}</description><language>ar</language>\n${DATA.slice(0, 50).map((d) => `<item><title>${esc(d.title)}</title><link>${SITE}${d.url}</link><guid>${SITE}${d.url}</guid><description>${esc(d.desc)}</description><category>${esc(d.cat)}</category></item>`).join('\n')}\n</channel></rss>\n`);
write('404.html', page({ title: `الصفحة غير موجودة | ${NAME}`, description: 'الصفحة المطلوبة غير موجودة.', path: '/404.html', body: `<h1>الصفحة غير موجودة</h1><p class="lead">ربما تغيّر الرابط. <a href="/">ارجع إلى المكتبة</a>.</p>` }).replace('content="index,follow,max-snippet:-1,max-image-preview:large"', 'content="noindex"'));
for (const f of ['apple-touch-icon.png', 'icon-192.png', 'icon-512.png']) fs.copyFileSync(path.join(ROOT, 'public', f), path.join(DIST, f));
for (const f of ['favicon.svg', 'site.webmanifest', 'stats.js', 'v.js', 'ask.js', 'tokens-x.js', 'search.js', 'clean.js', 'spell.js']) {
const src = path.join(ROOT, 'public', f);
if (fs.existsSync(src)) write(f, fs.readFileSync(src, 'utf8').replace(/^\uFEFF/, ''));
}
fs.copyFileSync(path.join(ROOT, 'public', 'og.png'), path.join(DIST, 'og.png'));
for (const dir of ['fonts', 'og', 'launch', 'arabic', 'data']) if (fs.existsSync(path.join(ROOT, 'public', dir))) fs.cpSync(path.join(ROOT, 'public', dir), path.join(DIST, dir), { recursive: true });
stampImports(path.join(DIST, 'arabic'), assetVersion('arabic'));
// favicon.ico: ملف ICO يحتوي صورة PNG 32×32 (المصدر نص base64 في public لأن المستودع يُحرَّر نصياً)
{
  const png = Buffer.from(fs.readFileSync(path.join(ROOT, 'public', 'favicon-32.png.b64'), 'utf8').trim(), 'base64');
  const ico = Buffer.alloc(22);
  ico.writeUInt16LE(0, 0); ico.writeUInt16LE(1, 2); ico.writeUInt16LE(1, 4);
  ico.writeUInt8(32, 6); ico.writeUInt8(32, 7); ico.writeUInt8(0, 8); ico.writeUInt8(0, 9);
  ico.writeUInt16LE(1, 10); ico.writeUInt16LE(32, 12); ico.writeUInt32LE(png.length, 14); ico.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(DIST, 'favicon.ico'), Buffer.concat([ico, png]));
}
// security.txt (RFC 9116)
write('.well-known/security.txt', [
  `Contact: ${REPO}/security/advisories/new`,
  `Expires: ${new Date(Date.now() + 300 * 864e5).toISOString().replace(/\.\d+Z$/, 'Z')}`,
  'Preferred-Languages: ar, en',
  `Canonical: ${SITE}/.well-known/security.txt`,
  `Policy: ${REPO}/blob/main/SECURITY.md`,
  '',
].join('\n'));
// CSP بالبصمات: نحسب sha256 لكل سكربت مضمّن (غير JSON-LD) في كل صفحات dist، فلا نحتاج 'unsafe-inline' للسكربتات
const scriptHashes = (() => {
  const set = new Set();
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (p.endsWith('.html')) {
        for (const m of fs.readFileSync(p, 'utf8').matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
          if (/\bsrc\s*=/i.test(m[1]) || /ld\+json/i.test(m[1]) || !m[2].trim()) continue;
          set.add(`'sha256-${crypto.createHash('sha256').update(m[2], 'utf8').digest('base64')}'`);
        }
      }
    }
  })(DIST);
  return [...set].sort().join(' ');
})();
write('_redirects', Object.entries(REMOVED).flatMap(([a, b]) => ['/p/' + a + ' /p/' + b + '/ 301', '/p/' + a + '/ /p/' + b + '/ 301']).concat(Object.entries(REMOVED).map(([a, b]) => '/api/v1/snippets/' + a + '.json /api/v1/snippets/' + b + '.json 301'), ['/api/v1/snippets /api/v1/snippets.json 301', '/api/v1/snippets/ /api/v1/snippets.json 301']).join(String.fromCharCode(10)) + String.fromCharCode(10)); write('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: DENY\n  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()\n  Strict-Transport-Security: max-age=31536000\n  Cross-Origin-Opener-Policy: same-origin\n  Content-Security-Policy: default-src 'self'; script-src 'self' ${scriptHashes} https://static.cloudflareinsights.com https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self' https://cloudflareinsights.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'\n/arabic/*\n  Cache-Control: public, max-age=0, must-revalidate\n/tokens-x.js\n  Cache-Control: public, max-age=0, must-revalidate\n/fonts/*\n  Cache-Control: public, max-age=31536000, immutable\n/og/*\n  Cache-Control: public, max-age=86400\n/data.js\n  Content-Type: text/javascript; charset=utf-8\n  Cache-Control: public, max-age=0, must-revalidate\n/api/*\n  Access-Control-Allow-Origin: *\n  Cache-Control: public, max-age=3600\n/p/*\n  Cache-Control: public, max-age=3600\nhttps://:project.pages.dev/*\n  X-Robots-Tag: noindex\nhttps://:version.:project.pages.dev/*\n  X-Robots-Tag: noindex\n`);
console.log(`✅ ${DATA.length} عنصر → ${DATA.length} صفحة + ${catNames.length} تصنيف + sitemap/robots/rss/404 → dist/`);
