// تقييم وعداد نسخ لكل عنصر. لا يُخزَّن أي شيء عن الزائر: لا عنوان IP ولا كوكيز، فقط ثلاثة أرقام لكل عنصر.
const COLS = { up: 'up', down: 'down', copy: 'copies' };
const ID = /^[a-z0-9-]{1,80}$/;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const read = async (db, id) => (await db.prepare('SELECT up, down, copies FROM stats WHERE id = ?').bind(id).first()) || { up: 0, down: 0, copies: 0 };

export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get('id') || '';
  if (!ID.test(id)) return json({ error: 'bad id' }, 400);
  return json(await read(env.DB, id));
}

export async function onRequestPost({ request, env }) {
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) return json({ error: 'forbidden' }, 403);
  let body;
  try { body = JSON.parse((await request.text()).slice(0, 200)); } catch { return json({ error: 'bad json' }, 400); }
  const { id, k } = body || {};
  if (!ID.test(id || '') || !Object.hasOwn(COLS, k)) return json({ error: 'bad request' }, 400);
  // لا نعدّ إلا العناصر الموجودة فعلاً
  const item = await env.ASSETS.fetch(new URL(`/api/v1/snippets/${id}.json`, url));
  if (!item.ok) return json({ error: 'unknown id' }, 404);
  const col = COLS[k];
  await env.DB.prepare(`INSERT INTO stats (id, ${col}) VALUES (?, 1) ON CONFLICT(id) DO UPDATE SET ${col} = ${col} + 1`).bind(id).run();
  return json(await read(env.DB, id));
}
