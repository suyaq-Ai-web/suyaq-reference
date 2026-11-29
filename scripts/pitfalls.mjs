// [المرساة، العنوان، الشرح، معرّفات الأكواد التي تعالجه]
export default [
  ['digits', 'الأرقام الهندية والغربية', 'نص فيه «١٢٣» لا يطابق «123» في المقارنة والبحث والتحقق.', ['arabic-digits-to-western-python', 'arabic-digits-to-western-javascript', 'western-digits-to-arabic', 'format-numbers-arabic']],
  ['normalize', 'التشكيل وأشكال الألف', 'كلمتان متطابقتان للقارئ تختلفان في الحاسوب بسبب التشكيل أو الهمزة.', ['arabic-normalize-python', 'arabic-normalize-javascript', 'remove-tashkeel', 'sort-arabic', 'count-letters', 'flutter-arabic-normalize', 'arabic-search-typescript', 'match-arabic-names-english', 'arabizi-to-arabic']],
  ['search', 'بحث لا يجد الكلمة', 'البادئات وكلمات الوقف والمد المكرر تمنع تطابق الكلمات.', ['arabic-light-stemmer', 'arabic-stopwords', 'squeeze-repeated-letters', 'char-ngrams', 'jaccard-similarity', 'cosine-similarity', 'tfidf-char-ngrams', 'mini-arabic-search', 'elasticsearch-arabic-analyzer', 'postgres-arabic-search']],
  ['cleaning', 'نص غير نظيف قبل التحليل', 'الروابط والإيموجي والأسطر الفارغة تشوّه الإحصاء والتصنيف.', ['clean-social-text', 'remove-emoji', 'non-empty-lines', 'dedupe-keep-order', 'content-hash', 'top-words', 'arabic-ratio', 'count-arabic-words', 'has-arabic']],
  ['chunking', 'تقطيع يقصّ الجمل', 'تقطيع النص بعدد الحروف فقط يقطع الجملة ويضعف البحث وRAG.', ['chunk-arabic-by-size', 'split-arabic-sentences', 'average-sentence-length', 'batch-list', 'truncate-words-python', 'truncate-words-javascript', 'reading-time', 'arabic-rag-chunking']],
  ['rtl', 'اتجاه النص RTL', 'خلط العربي بالإنجليزي والأرقام يعرض الجملة بترتيب مقلوب.', ['wrap-rtl', 'detect-text-direction', 'arabic-slugify', 'arabic-pdf-print']],
  ['files', 'ترميز الملفات وCSV في Excel', 'ملف عربي سليم يظهر رموزاً غريبة عند فتحه.', ['arabic-csv-excel', 'download-text-file', 'read-utf8-arabic-file', 'write-arabic-jsonl', 'rows-to-csv']],
  ['plural', 'صيغة الجمع والعدد', 'قواعد العدد في العربية لا تُعالج بجملة شرطية واحدة.', ['arabic-plural', 'arabic-list-format']],
  ['dates', 'التاريخ الهجري والعربي', 'تحويل التقويم وعرضه يحتاج Intl لا طرح أيام.', ['hijri-date', 'arabic-month-date', 'arabic-relative-time']],
  ['money-phone', 'تنسيق الريال وأرقام الجوال', 'مبالغ وأرقام تُكتب بصيغ مختلفة فتفشل في التحقق.', ['format-sar-currency', 'tafqit-sar', 'zatca-qr-tlv', 'saudi-phone-normalize', 'laravel-saudi-phone-rule', 'validate-saudi-iban', 'validate-saudi-id']],
  ['network', 'طلبات الشبكة والواجهة', 'طلب بلا مهلة أو بلا إعادة محاولة يعلّق التطبيق.', ['retry-with-backoff', 'fetch-json-timeout', 'debounce', 'safe-local-storage', 'copy-to-clipboard']],
  ['tokens', 'تكلفة التوكنز', 'العربي يستهلك توكنز أكثر، فتتضخم الفاتورة إن لم تقدّرها.', []],
];
