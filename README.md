# Monster — Typing Escape

ブラウザで遊べる、Canvas 1枚描画の軽量2Dローマ字タイピングゲームです。外部ライブラリ・外部画像・外部音源は使いません。

## ページ構成

- `index.html` — タイトル・メニュー
- `game.html` — ステージ1のプレイ画面
- `result.html` — 直近プレイのリザルト
- `records.html` — このブラウザに保存された記録
- `how-to.html` — 遊び方
- `assets/css/` — ゲーム画面用と各ページ用のCSS
- `assets/js/` — ゲーム本体、ホーム表示、リザルト、記録表示

## ローカル起動

`index.html` をChromeで開いてください。タイトル画面から「逃走開始」を選びます。ページ遷移は相対パスで構成され、Render Static Siteでそのまま公開できます。

## Render

- Service type: Static Site
- Build command: `echo "No build required"`
- Publish directory: `.`
- Root directory: 空欄（リポジトリ直下）

## 現在の実装範囲

詳細仕様の実装順序1〜2。ステージ1の120mゴール、gap 25m、モンスター速度0.7m/s、progress/gap別管理、表記ゆれローマ字判定、転倒、捕獲・クリア判定を実装しています。

ブースト・バナナ、ステージ2〜5、イベント、3モード、WebAudio、設定画面は後続段階です。

## 保存仕様

ベストタイム、最高ランク、最高コンボ、直近リザルトを `localStorage` に保存します。同一ブラウザ内でページを移動しても記録が引き継がれます。
