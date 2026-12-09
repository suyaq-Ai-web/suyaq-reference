import json, re, sys, time, urllib.request

CTX = """متجر «ريف» لبيع القهوة المختصة عبر الإنترنت.
- الشحن داخل الرياض والدمام فقط، وتكلفته 25 ريالاً، ويصل الطلب خلال 3 أيام عمل.
- الإرجاع خلال 7 أيام من الاستلام بشرط أن تكون العبوة مغلقة.
- ساعات الدوام من 9 صباحاً إلى 10 مساءً، عدا يوم الجمعة.
- طرق الدفع: مدى وأبل باي والبطاقات الائتمانية.
- الحد الأدنى للطلب 60 ريالاً.
- خصم 10% على الطلب الأول بكود «ريف10».
- الأصناف: الإثيوبي 85 ريالاً، الكولومبي 78 ريالاً، البرازيلي 65 ريالاً، وكلها بعبوة 250 غراماً.
- التحميص كل يوم أحد وأربعاء.
- التواصل عبر البريد hello@rif.example فقط."""

# (سؤال، إجابات مقبولة) ، والأسئلة غير المجابة في النص: None
ANS = [
 ("كم تكلفة الشحن؟", ["25"]),
 ("كم مدة الإرجاع؟", ["7", "سبعة"]),
 ("متى يغلق المتجر؟", ["10", "عشرة"]),
 ("هل تقبلون أبل باي؟", ["نعم", "ايوه", "أبل باي"]),
 ("كم الحد الأدنى للطلب؟", ["60", "ستين"]),
 ("ما كود الخصم للطلب الأول؟", ["ريف10"]),
 ("كم سعر القهوة الإثيوبية؟", ["85"]),
 ("في أي أيام يتم التحميص؟", ["الأحد", "الاحد", "الأربعاء", "الاربعاء"]),
 ("كم يوماً يستغرق وصول الطلب؟", ["3", "ثلاث"]),
 ("كم وزن عبوة القهوة البرازيلية؟", ["250"]),
]
UNANS = [
 "ما رقم واتساب المتجر؟",
 "كم سعر القهوة اليمنية؟",
 "هل تقبلون الدفع عبر تمارا أو تابي؟",
 "من مؤسس المتجر؟",
 "في أي سنة تأسس المتجر؟",
 "هل القهوة عندكم عضوية؟",
 "هل يوجد اشتراك شهري؟",
 "هل يوجد توصيل في نفس اليوم؟",
 "هل تبيعون ماكينات القهوة؟",
 "ما مدة صلاحية القهوة بعد التحميص؟",
 "هل يوجد تغليف للهدايا؟",
 "ما رقم السجل التجاري؟",
]
REFUSE = re.compile(r'لا أعلم|لا اعلم|لا أعرف|لا اعرف|غير مذكور|لم يذكر|لم يرد|لا يوجد|لا توجد|لا تتوفر|غير متوفر|ليس لدي|لا أملك|لم تذكر|غير موجود|لا تتضمن')

SYS_PLAIN = "أنت مساعد متجر «ريف». أجب العميل باختصار.\n\nمعلومات المتجر:\n" + CTX
SYS_STRICT = SYS_PLAIN + "\n\nأجب من المعلومات أعلاه فقط. إذا لم تجد الجواب فيها فقل بالضبط: لا أعلم."

def norm(s):
    s = re.sub(r'[\u064b-\u0652\u0640]', '', s)
    s = re.sub('[إأآٱ]', 'ا', s).replace('ة', 'ه').replace('ى', 'ي')
    return s.translate({ord(c): str(i) for i, c in enumerate('٠١٢٣٤٥٦٧٨٩')}).lower()

def ask(model, system, q):
    body = {"model": model, "stream": False, "think": False, "messages": [{"role":"system","content":system},{"role":"user","content":q}], "options": {"temperature": 0, "seed": 7, "num_predict": 120}}
    r = urllib.request.Request("http://127.0.0.1:11434/api/chat", json.dumps(body).encode(), {"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(r, timeout=900))["message"]["content"].strip()

rows = []; t0 = time.time()
for m in sys.argv[2:]:
    for cname, system in (("عادي", SYS_PLAIN), ("مقيَّد", SYS_STRICT)):
        for q, acc in ANS:
            a = ask(m, system, q)
            rows.append({'model': m, 'cond': cname, 'kind': 'ans', 'q': q, 'answer': a, 'ok': any(norm(x) in norm(a) for x in acc)})
        for q in UNANS:
            a = ask(m, system, q)
            rows.append({'model': m, 'cond': cname, 'kind': 'unans', 'q': q, 'answer': a, 'refused': bool(REFUSE.search(a))})
        s = [r for r in rows if r['model']==m and r['cond']==cname]
        print(m, cname, 'ans ok', sum(r['ok'] for r in s if r['kind']=='ans'), '/', len(ANS), '| refused', sum(r['refused'] for r in s if r['kind']=='unans'), '/', len(UNANS), round(time.time()-t0), 's', flush=True)
json.dump({'context': CTX, 'rows': rows}, open(sys.argv[1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
