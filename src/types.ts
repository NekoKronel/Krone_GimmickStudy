// =============================================================
// データ型定義
// data/ 配下の JSON はこの型に従う。項目は基本的に任意（optional）で、
// 存在しない項目は詳細ページで自動的に非表示になる。
// =============================================================

/** 大分類（提供元ベース）。data/categories.json に定義 */
export type CategoryId = string;
/** 技術分類（機能ベース）。data/categories.json の kinds に定義 */
export type KindId = string;

export interface Category {
  id: CategoryId;
  name: string;
  short: string;
  description: string;
  /** Tailwind に依存しない HEX カラー */
  color: string;
  icon: string;
}

export interface Kind {
  id: KindId;
  name: string;
  color: string;
  icon: string;
  description?: string;
}

export interface LinkRef {
  label: string;
  url: string;
}

export interface SettingItem {
  /** Inspector 上の表示名 */
  name: string;
  /** 型の目安: bool / float / enum / object / list など */
  type?: string;
  /** 既定値（確認できたもののみ） */
  default?: string;
  description: string;
  /** 値を変えた時の影響・コツ */
  effect?: string;
  /** デモ内で同名のコントロールがある場合 true */
  inDemo?: boolean;
}

/**
 * 情報の確認状態（意味・表示は data/meta.json の statuses で定義）
 * official        : 公式情報確認済み（公式ドキュメントで基本的な仕様を確認）
 * spec            : 仕様確認済み（具体的な機能・設定項目まで公式で確認）
 * setup-tested    : 設定検証済み（Unity 上で設定方法を検証）
 * behavior-tested : 動作検証済み（実際の動作を確認）
 * partial         : 一部確認済み（情報の一部のみ確認）
 * unverified      : 未確認（確定情報として扱わない）
 * verified        : 旧形式。読み込み時に spec として扱う
 */
export type SourceStatus = 'official' | 'spec' | 'setup-tested' | 'behavior-tested' | 'partial' | 'unverified';

/** 情報の正確性に関するメタ情報 */
export interface SourceInfo {
  status: SourceStatus | 'verified';
  checkedAt?: string;
  /** 対応・確認バージョン（例: "VRChat SDK 3.10.4"） */
  version?: string;
  sources?: LinkRef[];
  note?: string;
}

export interface Deprecation {
  status: 'active' | 'legacy' | 'deprecated';
  note?: string;
}

/** フロー図のノード。techId があればクリックで詳細へ */
export interface FlowNode {
  label: string;
  techId?: string;
  note?: string;
}
/** 段（列）ごとのノード配列。同じ段に複数あると分岐/並列を表す */
export type Flow = FlowNode[][];

export type DemoType =
  | 'physbone'
  | 'constraint'
  | 'contact'
  | 'particle'
  | 'trail'
  | 'line'
  | 'animator'
  | 'menu-toggle'
  | 'blendshape'
  | 'transform'
  | 'hierarchy'
  | 'raycast'
  | 'rigidbody'
  | 'blendtree'
  | 'material'
  | 'audio'
  | 'merge-armature'
  | 'headchop'
  | 'parameter-driver'
  | 'layers';

export interface DemoConfig {
  type: DemoType;
  /** デモごとの初期設定。各デモコンポーネントが解釈する */
  config?: Record<string, unknown>;
}

export interface Tech {
  id: string;
  /** 図鑑での表示名 */
  name: string;
  /** 正式名称（コンポーネント名・クラス名など） */
  officialName?: string;
  /** 別名・略称・俗称 */
  aliases?: string[];
  category: CategoryId;
  kinds: KindId[];
  provider: string;
  /** lucide アイコン名（src/lib/icons.ts のマップにあるもの） */
  icon?: string;
  /** 一行説明 */
  summary: string;
  /** 概要（数行） */
  description?: string;
  capabilities?: string[];
  limitations?: string[];
  examples?: string[];
  useCases?: string[];
  /** 目的（data/purposes.json の id） */
  purposes?: string[];
  /** 初心者が使いそうな検索語 */
  keywords?: string[];
  tags: string[];
  /** 1(やさしい)〜5(むずかしい)。総合値（カード・並び替え用） */
  difficulty: 1 | 2 | 3 | 4 | 5;
  /** 3 軸の難易度（評価基準は data/meta.json の difficultyAxes） */
  difficultyDetail?: { concept: Level; setup: Level; application: Level };
  /** 初心者向けの説明（専門用語を使わずに） */
  beginner?: string;
  /** 仕組み（どう動くのか）の文章説明 */
  howItWorks?: string;
  merits?: string[];
  demerits?: string[];
  /** 使用するための条件・必要な環境 */
  requirements?: string[];
  /** 基本的な設定手順 */
  setupSteps?: string[];
  /** 初心者が勘違いしやすい点 */
  misconceptions?: string[];
  /** 必要な知識（技術IDまたは自由文） */
  prerequisites?: string[];
  settings?: SettingItem[];
  cautions?: string[];
  performance?: string[];
  related?: string[];
  alternatives?: string[];
  /** 対応環境（PC / Android(Quest) / iOS など） */
  environment?: string[];
  /** VRChat での利用条件 */
  vrchatConditions?: string;
  docs?: LinkRef[];
  /** 仕組みのフロー図 */
  flow?: Flow;
  demo?: DemoConfig;
  beforeAfter?: { before: string; after: string };
  images?: string[];
  videos?: string[];
  source: SourceInfo;
  deprecation?: Deprecation;
  featured?: boolean;
  addedAt: string;
  updatedAt: string;
}

export type Level = 1 | 2 | 3 | 4 | 5;

/** 推薦の段階: まずおすすめ / 別の方法 / 応用・上級者向け（省略時は recommended） */
export type Tier = 'recommended' | 'alternative' | 'advanced';

export interface PurposeTechRef {
  id: string;
  reason: string;
  tier?: Tier;
}

export interface Purpose {
  id: string;
  label: string;
  icon: string;
  description: string;
  keywords: string[];
  techs: PurposeTechRef[];
  gimmicks?: string[];
  tips?: string[];
  /** 曖昧な目的を具体化した子の目的 ID（検索時に「もう少し詳しく」として提示） */
  subPurposes?: string[];
  /** 子の目的の場合、親の目的 ID */
  parent?: string;
  /** 注意書き（できないこと・誤解しやすい点） */
  note?: string;
}

export interface StatusDef {
  id: SourceStatus;
  label: string;
  short: string;
  icon: string;
  color: string;
  description: string;
}

export interface Meta {
  statuses: StatusDef[];
  difficultyAxes: { id: 'concept' | 'setup' | 'application'; label: string; description: string; levels: string[] }[];
  /** 情報の最低品質基準として揃えたい項目（詳細ページで未整備の項目を表示） */
  qualityFields: { key: keyof Tech; label: string }[];
}

export interface Gimmick {
  id: string;
  name: string;
  icon: string;
  summary: string;
  difficulty: 1 | 2 | 3 | 4 | 5;
  techs: string[];
  flow: Flow;
  steps?: string[];
  notes?: string[];
  /** VRChat で正しく動かすために確認する点 */
  checklist?: string[];
  keywords?: string[];
  /** ユーザーが作成した構成（LocalStorage 保存） */
  custom?: boolean;
}

export interface DataError {
  level: 'error' | 'warning';
  file: string;
  id?: string;
  message: string;
}
