// 検索エンジン。技術名だけでなく「髪を揺らしたい」のような文章からも候補を探す。
// 方針: 形態素解析は使わず、データ中の語（キーワード・タグ・目的の語）が
// クエリに含まれるか／クエリが語に含まれるかを調べ、根拠（reason）付きでスコアを積む。
import type { Gimmick, Purpose, Tech } from '../types';
import type { Db } from './data';

/** 全角→半角・小文字化・カタカナ→ひらがな・空白/記号除去 */
export function norm(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s・、。,.!！?？「」『』()（）/／]/g, '');
}

export interface SearchHit {
  tech: Tech;
  score: number;
  reasons: string[];
}

export interface SearchOutput {
  hits: SearchHit[];
  purposes: Purpose[];
  gimmicks: Gimmick[];
}

/** a が b を含む、または（b が 2 文字以上で）b が a を含む */
function mutual(q: string, term: string): 'q-in-term' | 'term-in-q' | null {
  if (!term) return null;
  if (term.includes(q) && q.length >= 1) return 'q-in-term';
  if (term.length >= 2 && q.includes(term)) return 'term-in-q';
  if (term.length === 1 && q.length >= 2 && q.includes(term)) return 'term-in-q';
  return null;
}

function matchPurposes(db: Db, q: string): Map<string, string[]> {
  const res = new Map<string, string[]>();
  for (const p of db.purposes) {
    const words: string[] = [];
    if (mutual(q, norm(p.label)) === 'q-in-term' && q.length >= 2) words.push(p.label);
    for (const k of p.keywords) {
      const nk = norm(k);
      if (nk.length >= 1 && q.includes(nk)) words.push(k);
    }
    if (words.length) res.set(p.id, words);
  }
  return res;
}

function scoreWord(db: Db, t: Tech, q: string, purposeHits: Map<string, string[]>): { score: number; reasons: string[] } {
  let score = 0;
  const weighted: [number, string][] = [];
  const add = (s: number, r: string) => {
    score += s;
    if (!weighted.some(([, x]) => x === r)) weighted.push([s, r]);
  };

  // 名前・正式名称・別名
  const names = [t.name, t.officialName ?? '', ...(t.aliases ?? [])];
  for (const n of names) {
    const nn = norm(n);
    if (!nn) continue;
    if (nn === q) { add(220, `名前「${n}」に完全一致`); break; }
    const m = mutual(q, nn);
    if (m === 'q-in-term') { add(90, `名前「${n}」に部分一致`); break; }
    if (m === 'term-in-q' && nn.length >= 3) { add(60, `「${n}」を含む`); break; }
  }
  // キーワード・タグ
  for (const k of t.keywords ?? []) {
    const m = mutual(q, norm(k));
    if (m) { add(m === 'term-in-q' ? 35 : 25, `キーワード「${k}」`); }
  }
  for (const tag of t.tags) {
    const m = mutual(q, norm(tag));
    if (m) add(30, `タグ「${tag}」`);
  }
  // カテゴリ・分類
  const cat = db.categoryMap.get(t.category);
  if (cat && (mutual(q, norm(cat.name)) || mutual(q, norm(cat.short)))) add(20, `カテゴリ「${cat.short}」`);
  for (const k of t.kinds) {
    const kind = db.kindMap.get(k);
    if (kind && mutual(q, norm(kind.name)) === 'q-in-term') add(20, `分類「${kind.name}」`);
  }
  // 目的
  for (const [pid, words] of purposeHits) {
    const p = db.purposeMap.get(pid)!;
    const idx = p.techs.findIndex((r) => r.id === t.id);
    if (idx >= 0) add(70 - idx * 6 + words.length * 4, `目的「${p.label}」（${words.map((w) => `「${w}」`).join('')}）: ${p.techs[idx].reason}`);
    else if (t.purposes?.includes(pid)) add(20, `目的「${p.label}」に関連`);
  }
  // 本文
  if (q.length >= 2) {
    const body = norm([t.summary, t.description ?? '', ...(t.examples ?? []), ...(t.useCases ?? []), ...(t.capabilities ?? [])].join(' '));
    if (body.includes(q)) add(15, '説明・使用例に記載');
  }
  // 影響の大きい根拠から表示する
  const reasons = weighted.sort((a, b) => b[0] - a[0]).map(([, r]) => r);
  return { score, reasons };
}

export function search(db: Db, query: string): SearchOutput {
  const words = query.split(/[\s　]+/).map(norm).filter(Boolean);
  if (!words.length) return { hits: db.techs.map((tech) => ({ tech, score: 0, reasons: [] })), purposes: [], gimmicks: [] };

  const whole = norm(query);
  const purposeHits = matchPurposes(db, whole);
  const map = new Map<string, SearchHit>();

  for (const t of db.techs) {
    let total = 0;
    const reasons: string[] = [];
    for (const w of words) {
      const r = scoreWord(db, t, w, words.length > 1 ? matchPurposes(db, w) : purposeHits);
      total += r.score;
      for (const x of r.reasons) if (!reasons.includes(x)) reasons.push(x);
    }
    if (total > 0) map.set(t.id, { tech: t, score: total, reasons });
  }

  // 関連技術ボーナス: 名前で強く一致した技術の関連技術も少しだけ候補にする
  const strong = [...map.values()].filter((h) => h.score >= 80);
  for (const h of strong) {
    for (const rid of h.tech.related ?? []) {
      const rt = db.techMap.get(rid);
      if (!rt) continue;
      const cur = map.get(rid) ?? { tech: rt, score: 0, reasons: [] };
      cur.score += 8;
      const r = `「${h.tech.name}」の関連技術`;
      if (!cur.reasons.includes(r)) cur.reasons.push(r);
      map.set(rid, cur);
    }
  }

  const hits = [...map.values()].sort((a, b) => b.score - a.score);
  const purposes = [...purposeHits.keys()].map((id) => db.purposeMap.get(id)!).filter(Boolean);
  const gimmicks = db.gimmicks.filter((g) => {
    const hay = norm([g.name, g.summary, ...(g.keywords ?? [])].join(' '));
    return words.some((w) => hay.includes(w)) || (g.keywords ?? []).some((k) => whole.includes(norm(k)));
  });
  return { hits, purposes, gimmicks };
}
