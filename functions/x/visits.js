// أرقام الزيارات المجمّعة لصاحب الموقع فقط، بمفتاح محفوظ في إعدادات Cloudflare (VISITS_KEY).
const HEAD = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' };

export async function onRequestGet({ request, env }) {
  const key = new URL(request.url).searchParams.get('k') || '';
  if (!env.VISITS_KEY || key !== env.VISITS_KEY) return new Response('{"error":"forbidden"}', { status: 403, headers: HEAD });
  const ago = (n) => new Date(Date.now() + 3 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
  const q = async (sql, ...v) => (await env.DB.prepare(sql).bind(...v).all()).results;
  const [days, pages, sources, total] = await Promise.all([
    q('SELECT day, SUM(visitors) visitors, SUM(views) views FROM visits WHERE day >= ? GROUP BY day ORDER BY day DESC', ago(13)),
    q('SELECT path, SUM(views) views FROM visits WHERE day >= ? GROUP BY path ORDER BY views DESC LIMIT 10', ago(6)),
    q("SELECT src, SUM(views) views FROM visits WHERE day >= ? AND src != 'inside' GROUP BY src ORDER BY views DESC", ago(6)),
    q('SELECT COALESCE(SUM(visitors),0) visitors, COALESCE(SUM(views),0) views, MIN(day) since FROM visits'),
  ]);
  return new Response(JSON.stringify({ today: ago(0), days, pages, sources, total: total[0] }), { headers: HEAD });
}
