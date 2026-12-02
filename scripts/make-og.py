# صور المشاركة لكل صفحة (public/og/*.png). تحتاج Edge وPillow. التشغيل بعد البناء: python scripts/make-og.py
import html, json, os, pathlib, subprocess, tempfile
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'og'
EDGE = [p for p in (r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe', r'C:\Program Files\Microsoft\Edge\Application\msedge.exe') if os.path.exists(p)][0]
items = json.loads((ROOT / 'dist' / 'api' / 'v1' / 'snippets.json').read_text('utf8'))['items']
cards = []
for it in items:
    kind = 'برومبت' if it['type'] == 'prompt' else 'كود ' + it['language']
    d = json.loads((ROOT / 'dist' / 'api' / 'v1' / 'snippets' / (it['id'] + '.json')).read_text('utf8'))
    cards.append((it['id'], it['title'], kind + ' · ' + it['category'], d.get('titleEn') or ''))
cards += [('tools-arabic-text', 'أدوات النص العربي', 'إزالة التشكيل · الأرقام · العدّ', ''),
          ('tools-token-calculator', 'حاسبة توكنز العربي', 'العدد والتكلفة', 'Arabic token calculator'),
          ('datasets', 'بيانات عربية وأدوات تقييم', 'مجموعات ولوحات ترتيب ورخص', ''),
          ('learn', 'قاموس الذكاء الاصطناعي', 'كل تعريف بمصدره', ''),
          ('pitfalls', 'أخطاء شائعة', 'ولكل خطأ كود', ''),
          ('faq', 'أسئلة شائعة', 'الذكاء الاصطناعي بالعربية', ''),
          ('models', 'دليل النماذج العربية', 'ALLaM · Fanar · Jais وغيرها', ''),
          ('tokens', 'كم توكناً يستهلك العربي؟', 'قياس فعلي', ''),
          ('tools-keyboard', 'تصحيح الكتابة بلغة الكيبورد الغلط', 'hgsghl ← السلام', ''),
          ('tools-franco', 'تحويل الفرانكو إلى عربي', '7abibi ← حبيبي', ''),
          ('tools-pdf-text', 'إصلاح النص العربي المنسوخ من PDF', 'المقلوب والمقطّع', ''),
          ('tools-punctuation', 'تصحيح علامات الترقيم العربية', '، ؟ ؛ بدل , ? ;', ''),
          ('tools-sms', 'حاسبة رسائل SMS للنص العربي', '70 حرفاً للرسالة', ''),
          ('tools-spelling', 'المدقق الإملائي العربي', 'الهمزات والتاء المربوطة', ''),
          ('tools-clean-data', 'تنظيف بيانات العملاء', 'الجوالات والمكرر', ''),
          ('tools-mask', 'إخفاء البيانات الحساسة', 'قبل الذكاء الاصطناعي', ''),
          ('tools-vat', 'حاسبة ضريبة القيمة المضافة', 'السعودية والخليج', ''),
          ('tools-whatsapp', 'رابط واتساب برسالة جاهزة', 'مع رمز QR', ''),
          ('tools-tafqit', 'تفقيط المبلغ', 'ريال ودرهم ودينار', ''),
          ('tools-zatca', 'رمز QR للفاتورة المبسطة', 'صيغة TLV', ''),
          ('tools-iban', 'التحقق من الآيبان', 'السعودية و17 دولة عربية', ''),
          ('tools-saudi-phone', 'توحيد رقم الجوال', 'سعودي وخليجي', ''),
          ('tools-normalize', 'تطبيع النص العربي للبحث', 'الهمزات والتشكيل', ''),
          ('tools-hijri', 'التاريخ الهجري', 'تقويم أم القرى', ''),
          ('tools-saudi-id', 'فحص صيغة رقم الهوية', 'خانة التحقق', ''),
          ('tools', 'أدوات للمطور العربي', 'مجانية وفي متصفحك', '')]

font = lambda n: (ROOT / 'public' / 'fonts' / n).as_uri()
css = ("@font-face{font-family:P;font-weight:400;src:url(%s)}@font-face{font-family:P;font-weight:700;src:url(%s)}@font-face{font-family:K;src:url(%s)}"
       % (font('plex-400.woff2'), font('plex-700.woff2'), font('reemkufi.woff2'))) + (
    "*{margin:0;box-sizing:border-box}body{background:#0B100E;font-family:P}"
    ".c{width:1200px;height:630px;position:relative;overflow:hidden;background:radial-gradient(900px 500px at 75% 0,#17352A,#0B100E 70%);color:#EDF2EF;padding:70px 80px;direction:rtl}"
    ".h{display:flex;align-items:center;gap:18px;font-family:K;font-size:44px}.m{width:68px;height:68px;border-radius:18px;background:#46B98E;color:#06140E;display:flex;align-items:center;justify-content:center;font-size:40px}"
    ".t{font-weight:700;font-size:66px;line-height:1.35;margin-top:80px;max-height:180px;overflow:hidden}.e{font-size:30px;color:#9DB0A7;direction:ltr;text-align:right;margin-top:10px}"
    ".k{position:absolute;bottom:60px;right:80px;font-size:30px;color:#46B98E}.u{position:absolute;bottom:60px;left:80px;font-size:30px;color:#9DB0A7;direction:ltr}")
OUT.mkdir(parents=True, exist_ok=True)
tmp = pathlib.Path(tempfile.mkdtemp())
N = 16
for b in range(0, len(cards), N):
    batch = cards[b:b + N]
    body = ''.join('<div class="c"><div class="h"><div class="m">س</div>سِياق</div><div class="t">%s</div><div class="e">%s</div><div class="k">%s</div><div class="u">suyaq.com</div></div>'
                   % (html.escape(t), html.escape(e), html.escape(k)) for _, t, k, e in batch)
    page = tmp / ('p%d.html' % b)
    page.write_text('<!doctype html><meta charset="utf-8"><style>' + css + '</style>' + body, 'utf8')
    shot = tmp / ('s%d.png' % b)
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--allow-file-access-from-files',
                    '--user-data-dir=' + str(tmp / ('u%d' % b)), '--force-device-scale-factor=1', '--window-size=1200,%d' % (630 * len(batch) + 100),
                    '--virtual-time-budget=3000', '--screenshot=' + str(shot), page.as_uri()], check=True, timeout=120, capture_output=True)
    sheet = Image.open(shot).convert('RGB')
    for i, (key, *_) in enumerate(batch):
        sheet.crop((0, i * 630, 1200, (i + 1) * 630)).quantize(colors=96, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(OUT / (key + '.png'), optimize=True)
keys = {c[0] for c in cards}
for f in OUT.glob('*.png'):
    if f.stem not in keys:
        f.unlink()
print('og images', len(cards), 'size MB', round(sum(f.stat().st_size for f in OUT.glob('*.png')) / 1e6, 1))
