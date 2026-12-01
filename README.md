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
| **技術図鑑** `#/techs` | カード一覧。カテゴリ／技術分類／難易度／タグ（複数で AND）／お気に入りのみ／デモありのみで絞り込み、並び替え。検索時は「なぜ候補になったか」を表示 |
| **技術詳細** `#/tech/<id>` | 概要・できること/できないこと・**デモ**・Before/After・**仕組み図**・使用例・**Inspector 風設定解説**・注意点・環境・関連/代替技術・ギミック例・公式リンク・**情報の確認状態** |
| **やりたいこと** `#/purposes` | 21 の目的から、優先順位付きの技術と理由・構成例を表示 |
| **構成例** `#/gimmicks` | 12 のギミック構成図（ノードをクリックで技術詳細へ）。**技術の組み合わせ検索**、**自分で構成例を作って保存** |
| **比較** `#/compare` | 2〜4 件を表で比較。共通点（緑）と相違点を自動でまとめる。比較リンクのコピー |
| **お気に入り** `#/favorites` | カテゴリ別／技術分類別に分類表示、閲覧履歴（最大 30 件） |
| **データ管理** `#/data` | データ検証結果、**図鑑データ編集**（フォーム + JSON）、**インポート/エクスポート** |

ヒント: カードの ♡ でお気に入り、⇄ で比較リストに追加。検索欄では ↑↓ で候補選択、Enter で開きます。

---

## 3. ディレクトリ構成

```
GimmickEncyclopedia/
├─ data/                     ← 図鑑データ（ここを編集すれば内容が変わる）
│  ├─ categories.json        カテゴリ（提供元）と技術分類（kinds）
│  ├─ purposes.json          「やりたいこと」と推薦技術・理由
│  ├─ gimmicks.json          ギミック構成例（フロー図）
│  └─ techs/                 技術データ（*.json は自動で読み込まれる）
│     ├─ unity.json
│     ├─ vrchat.json
│     ├─ modular-avatar.json
│     └─ tools.json
├─ scripts/validate-data.mjs データ検証 CLI
├─ src/
│  ├─ types.ts               データ型（スキーマ）
│  ├─ lib/                   データ読込・検索・検証・LocalStorage・アイコン
│  ├─ components/            カード、フロー図、Inspector、検索ボックスなど
│  ├─ demos/                 インタラクティブデモ（SVG / Canvas）
│  └─ pages/                 各ページ
└─ start.bat                 Windows 用起動スクリプト
```

使用技術: React 19 / TypeScript / Vite / Tailwind CSS v4 / Lucide Icons / React Router（HashRouter）。図解とデモは SVG と Canvas で実装しています（Three.js 等の 3D ライブラリは不使用）。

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

「データ管理 → 図鑑データ編集」で、既存の技術を選んで編集、または「テンプレートから新規」で追加します。入力中に検証され、エラーがあると保存できません。
保存内容は LocalStorage に入り、基本データに上書き表示されます。共有したい場合は「インポート / エクスポート → 編集・追加した技術のみ」でダウンロードし、`data/techs/` に置いてください。

### 技術データの項目

`*` は必須。存在しない項目は詳細ページで自動的に非表示になります。型の正式な定義は `src/types.ts` を参照。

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
| `summary`* | string | 一行説明 |
| `description` | string | 概要 |
| `capabilities` / `limitations` | string[] | 何ができるか／できないこと |
| `examples` / `useCases` | string[] | 具体的な使用例／代表的な用途 |
| `purposes` | string[] | 関連する目的 ID（`purposes.json`） |
| `keywords` | string[] | 初心者が使いそうな検索語（例: 「揺らす」「なでる」） |
| `tags`* | string[] | タグ |
| `difficulty`* | 1〜5 | 難易度 |
| `prerequisites` | string[] | 必要な知識（技術 ID または自由文） |
| `settings` | object[] | Inspector 項目 `{ name, type?, default?, description, effect?, inDemo? }` |
| `cautions` / `performance` | string[] | 注意点／パフォーマンス上の注意 |
| `related` / `alternatives` | string[] | 関連技術／代替技術の ID（存在チェックあり） |
| `environment` | string[] | 対応環境（例: `PC`, `Android`） |
| `vrchatConditions` | string | VRChat での利用条件 |
| `docs` | `{label,url}[]` | 公式ドキュメント |
| `flow` | `{label,techId?,note?}[][]` | 仕組み図。外側の配列が段、内側が同じ段に並ぶノード |
| `demo` | `{type, config?}` | デモ種類（下表）と初期設定 |
| `beforeAfter` | `{before, after}` | 使う前／使った後の比較文 |
| `images` / `videos` | string[] | 画像・動画 URL（将来用） |
| `source`* | object | 情報の正確性（下記） |
| `deprecation` | `{status, note?}` | `active` / `legacy` / `deprecated` |
| `featured` | boolean | ホームの「おすすめ」に表示 |
| `addedAt`* / `updatedAt`* | `YYYY-MM-DD` | 登録日／更新日 |

