# VRChat Gimmick Encyclopedia（VRChat アバターギミック 技術図鑑）

「やりたいこと」から「実現する仕組み」を探す、VRChat アバターギミック制作のための技術図鑑サイトです。
Unity 標準機能・VRChat SDK・Modular Avatar・制作支援ツールについて、何ができるか／どう組み合わせるかを、図解とインタラクティブデモで理解できます。

- 技術名を知らなくても「髪を揺らしたい」「他の人に触られたら反応したい」のような文章で検索できます
- 各技術に動作アニメーション・操作できるデモ・仕組み図・Inspector 風の設定解説があります
- お気に入り・閲覧履歴・比較リスト・自作の構成例はブラウザ（LocalStorage）に保存されます（アカウント不要）

**公開サイト: <https://nekokronel.github.io/Krone_GimmickStudy/>**（`main` に push されると GitHub Actions で自動ビルド・公開されます。`.github/workflows/deploy-pages.yml`）

> 本サイトは非公式の学習用図鑑です。VRChat・Unity・Modular Avatar などは各権利者の商標です。

---

## 1. 起動方法

### かんたん起動（Windows）

`start.bat` をダブルクリックします。初回は依存パッケージを自動でインストールし、ブラウザで `http://localhost:5173` が開きます。終了はコンソールで `Ctrl + C`。

