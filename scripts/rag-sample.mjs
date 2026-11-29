// استرجاع عربي: مرّر دالة تضمين من أي مزوّد، تأخذ مصفوفة نصوص وتعيد مصفوفة متجهات
export const cosine = (a, b) => {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / Math.sqrt(na * nb);
};

export async function buildIndex(chunks, embed) {
  const vectors = await embed(chunks);
  return chunks.map((text, i) => ({ text, vector: vectors[i] }));
}

export async function search(index, question, embed, k = 3) {
  const [q] = await embed([question]);
  return index.map((c, i) => ({ i, text: c.text, score: cosine(q, c.vector) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

// tests: [{ question, answerIndex }] ويعيد نسبة الأسئلة التي ظهر مقطعها ضمن أول k
export async function recallAtK(index, tests, embed, k = 3) {
  let hit = 0;
  for (const t of tests) {
    const top = await search(index, t.question, embed, k);
    if (top.some((r) => r.i === t.answerIndex)) hit++;
  }
  return hit / tests.length;
}