#### 情報の正確性（`source`）

VRChat SDK・Unity・Modular Avatar は仕様変更があるため、各技術に確認状態を記録し、画面に表示しています。

| `status` | 表示 | 意味 |
| --- | --- | --- |
| `verified` | 公式照合済み | 主要な記述を公式ドキュメントと照合した |
| `partial` | 一部確認済み | コンポーネントの存在・一部の設定名などを確認した。残りは要確認 |
| `unverified` | 未確認 | 照合していない。確定情報として扱わない（詳細ページに注意書きを表示） |

あわせて `checkedAt`（確認日）、`version`（対応・確認バージョン）、`sources`（出典 URL）、`note`（備考）を記録してください。

**初期データについて**: 2026-12-01 時点で、VRChat Creators（公式ドキュメント）の PhysBones / Contacts / Constraints / Raycast / Head Chop / Expression Menu / Allowed Avatar Components / Android Content Limitations の各ページと記述を照合し、Modular Avatar は 1.18.7 のソースコードでコンポーネント名・設定項目名を、VRChat SDK は 3.10.4 の DLL でコンポーネントの存在を確認しています。確認できなかった内容は `partial` / `unverified` とし、数値など未確認の情報は本文に書かないようにしています。

### デモの種類（`demo.type`）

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

### 目的・構成例・カテゴリの追加

- **目的**: `data/purposes.json` に `{ id, label, icon, description, keywords, techs: [{ id, reason }], gimmicks?, tips? }` を追加。`keywords` は検索文に含まれていると反応する語です（「揺ら」「なで」のように活用前の短い形がおすすめ）。`techs` は上から優先順。
- **構成例**: `data/gimmicks.json` に `{ id, name, icon, summary, difficulty, techs, flow, steps?, notes?, keywords? }` を追加。サイト上の「構成例を作る」で作ったものはエクスポートしてここへ移せます。
- **カテゴリ・技術分類**: `data/categories.json` に追加（`color` は HEX）。

### 検索の仕組み

形態素解析は使わず、全角/半角・カタカナ/ひらがなを正規化したうえで、技術の名前・別名・キーワード・タグ・分類・説明文、目的のキーワードがクエリに含まれるか（またはクエリが含まれるか）を調べ、根拠付きでスコアリングしています（`src/lib/search.ts`）。ヒットしにくい言い回しがあれば、技術の `keywords` か目的の `keywords` に語を追加してください。

---

## 5. 新しい情報の定期取り込み

公式の更新元を毎日チェックし、図鑑に未反映の新情報を取り込む仕組みがあります。

- `data/watch.json` … 監視する公式の更新元と、取り込み済みの最新版（`lastSeen`）
  - VRChat SDK（公式 VPM パッケージ一覧・リリースノート）、Modular Avatar / NDMF / Gesture Manager（GitHub Releases）
  - VRChat・Modular Avatar のドキュメント目次（新しいページ = 新機能の可能性）
- `npm run check-updates` … 新着を一覧表示（`-- --write` で取り込み済みとして記録、`-- --json` で JSON 出力）
- `docs/UPDATE_PROCEDURE.md` … 新着を読んでデータへ反映し、検証・コミット・push するまでの手順（推測で書かない等の原則を含む）

Claude デスクトップアプリの定期タスク「【毎日】ギミック図鑑の新情報取り込み」が、毎朝この手順を実行して `main` に push します（アプリが起動していない時刻の分は、次回起動時に実行されます）。監視先を増やすときは `data/watch.json` の `sources` に追加してください（`type`: `vpm` / `github` / `feed` / `links`）。

---

## 6. データ保存について

LocalStorage のキーは `vge:v1:*` です（favorites / history / compare / gimmicks / userTechs）。ブラウザのサイトデータを消去すると消えるため、大事な編集は「データ管理 → エクスポート」で保存してください。
