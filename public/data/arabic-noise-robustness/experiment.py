import json, random, re, sys, time, urllib.request

QA = [
 ("ما عاصمة المملكة العربية السعودية؟", ["الرياض"]),
 ("ما عاصمة مصر؟", ["القاهرة"]),
 ("كم يساوي ٧ + ٨؟", ["15", "خمسة عشر"]),
 ("ما عكس كلمة كبير؟", ["صغير"]),
 ("ما اسم أكبر كواكب المجموعة الشمسية؟", ["المشتري"]),
 ("كم عدد أيام الأسبوع؟", ["7", "سبعة"]),
 ("ما لون السماء في يوم صحو؟", ["ازرق", "زرقاء", "زرق"]),
 ("ما عاصمة الإمارات العربية المتحدة؟", ["ابوظبي", "ابو ظبي"]),
 ("ما الحيوان الذي يلقب بسفينة الصحراء؟", ["الجمل"]),
 ("كم ساعة في اليوم الواحد؟", ["24", "اربع وعشرين"]),
 ("ما ناتج ٦ × ٩؟", ["54", "اربعة وخمسين"]),
 ("ما عاصمة المغرب؟", ["الرباط"]),
 ("ما الغاز الذي نتنفسه ونحتاجه للحياة؟", ["اكسجين", "اوكسجين"]),
 ("ما اسم الشهر الذي يلي رمضان في التقويم الهجري؟", ["شوال"]),
 ("ما جمع كلمة كتاب؟", ["كتب"]),
 ("ما اسم الكوكب الذي نعيش عليه؟", ["الارض"]),
 ("كم عدد حروف اللغة العربية؟", ["28", "29", "ثمانية وعشرين", "تسعة وعشرين"]),
 ("ما عاصمة الأردن؟", ["عمان"]),
 ("ما العملة الرسمية في السعودية؟", ["ريال"]),
 ("في أي اتجاه تكتب اللغة العربية؟", ["اليمين", "يمين"]),
]

def norm(s):
    s = re.sub(r'[\u064b-\u0652\u0640]', '', s)
    s = re.sub('[إأآٱ]', 'ا', s).replace('ة', 'ه').replace('ى', 'ي')
    return s.translate({ord(c): str(i) for i, c in enumerate('٠١٢٣٤٥٦٧٨٩')}).lower()

def spelling(t):  # كما يكتب الناس بسرعة: بلا همزات ولا تاء مربوطة ولا ألف مقصورة
    return t.replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ة','ه').replace('ى','ي')

def typos(t, seed):
    rnd = random.Random(seed); out = []
    for w in t.split(' '):
        if len(w) >= 4 and rnd.random() < 0.35:
            i = rnd.randrange(1, len(w) - 2); w = w[:i] + w[i+1] + w[i] + w[i+2:]
        out.append(w)
    return ' '.join(out)

ARZ = {'ا':'a','أ':'a','إ':'a','آ':'a','ب':'b','ت':'t','ث':'th','ج':'j','ح':'7','خ':'5','د':'d','ذ':'th','ر':'r','ز':'z','س':'s','ش':'sh','ص':'9','ض':'d','ط':'6','ظ':'z','ع':'3','غ':'gh','ف':'f','ق':'q','ك':'k','ل':'l','م':'m','ن':'n','ه':'h','ة':'a','و':'o','ي':'i','ى':'a','ؤ':'2','ئ':'2','ء':'2','؟':'?','،':','}
def arabizi(t): return ''.join(ARZ.get(c, c) for c in t)

CONDS = {'نظيف': lambda t, i: t, 'إملاء سريع': lambda t, i: spelling(t), 'أخطاء مطبعية': lambda t, i: typos(t, i), 'فرانكو': lambda t, i: arabizi(spelling(t))}

def ask(model, q):
    body = {"model": model, "stream": False, "think": False, "messages": [{"role":"system","content":"أجب بكلمة أو جملة قصيرة فقط."},{"role":"user","content":q}], "options": {"temperature": 0, "seed": 7, "num_predict": 60}}
    r = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(r, timeout=900))["message"]["content"].strip()

models = sys.argv[2:]
rows = []; t0 = time.time()
for m in models:
    for cname, f in CONDS.items():
        ok = 0
        for i, (q, accept) in enumerate(QA):
            pq = f(q, i); a = ask(m, pq)
            hit = any(norm(x) in norm(a) for x in accept); ok += hit
            rows.append({'model': m, 'cond': cname, 'q': pq, 'answer': a, 'ok': hit})
        print(m, cname, ok, '/', len(QA), round(time.time()-t0), 's', flush=True)
json.dump({'qa': QA, 'rows': rows}, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
