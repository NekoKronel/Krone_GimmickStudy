// 公式の更新元をチェックし、図鑑に未反映の新しいリリースを報告する。
//   npm run check-updates            … 差分を表示（データは変更しない）
//   npm run check-updates -- --write … 表示した上で data/watch.json の lastSeen を最新に更新
//   --json                           … 結果を JSON で出力（自動処理用）
// lastSeen が null の更新元は「初回」とみなし、最新版を記録するだけで新着扱いしない。
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'data', 'watch.json');
const watch = JSON.parse(readFileSync(file, 'utf8'));
const args = new Set(process.argv.slice(2));
const UA = { 'User-Agent': 'gimmick-encyclopedia-update-check', Accept: 'application/json' };

const parse = (v) => String(v).replace(/^v/, '').split(/[.+-]/).slice(0, 3).map((n) => parseInt(n, 10) || 0);
const cmp = (a, b) => {
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i];
  return 0;
};
const stable = (v) => !/-/.test(String(v).replace(/^v/, ''));

async function get(url, json = true) {
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return json ? r.json() : r.text();
}

async function checkVpm(s) {
  const data = await get(s.url);
  const versions = Object.keys(data.packages?.[s.package]?.versions ?? {}).filter(stable).sort(cmp);
  const latest = versions.at(-1);
  const newer = s.lastSeen ? versions.filter((v) => cmp(v, s.lastSeen) > 0) : [];
  return {
    latest,
    items: newer.map((v) => ({ version: v, url: s.releaseNotes?.replace('{dashed}', v.replaceAll('.', '-')) })),
  };
}

async function checkGithub(s) {
  const rel = (await get(`https://api.github.com/repos/${s.repo}/releases?per_page=30`)).filter((r) => !r.draft && !r.prerelease && stable(r.tag_name));
  rel.sort((a, b) => cmp(a.tag_name, b.tag_name));
  const latest = rel.at(-1)?.tag_name?.replace(/^v/, '');
  const newer = s.lastSeen ? rel.filter((r) => cmp(r.tag_name, s.lastSeen) > 0) : [];
  return {
    latest,
    items: newer.map((r) => ({ version: r.tag_name.replace(/^v/, ''), url: r.html_url, date: r.published_at?.slice(0, 10), notes: (r.body ?? '').slice(0, 1500) })),
  };
}

async function checkFeed(s) {
  const xml = await get(s.url, false);
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => ({
    title: (m[1].match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] ?? '').replace(/<!\[CDATA\[|\]\]>/g, '').trim(),
    url: m[1].match(/<link[^>]*href="([^"]+)"/)?.[1],
    date: m[1].match(/<updated>([^<]+)<\/updated>/)?.[1]?.slice(0, 10),
  }));
  const latest = entries[0]?.url ?? null;
  const seenIdx = s.lastSeen ? entries.findIndex((e) => e.url === s.lastSeen) : -1;
  const newer = s.lastSeen ? (seenIdx === -1 ? entries : entries.slice(0, seenIdx)) : [];
  return { latest, items: newer.map((e) => ({ version: e.title, url: e.url, date: e.date })) };
}

// ドキュメント目次ページのリンク一覧を比較し、新しく追加されたページ（= 新機能の可能性）を検出する
async function checkLinks(s) {
  const html = await get(s.url, false);
  const base = new URL(s.url);
  const links = [...new Set([...html.matchAll(/href="([^"#?]+)"/g)].map((m) => new URL(m[1], base).href.replace(/\/$/, '')).filter((u) => u.startsWith(s.prefix)))].sort();
  const seen = new Set(s.lastSeen ?? []);
  const newer = s.lastSeen ? links.filter((u) => !seen.has(u)) : [];
  return { latest: links, items: newer.map((u) => ({ version: '新しいページ', url: u })) };
}

const CHECKERS = { vpm: checkVpm, github: checkGithub, feed: checkFeed, links: checkLinks };
const results = [];
for (const s of watch.sources) {
  try {
    const r = await CHECKERS[s.type](s);
    results.push({ id: s.id, label: s.label, lastSeen: s.lastSeen, ...r, firstRun: !s.lastSeen });
  } catch (e) {
    results.push({ id: s.id, label: s.label, lastSeen: s.lastSeen, error: e.message, items: [] });
  }
}

if (args.has('--json')) {
  console.log(JSON.stringify(results, null, 2));
} else {
  for (const r of results) {
    if (r.error) console.log(`⚠ ${r.label}: 取得失敗 (${r.error})`);
    else if (r.firstRun) console.log(`• ${r.label}: 初回のため現在の状態を記録${Array.isArray(r.latest) ? `（${r.latest.length} ページ）` : `（${r.latest}）`}`);
    else if (!r.items.length) console.log(`✓ ${r.label}: 新着なし（${r.lastSeen}）`);
    else {
      console.log(`★ ${r.label}: ${r.items.length} 件の新着（取り込み済み ${r.lastSeen} → 最新 ${r.latest}）`);
      for (const i of r.items) console.log(`    - ${i.version}${i.date ? ` (${i.date})` : ''} ${i.url ?? ''}`);
    }
  }
}

if (args.has('--write')) {
  let changed = false;
  for (const r of results) {
    const s = watch.sources.find((x) => x.id === r.id);
    if (!r.error && r.latest && JSON.stringify(s.lastSeen) !== JSON.stringify(r.latest)) {
      s.lastSeen = r.latest;
      changed = true;
    }
  }
  // 変化がない日は書き込まない（毎日の無意味なコミットを避ける）
  if (changed) {
    watch.lastRun = new Date().toISOString().slice(0, 10);
    writeFileSync(file, JSON.stringify(watch, null, 2) + '\n');
    if (!args.has('--json')) console.log('data/watch.json を更新しました');
  } else if (!args.has('--json')) console.log('data/watch.json に変更はありません');
}
