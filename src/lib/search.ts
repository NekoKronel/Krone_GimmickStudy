// 検索エンジン。技術名だけでなく「髪を揺らしたい」のような文章からも候補を探す。
// 方針: 形態素解析は使わず、データ中の語（キーワード・タグ・目的の語・同義語）が
// クエリに含まれるか／クエリが語に含まれるかを調べ、根拠（reason）付きでスコアを積む。
// 語彙はすべて data/（purposes.json・synonyms.json・技術の keywords）にあり、ここはロジックのみ。
import type { Gimmick, Purpose, Tech, Tier } from '../types';
import type { Db } from './data';
import synonymsJson from '../../data/synonyms.json';

/** 全角→半角・小文字化・カタカナ→ひらがな・空白/記号除去 */
export function norm(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s・、。,.!！?？「」『』()（）/／]/g, '');
}

const SYN_GROUPS: string[][] = (synonymsJson.groups as string[][]).map((g) => g.map(norm).filter(Boolean));
/** 語 → 所属する同義語グループ番号 */
const SYN_INDEX = new Map<string, number>();
SYN_GROUPS.forEach((g, i) => g.forEach((w) => SYN_INDEX.has(w) || SYN_INDEX.set(w, i)));

/** クエリに含まれる同義語グループの語をすべて加えた検索用文字列 */
export function expand(q: string): string {
  const extra: string[] = [];
  for (const g of SYN_GROUPS) if (g.some((w) => q.includes(w))) extra.push(...g);
  return extra.length ? `${q}|${extra.join('|')}` : q;
}

export interface SearchHit {
  tech: Tech;
  score: number;
  reasons: string[];
}

export interface Recommendation {
  tech: Tech;
  tier: Tier;
  reasons: string[];
}

export interface SearchOutput {
  hits: SearchHit[];
  /** 一致した目的（関連度順） */
  purposes: Purpose[];
  /** 推薦の主となる目的 */
  primary: Purpose[];
  /** 段階別の推薦 */
  tiers: Record<Tier, Recommendation[]>;
  /** 曖昧な目的のときに提示する、より具体的な目的 */
  refine: Purpose[];
  gimmicks: Gimmick[];
}

export const TIER_ORDER: Tier[] = ['recommended', 'alternative', 'advanced'];
export const TIER_LABEL: Record<Tier, { label: string; desc: string }> = {
  recommended: { label: 'まずおすすめ', desc: '初心者が最初に選ぶとよい方法' },
  alternative: { label: '別の方法', desc: '状況によってはこちらが合う方法・組み合わせる技術' },
  advanced: { label: '応用・上級者向け', desc: '細かく制御したい場合や発展的な使い方' },
};

/** a が b を含む、または（b が 2 文字以上で）b が a を含む */
function mutual(q: string, term: string): 'q-in-term' | 'term-in-q' | null {
  if (!term) return null;
  if (term.includes(q)) return 'q-in-term';
  if (term.length >= 2 && q.includes(term)) return 'term-in-q';
  if (term.length === 1 && q.length >= 2 && q.includes(term)) return 'term-in-q';
  return null;
}

/** 目的ごとの一致度（同じ同義語グループの語は 1 回として数える） */
function matchPurposes(db: Db, q: string): { purpose: Purpose; score: number; words: string[] }[] {
  const ex = expand(q);
  const res: { purpose: Purpose; score: number; words: string[] }[] = [];
  for (const p of db.purposes) {
    const keys = new Set<string>();
    const words: string[] = [];
    let score = 0;
    const nl = norm(p.label);
    if (q.length >= 2 && (nl.includes(q) || q.includes(nl))) {
      score += 2;
      words.push(p.label);
    }
    for (const k of p.keywords) {
      const nk = norm(k);
      if (!nk || !ex.includes(nk)) continue;
      const key = SYN_INDEX.has(nk) ? `g${SYN_INDEX.get(nk)}` : nk;
      if (keys.has(key)) continue;
      keys.add(key);
      words.push(k);
      score += 1;
    }
    if (score > 0) res.push({ purpose: p, score, words });
  }
  return res.sort((a, b) => b.score - a.score);
}