- `.node/` フォルダにポータブル版 Node.js が置いてあればそれを使います（このリポジトリの作業環境ではそうしています。`.node/` は Git 管理外です）
- 無ければ PC にインストールされた Node.js を使います。Node.js が無い場合は [nodejs.org](https://nodejs.org/) から **LTS 版（22.18 以降推奨）** をインストールしてください

### コマンドで起動

```powershell
npm install
```

```powershell
npm run dev
```

ブラウザで <http://localhost:5173> を開きます。

### その他のコマンド

| コマンド | 内容 |
| --- | --- |
| `npm run dev` | 開発サーバー起動（ファイルを保存すると自動で反映） |
| `npm run validate` | 技術データの検証（ID 重複・関連技術の存在・必須項目・URL 形式・カテゴリ存在など） |
| `npm run build` | 検証 → 型チェック → 本番ビルド（`dist/` に出力） |
| `npm run preview` | ビルド結果をローカルで確認 |

`dist/` は相対パス・ハッシュルーティングで出力されるため、GitHub Pages などの静的ホスティングにそのまま置けます（`file://` での直接表示は不可。`npm run preview` などの HTTP サーバー経由で開いてください）。

---

## 2. 操作方法

| ページ | できること |
| --- | --- |
| **ホーム** | メイン検索（入力中に候補表示）、目的・カテゴリ一覧、おすすめ技術、構成例、お気に入り、最近閲覧、最近追加 |
| **技術図鑑** `#/techs` | カード一覧と検索。目的に当てはまる検索では **「まずおすすめ / 別の方法 / 応用・上級者向け」** に分けて理由付きで表示し、「追従させたい」のような曖昧な目的では具体的な目的の選択肢を出す。関連の薄い候補は折りたたみ。カテゴリ／分類／難易度／タグ／お気に入り／デモで絞り込み |
| **技術詳細** `#/tech/<id>` | 一言説明 → デモ（概念図）→ 向いている用途 → 初心者向け説明 → 主な機能・できないこと・メリット/デメリット → 使用例 → 仕組み → 設定方法（条件・手順・Inspector）→ 注意点・勘違いしやすい点 → **3 軸の難易度** → 関連/代替技術 → 公式資料・確認状態。未整備の項目は「情報未確認」と表示 |
| **やりたいこと** `#/purposes` | 目的ごとに段階別のおすすめ技術・理由・注意・作例を表示。「追従させたい」などは具体的な目的（頭に固定／手に持たせる／ワールド固定…）に分かれる |
| **構成例** `#/gimmicks` | ギミック構成図（ノードをクリックで技術詳細へ）。技術の組み合わせ検索、自分で構成例を作って保存 |
| **比較** `#/compare` | 2〜4 件を表で比較。共通点（緑・「共通」ラベル）と相違点を自動でまとめる。比較リンクのコピー・リセット |
| **お気に入り** `#/favorites` | カテゴリ別／技術分類別に分類表示、閲覧履歴（最大 30 件）、バックアップの案内 |
| **図鑑の見方** `#/about` | 確認状態の意味、難易度の評価基準、おすすめの分類、デモの位置付け |
| **データ管理** `#/data` | データ検証・品質基準の充足状況、図鑑データ編集、インポート（内容確認付き）/エクスポート（バックアップ）。**ページ下部の「データ管理モード」を ON にするとメニューに表示** されます（OFF でも URL からは開けます） |

ヒント: カードの ♡ でお気に入り、⇄ で比較リストに追加。検索欄では ↑↓ で候補選択、Enter で開きます。

---

## 3. ディレクトリ構成

```
GimmickEncyclopedia/
├─ data/                     ← 図鑑データ（ここを編集すれば内容が変わる）
│  ├─ categories.json        カテゴリ（提供元）と技術分類（kinds）
│  ├─ purposes.json          「やりたいこと」と段階別の推薦技術・理由
│  ├─ synonyms.json          検索用の同義語（しっぽ⇔尻尾、服⇔衣装 など）
│  ├─ meta.json              確認状態の定義・難易度の評価基準・品質基準の項目
│  ├─ gimmicks.json          ギミック構成例（フロー図）
│  ├─ watch.json             定期更新チェックの監視先
│  └─ techs/                 技術データ（*.json は自動で読み込まれる）
├─ docs/UPDATE_PROCEDURE.md  定期更新（更新候補の作成）の手順
├─ scripts/                  データ検証・更新チェックの CLI
├─ .github/workflows/        GitHub Pages 公開（main）と、更新候補・PR の検証
├─ src/
│  ├─ types.ts               データ型（スキーマ）
│  ├─ lib/                   データ読込・検索ロジック・検証・LocalStorage・アイコン
│  ├─ components/            カード、推薦パネル、フロー図、Inspector、検索ボックス、エラー画面など
│  ├─ demos/                 インタラクティブデモ（SVG / Canvas）
│  └─ pages/                 各ページ
└─ start.bat                 Windows 用起動スクリプト
```

使用技術: React 19 / TypeScript / Vite / Tailwind CSS v4 / Lucide Icons / React Router（HashRouter）。図解とデモは SVG と Canvas で実装しています。

---

## 4. 技術データの追加方法

### 方法 A: JSON ファイルを編集する（共有・恒久的な追加）

1. `data/techs/` の既存ファイルに追記するか、新しい `*.json`（配列）を作ります。新しいファイルは**プログラムを変更せず自動で読み込まれます**。
2. 下の「最小構成」をコピーして書き換えます。
3. `npm run validate` でエラーが無いことを確認します（`npm run dev` 中ならブラウザに即反映）。

最小構成:

```json
{
  "id": "my-new-tech",
  "name": "表示名",
  "category": "vrchat",
  "kinds": ["interaction"],
  "provider": "VRChat",
  "summary": "一行の説明",
  "tags": ["接触"],
  "difficulty": 2,
  "source": { "status": "unverified", "checkedAt": "2026-12-01", "note": "未確認" },
  "addedAt": "2026-12-01",
  "updatedAt": "2026-12-01"
}
```

### 方法 B: サイト上で編集する（自分のブラウザ内）

ページ下部の「データ管理モード」を ON →「データ管理 → 図鑑データ編集」で、既存の技術を選んで編集、または「テンプレートから新規」で追加します。入力中に検証され、エラーがあると保存できません。
保存内容は LocalStorage に入り、基本データに上書き表示されます。共有したい場合は「インポート / エクスポート → 編集・追加した技術のみ」でダウンロードし、`data/techs/` に置いてください。

### 技術データの項目

`*` は必須。存在しない項目は詳細ページで自動的に非表示（品質基準の項目は「情報未確認」と表示）になります。型の正式な定義は `src/types.ts` を参照。

| 項目 | 型 | 説明 |
| --- | --- | --- |
| `id`* | string | 半角英小文字・数字・ハイフン。重複不可。URL になる |
| `name`* | string | 図鑑での表示名 |
| `officialName` | string | 正式名称（クラス名など） |
| `aliases` | string[] | 別名・略称・俗称（検索対象） |
| `category`* | string | `categories.json` の `categories[].id`（unity / vrchat / ma / tools） |
| `kinds`* | string[] | `categories.json` の `kinds[].id`（技術分類。先頭が主分類） |
| `provider`* | string | 提供元 |
| `icon` | string | Lucide アイコン名（`src/lib/icons.tsx` に登録済みのもの） |
| `summary`* | string | 一言説明 |
| `beginner` | string | 初心者向けの説明（専門用語を使わずに） |
| `description` | string | 詳細説明 |
| `howItWorks` | string | 仕組み（どう動くのか） |
| `capabilities` / `limitations` | string[] | 主な機能／できないこと・制限事項 |
| `merits` / `demerits` | string[] | メリット／デメリット |
| `requirements` | string[] | 使用するための条件・必要な環境 |
| `setupSteps` | string[] | 基本的な設定手順 |
| `misconceptions` | string[] | 初心者が勘違いしやすい点 |
| `examples` / `useCases` | string[] | 具体的な使用例／代表的な用途 |
| `purposes` | string[] | 関連する目的 ID（`purposes.json`） |
| `keywords` | string[] | 初心者が使いそうな検索語（例: 「揺らす」「なでる」） |
| `tags`* | string[] | タグ（カードには先頭 2 つを表示） |
| `difficulty`* | 1〜5 | 総合の難易度（カード・並び替え用） |
| `difficultyDetail` | `{concept, setup, application}` | 3 軸の難易度（各 1〜5）。基準は `data/meta.json` の `difficultyAxes` |
| `prerequisites` | string[] | 先に知っておくと良い技術（技術 ID または自由文） |
| `settings` | object[] | Inspector 項目 `{ name, type?, default?, description, effect?, inDemo? }` |
| `cautions` / `performance` | string[] | 注意点／パフォーマンス上の注意 |
| `related` / `alternatives` | string[] | 関連技術／代替技術の ID（存在チェックあり） |
| `environment` | string[] | 対応環境（例: `PC`, `Android`） |
| `vrchatConditions` | string | VRChat での利用条件 |
| `docs` | `{label,url}[]` | 公式資料 |
| `flow` | `{label,techId?,note?}[][]` | 仕組み図。外側の配列が段、内側が同じ段に並ぶノード |
| `demo` | `{type, config?}` | デモ種類（下表）と初期設定 |
| `beforeAfter` | `{before, after}` | 使う前／使った後の比較文 |
| `source`* | object | 情報の確認状態（下記） |
| `deprecation` | `{status, note?}` | `active` / `legacy` / `deprecated` |
| `featured` | boolean | ホームの「おすすめ」に表示 |
| `addedAt`* / `updatedAt`* | `YYYY-MM-DD` | 登録日／更新日 |

#### 情報の確認状態（`source.status`）

| `status` | 表示 | 意味 |
| --- | --- | --- |
| `behavior-tested` | 動作検証済み | 実際の動作を確認した |
| `setup-tested` | 設定検証済み | Unity 上で設定方法を検証した |
| `spec` | 仕様確認済み | 具体的な機能・設定項目まで公式ドキュメントと照合した |
| `official` | 公式情報確認済み | 公式ドキュメントで基本的な仕様を確認した |
| `partial` | 一部確認済み | 存在・一部の設定名などだけを確認した |
| `unverified` | 未確認 | 照合していない。確定情報として扱わない |

`setup-tested` / `behavior-tested` は、人が実際に検証した場合にだけ付けてください（自動更新では付けません）。旧形式の `verified` は読み込み時に `spec` として扱われます。あわせて `checkedAt`（確認日）、`version`（確認バージョン）、`sources`（出典 URL）、`note`（備考）を記録してください。表示名と説明文は `data/meta.json` で変更できます。

**現状**: Unity 上・VRChat 上での検証はまだ行っていないため、`setup-tested` / `behavior-tested` の技術はありません。公式ドキュメントとの照合、Modular Avatar のソースコード、VRChat SDK の DLL による確認までです。

### デモの種類（`demo.type`）

デモは仕組みを理解するための概念図・簡易シミュレーションで、詳細ページにもその旨を表示しています。

| type | 内容 | config |
| --- | --- | --- |
| `physbone` | ボーンの揺れ・掴み・Limit・Collider | `collider: true` |
| `constraint` | Parent/Position/Rotation/Scale/Aim、Weight・持ち替え | `mode`, `vrc: true`（Smoothing/Freeze） |
| `contact` | Sender/Receiver、タグ・Allow Self/Others・Receiver Type | – |
| `particle` / `trail` / `line` | エフェクト | – |
| `animator` | ステート遷移（Has Exit Time 等） | `mode: "clip"` でタイムライン |
| `parameter-driver` | Parameter Driver による排他制御 | – |
| `blendtree` | 1D Blend Tree | – |
| `menu-toggle` | Expressions Menu / MA Menu Item | `ma: true`, `showBits: true` |
| `layers` | Playable Layers | `highlight`, `merge: true` |
| `blendshape` | 表情シェイプキー | `sync: true`（Blendshape Sync） |
| `transform` / `hierarchy` | Transform／親子関係 | `mode: "active"` |
| `material` | 色・発光 | `mode: "shader"` / `"swap"` |
| `merge-armature` | 衣装統合 | `mode: "proxy"`（Bone Proxy） |
| `headchop` / `raycast` / `rigidbody` / `audio` | 各機能 | rigidbody は `mode` |

新しいデモを作る場合: `src/demos/` にコンポーネントを作り、`src/demos/index.tsx` の `DEMOS` と `src/lib/validate.ts` の `DEMO_TYPES`、`src/types.ts` の `DemoType` に追加します。

### 目的（やりたいこと）の追加

`data/purposes.json` に追加します。

```json
{
  "id": "world-fixed", "parent": "follow", "label": "ワールドに固定したい", "icon": "Anchor",
  "description": "…", "note": "注意書き（できないこと・誤解しやすい点）",
  "keywords": ["ワールド", "固定", "置きたい"],
  "techs": [
    { "id": "ma-world-fixed-object", "tier": "recommended", "reason": "なぜおすすめか" },
    { "id": "ma-reactive-move", "tier": "alternative", "reason": "…" },
    { "id": "vrc-constraints", "tier": "advanced", "reason": "…" }
  ],
  "gimmicks": ["…"], "tips": ["…"]
}
```

- `tier`: `recommended`（まずおすすめ）/ `alternative`（別の方法）/ `advanced`（応用・上級者向け）。省略時は `recommended`。
- 曖昧な目的には `subPurposes`（具体的な子の目的 ID の配列）を、子の目的には `parent` を付けます。検索で親の目的に当てはまると、子の目的が「もう少し具体的に」の選択肢として表示されます。
- `keywords` は検索文に含まれていると反応する語です（「揺ら」「なで」のように活用前の短い形がおすすめ）。言い換えは `data/synonyms.json` のグループに追加すると、すべての目的・技術の検索に効きます。

**構成例**は `data/gimmicks.json`、**カテゴリ・技術分類**は `data/categories.json` に追加します。

### 検索の仕組み

形態素解析は使わず、全角/半角・カタカナ/ひらがなを正規化し、`data/synonyms.json` で言い換えを広げたうえで、

1. 目的の `keywords` との一致度で「目的」を判定し（同じ同義語グループは 1 回として数える）、
2. 最も一致した目的の推薦（`tier` 別）を「まずおすすめ / 別の方法 / 応用」として、理由付きで表示します。2 番目以降の目的は 1 段階下げて加えます（兄弟の目的は除外）。
3. 個別の技術は名前・別名・キーワード・タグ・説明文・作例との一致でスコアを付け、関連の薄い候補は折りたたみます。

ロジックは `src/lib/search.ts`、語彙はすべて `data/` にあります。ヒットしにくい言い回しがあれば、まず `synonyms.json` か目的の `keywords` に語を追加してください。

---

## 5. 新しい情報の定期取り込み（更新候補 → 人が確認 → 公開）

公式の更新元を毎日チェックし、図鑑に未反映の新情報を**更新候補**として作ります。AI が確認なしに `main` を書き換えて公開することはありません。

```
公式の変更を検知 → AI が公式ページを読んで更新候補を作成 → データ検証・ビルド
→ data-update/日付 ブランチに push（ここで自動処理は終了。CI でも検証・ビルド）
→ 人が GitHub で差分を確認 → 問題なければプルリクエストを作って main にマージ → GitHub Pages に公開
```

- `data/watch.json` … 監視する公式の更新元と、取り込み済みの最新版（`lastSeen`）。VRChat SDK（公式 VPM 一覧・リリースノート）、Modular Avatar / NDMF / Gesture Manager（GitHub Releases）、VRChat・MA のドキュメント目次（新しいページ = 新機能の可能性）
- `npm run check-updates` … 新着を一覧表示（`-- --write` で取り込み済みとして記録、`-- --json` で JSON 出力）
- `docs/UPDATE_PROCEDURE.md` … 更新候補の作り方と原則（公式情報のみ・推測で書かない・確認状態を盛らない・`main` に push しない）

Claude デスクトップアプリの定期タスク「【毎日】ギミック図鑑の新情報取り込み」が毎朝この手順を実行し、確認用の比較 URL を報告します。未確認の更新候補ブランチが残っている間は、新しい候補を作りません。確認後、不要になったブランチは GitHub 上で削除してください。

---

## 6. データ保存とバックアップ

お気に入り・閲覧履歴・比較リスト・自作の構成例・編集データは、このブラウザの LocalStorage（キー `vge:v1:*`）にだけ保存されます。サイトデータの消去などで失われるため、「データ管理 → インポート / エクスポート」（ページ下部の「データのバックアップ」からも開けます）で定期的に保存してください。最後のバックアップ日時が表示され、2 週間以上空くとお気に入りページで案内が出ます。

- **インポート**: 読み込む前に、件数・新規/上書きされる技術・検証エラーを確認できます。「追加・上書き」か「置き換え」を選んでから読み込みます。不正な JSON や形式違い、存在しない ID の参照があるファイルは読み込みません。
- **データが壊れていた場合**: 読み込める部分だけを復元して起動し、通知を表示します。壊れた元データは `vge:v1:broken:*` に退避されます。表示中にエラーが起きた場合はエラー画面から、保存データの退避・消去ができます。
