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

/** 情報の正確性に関するメタ情報 */
export interface SourceInfo {
  /**
   * verified   : 公式ドキュメントと照合済み
   * partial    : 一部（コンポーネントの存在・主要設定名など）を照合済み
   * unverified : 未照合（AI/編集者の知識ベース）。確定情報として扱わない
   */
  status: 'verified' | 'partial' | 'unverified';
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
  /** 1(やさしい)〜5(むずかしい) */
  difficulty: 1 | 2 | 3 | 4 | 5;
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

export interface PurposeTechRef {
  id: string;
  reason: string;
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
