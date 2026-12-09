# CLAUDE.md

Slay the Spire 型デッキ構築ローグライトのエンジン＋エディターの上に、Fate 二次創作パック（`fate`）を載せたゲーム「Stay the Spire」。

## 言葉

- 返答・コミットメッセージ・PR の本文は日本語。
- コミットの1行目は「何をどう変えたか」を平易に（例: 「Fateの焚き火を「回復の泉」にし、状態アイコンを差し替え」）。本文は箇条書きで理由も書く。
- ゲーム内の文言・docs も、専門用語より平易な日本語に寄せる（既存の docs の書き方に合わせる）。

## リポジトリの形

| 場所 | 中身 |
| --- | --- |
| `src/engine/` | 画面に依存しないエンジン（戦闘 `combat.ts`、効果 `effects.ts`、冒険 `run.ts` / `run-effects.ts`、型 `types.ts`、検証 `validate.ts`）。Node でも動く |
| `src/game/` | ゲーム画面（`battle.ts`、`run-screens.ts`、`widgets.ts`、`style.css`、`cards.css`、画面配置 `layout.ts` / `qlayout-core.js`） |
| `src/editor/` | エディター（`editor.html`） |
| `public/packs/` | ゲームの中身はすべてここ。`index.json` の順に読み、後のパックが同じ ID を上書き（今は `base` → `fate`） |
| `public/packs/fate/` | Fate パック。主人公はエゼルスタン・源頼光・コンラ・オデュッセウス・ティベリウス。見た目は `styles/cyber.css` と `styles/circuit.css`、画面配置は `layout.qlayout` |
| `tools/` | `check-pack.ts`（データ検査）、`test-mechanics.ts`（戦闘の自動テスト）、`gen-reference.ts`（docs 生成）、`sim/`（難易度シミュ） |
| `docs/` | 人間向けの資料。下の「読むもの」参照 |

エンジンは別リポジトリ（リモート `upstream` = RogueLite-Card-Game-Engine-Editor）から取り込んでいる。`upstream` への push は無効化済み。
`public/packs/base/` はエンジン側の見本なので、upstream のまま保つ。Fate 向けの名前・敵・イベント・絵・ルールは、基本パックを書き換えずに `fate` パックで上書きする（同じ ID で置き換えるか `"$patch": true`）。基本パックを変えてよいのは、エンジンの新機能に付いてくる文言（`text.ja.json`）・画面配置・`custom.css` の説明だけ。
`src/` や `tools/` を直すときは、Fate 専用の都合をエンジンに入れず、パックのデータ・CSS・画面配置で済むならそちらで済ませる（エンジン更新時の衝突を減らすため）。エンジンを直す必要があるときは、どのパックでも使える汎用の形にする。

## コマンド

```bash
npm test        # 戦闘の仕組みのテスト
npm run check   # パックの参照切れ・式の誤り・画像の欠け・画面配置・CSSのルール違反
npm run build   # tsc --noEmit と vite build
npm run docs    # docs/reference.md と docs/css-guide.md を作り直す
```

- 変更したら最低限 `npm test` と `npm run check`。TypeScript を触ったら `npm run build` も（CI＝`main` への push で test → check → build → GitHub Pages 公開）。
- 効果・状態・CSS ガイドの登録表を変えたら `npm run docs`。`docs/reference.md` と `docs/css-guide.md` は自動生成なので手で編集しない。
- ブラウザで確かめるときは `.claude/launch.json` の `game`（ポート 5179）を使う。パックの指定は URL の `?packs=base,fate`、見た目の案の比較は `?look`（案は `packs/<id>/styles/looks/`）。

## カードの効果は運で変えない

状況（引いたカード、敵の行動など）がランダムなのはこのゲームの魅力だが、**効果そのものがランダムなギャンブル要素は作らない**。ランダムな状況で、最適な条件を整えることがゲームの肝だから。

- カードと、カードから生まれるもの（状態・紋章（オーブ）・生成カード）に、運で結果が変わる効果を入れない。例: ランダムな敵が対象、ランダムに選んで廃棄・コスト変更、候補の一部だけを出す選択、ランダムな紋章の生成。
- 代わりに、プレイヤーが選ぶか、決まった規則にする（`lowestHpEnemy` = HPが最も少ない敵、`strongestTarget` = HPが最も多い敵に固定、全体、すべて）。
- 山札を混ぜる順番（山札に加える・混ぜる）は状況の側なので、よい。
- Fate の主人公のカードは `npm test` が検査する。ロック中の基本パックの主人公は対象外。

## パックを変えるときの決まり

- カード・状態・レリック・敵などはデータ（JSON）で作る。使える効果と項目は `docs/reference.md`。足りないときだけプラグイン（`docs/plugins.md`）。
- 上書きパックでは `"$patch": true` で一部だけ変えられる。
- CSS のルール（`docs/css-guide.md`、`npm run check` が検査）:
  - 画面配置の要素（`.q`、`.t-*`、`[data-qid]`、`[data-bind]`）に位置・大きさを書かない。**位置と大きさは画面配置（`layout.qlayout`）で決める**。配置を変えたいときは CSS で上書きせず、Fate 専用の画面配置を直す。
  - `html` / `body` / `#stage` / `.q-host` / `.q-screen` には CSS 変数と background だけ。
  - `@import` や外部 URL は使わない。色の変数は `:root` ではなく `#stage` で上書き。
- 文字の上に飾り（走査線・網など）を重ねない。小さい文字は明朝や傾けた表示でにじむので避ける。
- 画像は論理キーで呼ぶ（`assets/manifest.json`）。サイズと形式は `docs/asset-spec.md`。

## 難易度シミュ

- 設計は `docs/sim-design.md`。**基準は「上手い人」**。ボットの勝率は上手い人の勝率を下から近似するものとして読み、強いボット（`bot=oracle` が上限、`bot=honest` が現実的な下限）で挟んで判断する。
- 主なコマンド: `npm run sim`（ラン）、`npm run sim:enc`（決めたデッキで遭遇を繰り返す）、`sim:cards` / `sim:pairs` / `sim:decks` / `sim:train`。引数は README と各ファイル冒頭。
- 重いので、回数を絞って当たりを付けてから本番の回数を回す。長いものはバックグラウンドで。
- 出力は `sim-out/`（git 管理外）。学習済みのデッキモデルは `tools/sim/models/<キャラ>.json`、ビルド計画は `tools/sim/builds.json`。

## 読むもの

- `README.md`: エディターの機能、パックの構成、ショップ・イベント・幕・主人公の足し方
- `docs/reference.md`: 効果・状態・項目の一覧（自動生成）
- `docs/css-guide.md`: パック CSS の部品とルール（自動生成）
- `docs/asset-spec.md`: 画像・UIスキン・音の規格
- `docs/fate-assets.md` / `docs/fate-image-prompts.md`: Fate の素材の一覧と画像生成の指示
- `docs/enemy-ideas.md`: 敵の案と実装状況
- `docs/sim-design.md`: シミュの設計