function scoreWord(db: Db, t: Tech, q: string): { score: number; reasons: [number, string][] } {
  let score = 0;
  const weighted: [number, string][] = [];
  const add = (s: number, r: string) => {
    score += s;
    if (!weighted.some(([, x]) => x === r)) weighted.push([s, r]);
  };
  const ex = expand(q);

  // 名前・正式名称・別名
  for (const n of [t.name, t.officialName ?? '', ...(t.aliases ?? [])]) {
    const nn = norm(n);
    if (!nn) continue;
    if (nn === q) { add(220, `名前「${n}」に完全一致`); break; }
    const m = mutual(q, nn);
    if (m === 'q-in-term') { add(90, `名前「${n}」に部分一致`); break; }
    if (m === 'term-in-q' && nn.length >= 3) { add(60, `「${n}」を含む`); break; }
  }
  // キーワード・タグ（同義語展開した文字列でも照合）
  for (const k of t.keywords ?? []) {
    const nk = norm(k);
    const m = mutual(q, nk) ?? (nk.length >= 2 && ex.includes(nk) ? 'term-in-q' : null);
    if (m) add(m === 'term-in-q' ? 30 : 22, `キーワード「${k}」に一致`);
  }
  for (const tag of t.tags) {
    const nt = norm(tag);
    if (mutual(q, nt) || (nt.length >= 2 && ex.includes(nt))) add(25, `タグ「${tag}」に一致`);
  }
  const cat = db.categoryMap.get(t.category);
  if (cat && (mutual(q, norm(cat.name)) || mutual(q, norm(cat.short)))) add(20, `カテゴリ「${cat.short}」`);
  for (const k of t.kinds) {
    const kind = db.kindMap.get(k);
    if (kind && mutual(q, norm(kind.name)) === 'q-in-term') add(20, `分類「${kind.name}」`);
  }
  if (q.length >= 2) {
    const body = norm([t.summary, t.beginner ?? '', t.description ?? '', ...(t.examples ?? []), ...(t.useCases ?? []), ...(t.capabilities ?? [])].join(' '));
    if (body.includes(q)) add(15, '説明・使用例に記載');
  }
  return { score, reasons: weighted };
}

