// «ورّني الشكل»: قوالب واجهة لكل مجال. القالب يضمن الشكل، والمحتوى (اسم وعناوين وعناصر) من عندنا أو من النموذج.
// الناتج ملف HTML واحد بلا سكربتات ولا موارد خارجية. تختبره scripts/test-preview.mjs
(function (root) {
  var esc = function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };

  var COLORS = { green: ['#128a62', 'أخضر'], blue: ['#1f5fd1', 'أزرق'], purple: ['#6d3fd1', 'بنفسجي'], orange: ['#c75a0a', 'برتقالي'], pink: ['#c22f6b', 'وردي'], dark: ['#1f2933', 'غامق'] };

  // [اسم افتراضي، عنوان، وصف، زر، عناصر [اسم، وصف، سعر]، تبويبات]
  var D = {
    booking: ['خدمتي', 'احجز موعدك في دقيقة', 'اختر الخدمة والوقت، ونجيك أو تجينا.', 'احجز الآن', [['الخدمة الأساسية', '30 دقيقة', '40'], ['الخدمة الشاملة', '60 دقيقة', '80'], ['الباقة الشهرية', '4 زيارات', '250']], ['الرئيسية', 'حجوزاتي', 'حسابي']],
    store: ['متجري', 'منتجات مختارة بعناية', 'توصيل لكل المناطق ودفع آمن.', 'تسوق الآن', [['منتج أول', 'الأكثر طلباً', '99'], ['منتج ثانٍ', 'جديد', '149'], ['منتج ثالث', 'عرض', '59'], ['منتج رابع', 'هدية مناسبة', '199']], ['المتجر', 'السلة', 'طلباتي']],
    delivery: ['وصّلني', 'اطلب ويوصلك بسرعة', 'تابع طلبك لحظة بلحظة.', 'اطلب الآن', [['مطعم البيت', '25 دقيقة', '15'], ['قهوة الحي', '15 دقيقة', '12'], ['مخبز الصباح', '20 دقيقة', '10']], ['الرئيسية', 'طلباتي', 'حسابي']],
    content: ['أكاديميتي', 'تعلّم على وقتك', 'دروس قصيرة وتتبّع لتقدمك.', 'ابدأ التعلم', [['الدورة الأولى', '8 دروس', '120'], ['الدورة المتقدمة', '12 درساً', '220'], ['درس مجاني', '10 دقائق', '']], ['الدورات', 'تقدمي', 'حسابي']],
    system: ['نظامي', 'كل أعمالك في مكان واحد', 'العملاء والمهام والمواعيد.', 'مهمة جديدة', [['متابعة عميل', 'اليوم', ''], ['إرسال عرض سعر', 'غداً', ''], ['تحصيل دفعة', 'الخميس', '']], ['المهام', 'العملاء', 'التقارير']],
    game: ['لعبتي', 'جاهز للتحدي؟', 'مراحل قصيرة ونقاط ومكافآت.', 'العب', [['المرحلة 1', 'سهلة', ''], ['المرحلة 2', 'متوسطة', ''], ['المرحلة 3', 'صعبة', '']], ['اللعب', 'المتصدرون', 'المتجر']],
    social: ['مجتمعي', 'شارك وتابع من يهمك', 'منشورات وتعليقات في مكان واحد.', 'منشور جديد', [['سارة', 'تجربة اليوم كانت رائعة', ''], ['خالد', 'من يعرف مكاناً هادئاً للعمل؟', ''], ['نورة', 'أول يوم في المشروع الجديد', '']], ['الرئيسية', 'بحث', 'حسابي']],
    listing: ['سوقي', 'أعلن وابحث بسهولة', 'إعلانات بالصور والسعر والمدينة.', 'أضف إعلانك', [['شقة للإيجار', 'ثلاث غرف', '24000'], ['سيارة نظيفة', 'موديل حديث', '45000'], ['أثاث مجلس', 'بحالة ممتازة', '1200']], ['الإعلانات', 'المفضلة', 'حسابي']],
    general: ['مشروعي', 'فكرتك تبدأ من هنا', 'واجهة أولى تعدّلها كما تحب.', 'ابدأ', [['القسم الأول', 'وصف قصير', ''], ['القسم الثاني', 'وصف قصير', ''], ['القسم الثالث', 'وصف قصير', '']], ['الرئيسية', 'قائمتي', 'حسابي']]
  };

  function defaults(kind) {
    var d = D[kind] || D.general;
    return { name: d[0], headline: d[1], sub: d[2], cta: d[3], items: d[4].map(function (x) { return { t: x[0], d: x[1], price: x[2] }; }), tabs: d[5].slice() };
  }

  // يدمج ما كتبه النموذج مع الافتراضي، ولا يقبل إلا نصوصاً قصيرة
  function merge(kind, ai) {
    var c = defaults(kind);
    if (!ai || typeof ai !== 'object') return c;
    var text = function (v, n, old) { return typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : old; };
    c.name = text(ai.name, 30, c.name);
    c.headline = text(ai.headline, 60, c.headline);
    c.sub = text(ai.sub, 120, c.sub);
    c.cta = text(ai.cta, 24, c.cta);
    if (Array.isArray(ai.items)) {
      var items = ai.items.slice(0, 6).filter(function (x) { return x && typeof x.t === 'string' && x.t.trim(); }).map(function (x) {
        var price = String(x.price == null ? '' : x.price).replace(/[^0-9.]/g, '').slice(0, 7);
        return { t: x.t.trim().slice(0, 40), d: text(x.d, 70, ''), price: price };
      });
      if (items.length >= 2) c.items = items;
    }
    return c;
  }

  var price = function (p) { return p ? '<b class="p"><bdi>' + esc(p) + '</bdi> ر.س</b>' : ''; };

  function body(kind, c) {
    var it = c.items;
    var card = function (inner) { return '<article class="card">' + inner + '</article>'; };
    if (kind === 'store' || kind === 'listing') return '<div class="grid">' + it.map(function (x) { return card('<div class="img"></div><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p>' + price(x.price) + '<button>' + (kind === 'store' ? 'أضف للسلة' : 'تواصل') + '</button>'); }).join('') + '</div>';
    if (kind === 'game') return '<div class="board">' + new Array(17).join('<i></i>') + '</div><div class="list">' + it.map(function (x, i) { return card('<div class="row"><span class="num">' + (i + 1) + '</span><div><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p></div><button>العب</button></div>'); }).join('') + '</div>';
    if (kind === 'social') return '<div class="list">' + it.map(function (x) { return card('<div class="row"><span class="num">' + esc(x.t.charAt(0)) + '</span><div><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p></div></div><div class="acts"><span>إعجاب</span><span>تعليق</span><span>مشاركة</span></div>'); }).join('') + '</div>';
    var extra = kind === 'booking' ? '<h2>اختر الوقت</h2><div class="slots"><span>4:00 م</span><span class="on">5:30 م</span><span>7:00 م</span><span>8:30 م</span></div>' : '';
    var action = { booking: 'احجز', delivery: 'اطلب', content: 'ابدأ', system: 'فتح', general: 'فتح' }[kind] || 'فتح';
    return '<div class="list">' + it.map(function (x) { return card('<div class="row"><div class="thumb"></div><div><h3>' + esc(x.t) + '</h3><p>' + esc(x.d) + '</p>' + price(x.price) + '</div><button>' + action + '</button></div>'); }).join('') + '</div>' + extra;
  }

  function html(kind, type, content, color) {
    var c = content || defaults(kind), main = (COLORS[color] || COLORS.green)[0];
    var dark = kind === 'game';
    var css = ':root{--c:' + main + ';--bg:' + (dark ? '#101418' : '#f5f6f8') + ';--card:' + (dark ? '#1b2229' : '#fff') + ';--tx:' + (dark ? '#eef2f4' : '#17202a') + ';--mut:' + (dark ? '#9aa7b2' : '#66727f') + '}'
      + '*{box-sizing:border-box;margin:0;padding:0}body{font-family:"IBM Plex Sans Arabic","Segoe UI",Tahoma,sans-serif;background:var(--bg);color:var(--tx);line-height:1.6;padding-bottom:70px}'
      + 'header{display:flex;align-items:center;gap:10px;padding:14px 16px;background:var(--card)}header b{font-size:18px}.logo{width:32px;height:32px;border-radius:10px;background:var(--c);color:#fff;display:grid;place-items:center;font-weight:700}'
      + '.hero{background:var(--c);color:#fff;padding:24px 18px;margin:12px;border-radius:18px}.hero h1{font-size:22px;line-height:1.45}.hero p{opacity:.92;margin:6px 0 14px;font-size:14px}.hero button{background:#fff;color:var(--c)}'
      + 'button{font:inherit;font-weight:700;font-size:13px;border:0;border-radius:10px;padding:9px 16px;background:var(--c);color:#fff;cursor:pointer}'
      + 'main{max-width:760px;margin:0 auto}h2{font-size:15px;margin:16px 16px 8px}.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;padding:0 12px}.list{display:grid;gap:10px;padding:0 12px}'
      + '.card{background:var(--card);border-radius:14px;padding:12px;box-shadow:0 1px 3px rgba(0,0,0,.08)}.card h3{font-size:14px}.card p{font-size:12px;color:var(--mut)}.p{display:block;margin:4px 0;font-size:14px}'
      + '.img{aspect-ratio:1;border-radius:10px;background:linear-gradient(135deg,var(--c),#fff);opacity:.35;margin-bottom:8px}.grid button{width:100%;margin-top:6px}'
      + '.row{display:flex;gap:10px;align-items:center}.row>div:nth-of-type(1){flex:0 0 auto}.row h3+p{margin-top:2px}.row button{margin-inline-start:auto}.thumb{width:48px;height:48px;border-radius:12px;background:var(--c);opacity:.25}'
      + '.num{flex:0 0 38px;height:38px;border-radius:50%;background:var(--c);color:#fff;display:grid;place-items:center;font-weight:700}.acts{display:flex;gap:18px;margin-top:10px;font-size:12px;color:var(--mut)}'
      + '.slots{display:flex;gap:8px;flex-wrap:wrap;padding:0 12px}.slots span{border:1px solid var(--c);border-radius:999px;padding:6px 14px;font-size:13px}.slots .on{background:var(--c);color:#fff}'
      + '.board{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 12px 12px}.board i{aspect-ratio:1;border-radius:12px;background:var(--card)}.board i:nth-child(3n){background:var(--c)}'
      + 'nav{position:fixed;bottom:0;left:0;right:0;display:flex;justify-content:space-around;background:var(--card);padding:12px;font-size:13px;color:var(--mut);box-shadow:0 -1px 4px rgba(0,0,0,.1)}nav b{color:var(--c)}'
      + '@media(min-width:620px){.grid{grid-template-columns:repeat(4,1fr)}}';
    var tabs = c.tabs.map(function (t, i) { return i ? '<span>' + esc(t) + '</span>' : '<b>' + esc(t) + '</b>'; }).join('');
    return '<!doctype html>\n<html lang="ar" dir="rtl">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>' + esc(c.name) + '</title>\n<style>' + css + '</style>\n</head>\n<body>\n'
      + '<!-- واجهة أولى من «معمار سِياق» (suyaq.com). عدّل النصوص والألوان، ثم اربطها ببياناتك. -->\n'
      + '<header><span class="logo">' + esc(c.name.charAt(0)) + '</span><b>' + esc(c.name) + '</b></header>\n<main>\n'
      + '<section class="hero"><h1>' + esc(c.headline) + '</h1><p>' + esc(c.sub) + '</p><button>' + esc(c.cta) + '</button></section>\n'
      + body(kind, c) + '\n</main>\n' + (type === 'web' ? '' : '<nav>' + tabs + '</nav>\n') + '</body>\n</html>\n';
  }

  root.SPreview = { COLORS: COLORS, KINDS: Object.keys(D), defaults: defaults, merge: merge, html: html };
})(typeof window !== 'undefined' ? window : globalThis);
