// عدّاد زيارات مجمّع: اليوم والصفحة ومصدر عام فقط. لا عنوان IP ولا كوكيز ولا معرّف للزائر.
const SOURCES = ['google', 'direct', 'inside', 'other'];

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) return new Response(null, { status: 403 });
  let b;
  try { b = JSON.parse((await request.text()).slice(0, 300)); } catch { return new Response(null, { status: 400 }); }
  const path = String(b?.p || '');
  if (!/^\/[a-z0-9\-\/]{0,90}$/.test(path) || !SOURCES.includes(b.r)) return new Response(null, { status: 400 });
  const day = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // توقيت السعودية
  await env.DB.prepare('INSERT INTO visits (day, path, src, views, visitors) VALUES (?, ?, ?, 1, ?) ON CONFLICT(day, path, src) DO UPDATE SET views = views + 1, visitors = visitors + excluded.visitors')
    .bind(day, path, b.r, b.n ? 1 : 0).run();
  return new Response(null, { status: 204 });
}