export function search(db: Db, query: string): SearchOutput {
  const empty: Record<Tier, Recommendation[]> = { recommended: [], alternative: [], advanced: [] };
  const words = query.split(/[\s　]+/).map(norm).filter(Boolean);
  if (!words.length) return { hits: db.techs.map((tech) => ({ tech, score: 0, reasons: [] })), purposes: [], primary: [], tiers: empty, refine: [], gimmicks: [] };
  const whole = norm(query);

  // 1. 目的の判定（複数語なら語ごとの結果も合算）
  const pm = new Map<string, { purpose: Purpose; score: number; words: string[] }>();
  for (const q of words.length > 1 ? [whole, ...words] : [whole]) {
    for (const r of matchPurposes(db, q)) {
      const cur = pm.get(r.purpose.id);
      if (!cur || cur.score < r.score) pm.set(r.purpose.id, r);
    }
  }
  const matched = [...pm.values()].sort((a, b) => b.score - a.score);
  const top = matched[0]?.score ?? 0;
  // 子の目的が一致したら、親の目的より優先する
  const relevant = matched.filter((m) => m.score >= top * 0.5);
  const childIds = new Set(relevant.filter((m) => m.purpose.parent).map((m) => m.purpose.parent!));
  const ranked = relevant.filter((m) => !(childIds.has(m.purpose.id) && relevant.some((c) => c.purpose.parent === m.purpose.id && c.score >= m.score)));
  const best = ranked[0]?.score ?? 0;
  const primary = ranked.filter((m) => m.score === best);
  // 同じ親を持つ兄弟の目的（例: 「頭に固定」と「ワールドに固定」）は別の選択肢なので、副次候補にしない
  const primaryParents = new Set(primary.map((m) => m.purpose.parent).filter(Boolean));
  // 主目的の子（具体化の選択肢として別途提示する）も副次候補にしない
  const primaryIds = new Set(primary.map((m) => m.purpose.id));
  const secondary = ranked.filter(
    (m) => m.score !== best && !(m.purpose.parent && (primaryParents.has(m.purpose.parent) || primaryIds.has(m.purpose.parent))),
  );

  // 2. 作例（構成例）の一致
  const gimmicks = db.gimmicks.filter((g) => {
    const hay = norm([g.name, g.summary, ...(g.keywords ?? [])].join(' '));
    return words.some((w) => w.length >= 2 && hay.includes(w)) || (g.keywords ?? []).some((k) => expand(whole).includes(norm(k)));
  });

  // 3. 段階別の推薦（主目的はそのまま、副目的は「別の方法」以下に下げる）
  const recMap = new Map<string, Recommendation>();
  const order = (t: Tier) => TIER_ORDER.indexOf(t);
  const push = (techId: string, tier: Tier, reason: string) => {
    const tech = db.techMap.get(techId);
    if (!tech) return;
    const cur = recMap.get(techId);
    if (!cur) recMap.set(techId, { tech, tier, reasons: [reason] });
    else {
      if (order(tier) < order(cur.tier)) cur.tier = tier;
      if (!cur.reasons.includes(reason)) cur.reasons.push(reason);
    }
  };
  for (const m of primary) for (const r of m.purpose.techs) push(r.id, r.tier ?? 'recommended', `「${m.purpose.label}」という目的に一致: ${r.reason}`);
  for (const m of secondary) for (const r of m.purpose.techs) {
    const t = r.tier ?? 'recommended';
    if (t === 'advanced') continue;
    push(r.id, t === 'recommended' ? 'alternative' : 'advanced', `「${m.purpose.label}」という目的にも関連: ${r.reason}`);
  }
  for (const g of gimmicks) for (const id of g.techs) if (recMap.has(id)) recMap.get(id)!.reasons.push(`「${g.name}」の作例で使用`);
  const tiers: Record<Tier, Recommendation[]> = { recommended: [], alternative: [], advanced: [] };
  for (const r of recMap.values()) tiers[r.tier].push(r);

  // 4. 曖昧な目的の具体化（主目的が子の目的を持ち、子が一致していない場合）
  const refine = primary
    .filter((m) => m.purpose.subPurposes?.length)
    .flatMap((m) => m.purpose.subPurposes!.map((id) => db.purposeMap.get(id)).filter((p): p is Purpose => !!p));

  // 5. 個別の技術のスコア
  const map = new Map<string, SearchHit>();
  for (const t of db.techs) {
    let total = 0;
    const all: [number, string][] = [];
    for (const w of words) {
      const r = scoreWord(db, t, w);
      total += r.score;
      for (const x of r.reasons) if (!all.some(([, y]) => y === x[1])) all.push(x);
    }
    const rec = recMap.get(t.id);
    if (rec) {
      const boost = rec.tier === 'recommended' ? 120 : rec.tier === 'alternative' ? 70 : 40;
      total += boost;
      all.push([boost, rec.reasons[0]]);
    }
    for (const g of gimmicks) if (g.techs.includes(t.id)) { total += 10; all.push([10, `「${g.name}」の作例で使用`]); }
    if (total > 0) map.set(t.id, { tech: t, score: total, reasons: all.sort((a, b) => b[0] - a[0]).map(([, r]) => r) });
  }
  // 名前で強く一致した技術と組み合わせて使う技術
  for (const h of [...map.values()].filter((h) => h.score >= 90)) {
    for (const rid of h.tech.related ?? []) {
      const rt = db.techMap.get(rid);
      if (!rt) continue;
      const cur = map.get(rid) ?? { tech: rt, score: 0, reasons: [] };
      cur.score += 8;
      const r = `「${h.tech.name}」と組み合わせて使う技術`;
      if (!cur.reasons.includes(r)) cur.reasons.push(r);
      map.set(rid, cur);
    }
  }
  const hits = [...map.values()].sort((a, b) => b.score - a.score);
  return { hits, purposes: matched.map((m) => m.purpose), primary: primary.map((m) => m.purpose), tiers, refine, gimmicks };
}
