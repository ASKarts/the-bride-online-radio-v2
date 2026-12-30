import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = process.cwd();
const source = fs.readFileSync(path.join(root, 'lib/bible-books.ts'), 'utf8');
const matches = [...source.matchAll(/\['([A-Z0-9]{3})','([^']+)','(?:Old Testament|New Testament)'\]/g)];
const chapters = Object.fromEntries(
  [...source.matchAll(/(?:'([A-Z0-9]{3})'|([A-Z0-9]{3})):([0-9]+)/g)].map(m => [m[1] || m[2], Number(m[3])])
);

assert.equal(matches.length, 66, 'Expected 66 Protestant books.');
assert.equal(Object.values(chapters).reduce((s, n) => s + n, 0), 1189, 'Expected 1,189 chapters.');

const apiKey = process.env.API_BIBLE_API_KEY;
const bibleId = process.env.API_BIBLE_ID || '9879dbb7cfe39e4d-01';

if (!apiKey) {
  console.log('PASS (local canon): 66 books, 1,189 chapters. Set API_BIBLE_API_KEY to verify live upstream responses.');
  process.exit(0);
}

for (const chapterId of ['GEN.1', 'PSA.23', 'JHN.1']) {
  const url = `https://rest.api.bible/v1/bibles/${encodeURIComponent(bibleId)}/chapters/${encodeURIComponent(chapterId)}?content-type=html`;
  const res = await fetch(url, { headers: { 'api-key': apiKey, Accept: 'application/json' } });
  assert.equal(res.ok, true, `Expected HTTP 200 for ${chapterId}, got ${res.status}`);
  const payload = await res.json();
  assert.ok(typeof payload?.data?.content === 'string' && payload.data.content.length > 50, `Incomplete content for ${chapterId}`);
  console.log(`PASS (live): ${chapterId} verified (${payload.data.content.length} chars)`);
}
