// الأكثر نسخاً: أرقام مجمعة فقط، ولا يظهر عنصر قبل خمس نسخات.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT id, copies FROM stats WHERE copies >= 5 ORDER BY copies DESC, id LIMIT 6').all();
  return new Response(JSON.stringify(results), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=600' } });
}
