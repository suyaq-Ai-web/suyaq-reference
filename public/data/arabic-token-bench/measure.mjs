import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [, , CORPUS, TOK, NPM, OUT] = process.argv;
const { Tokenizer } = await import(pathToFileURL(path.join(NPM, 'node_modules/@huggingface/tokenizers/dist/tokenizers.mjs')).href);
const gpt = {
  o200k: (await import(pathToFileURL(path.join(NPM, 'node_modules/gpt-tokenizer/esm/encoding/o200k_base.js')).href)).encode,
  cl100k: (await import(pathToFileURL(path.join(NPM, 'node_modules/gpt-tokenizer/esm/encoding/cl100k_base.js')).href)).encode,
};
const C = JSON.parse(fs.readFileSync(CORPUS, 'utf8'));
const items = [];
for (const [cat, arr] of Object.entries(C.categories)) arr.forEach((s) => items.push({ cat, text: s }));
C.parallel.forEach(([ar, en], i) => { items.push({ cat: 'موازي-عربي', text: ar, pair: i }); items.push({ cat: 'موازي-إنجليزي', text: en, pair: i }); });
const res = { items: items.map((x) => ({ cat: x.cat, pair: x.pair ?? null, chars: [...x.text].length, words: x.text.trim().split(/\s+/).length })), counts: {} };
for (const [k, f] of Object.entries(gpt)) res.counts[k] = items.map((x) => f(x.text).length);
for (const name of fs.readdirSync(TOK)) {
  const d = path.join(TOK, name); const tj = path.join(d, 'tokenizer.json'); if (!fs.existsSync(tj)) continue;
  const cfgp = path.join(d, 'tokenizer_config.json');
  const t = new Tokenizer(JSON.parse(fs.readFileSync(tj, 'utf8')), fs.existsSync(cfgp) ? JSON.parse(fs.readFileSync(cfgp, 'utf8')) : {});
  res.counts[name] = items.map((x) => t.encode(x.text, { add_special_tokens: false }).ids.length);
}
fs.writeFileSync(OUT, JSON.stringify({ texts: items.map((x) => x.text), ...res }));
console.log(Object.keys(res.counts).join(' '), items.length);
