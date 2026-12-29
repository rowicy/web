# Rowicy Web

## 環境情報

- pnpm
- Node.js
- Astro
- shadcn/ui

## コンポーネント追加

```sh
pnpm dlx shadcn-ui@latest add
```

追加できるコンポーネントは[shadcn/ui](https://ui.shadcn.com/docs/components/)を参照してください。

## セットアップ

依存インストール

```bash
pnpm install --frozen-lockfile
```

開発サーバー起動

```bash
pnpm dev
```

ビルド

```bash
pnpm build
```

プレビュー

```bash
pnpm preview
```

コード整形

```bash
pnpm format
```

## 記事内MD記法

### 基本

標準的な Markdown 記法（見出し、リスト、リンク等）に対応しています。

### コールアウト

`> [!xxx]`でコールアウト記法を使用できます。

### コードブロック

コードブロックの言語指定以降に以下属性を付与することで、多様なマーカーや装飾を追加できます。

| 属性                      | 用途               | 例                         |
| ----------------------- | ---------------- | ------------------------- |
| 先頭行のファイル名コメント           | ファイルパス/タイトルを自動推測 | ```ts の1行目に // src/a.ts   |
| title="..."             | ファイルパス/タイトル表示    | ```ts title="src/a.ts"    |
| {2-4}                   | マーカーライン（行ハイライト）  | ```ts {2-4}               |
| ins={n} / del={n}       | 行単位の追加/削除マーカー    | ```ts ins={2} del={3}     |
| "word" / /regex/        | ワードマーカー          | ```ts "greet" /Hi.*!/     |
| ins="word" / del="word" | 単語単位の追加/削除マーカー   | ```ts ins="foo" del="bar" |
| wrap                    | 長い行の折り返し         | ```ts wrap                |
| frame="terminal"        | ターミナル風フレーム       | ```bash frame="terminal"  |
| showLineNumbers         | 行番号表示            | ```ts showLineNumbers     |
| collapse={1-3}          | 指定行の折りたたみ        | ```ts collapse={1-3}      |
| ```diff                 | diff構文（+/-表示）    | ```diff title="x.ts"      |

さらに詳しく [Text & Line Markers](https://expressive-code.com/key-features/text-markers/)


### ダイアグラム

コードブロックの言語指定に `mermaid`,`d2` を記述することで、フローチャートやシーケンス図などをレンダリングできます。


## ブログ記事投稿

1. ブログ記事執筆用ブランチを作成する
   - (`blog-title`はタイトル等、記事を識別できる名称に置き換える)

     ```bash
     git flow feature start blog/blog-title
     ```

2. [/src/content](/src/content) 配下に .md ファイルを作成する
   - 参考:
     [/src/content/blog/\_template/blog-title.md](/src/content/blog/_template/blog-title.md)
3. ブログ記事執筆用をdevelopブランチへマージする
   - **マージ前にローカルで表示確認を行うこと**
4. developブランチをmainブランチへマージする
   - **プルリクエスト作成時にプレビューURLが発行されるので、表示の確認を行うこと**

## 表示回帰テスト

`Visual regression` は、PR のマージ先コミットと作業ブランチの先端を
同じ環境でビルドし、トップ・ギャラリー・ブログ記事の全ページ画像を
Chromium の幅390pxと1440pxで比較します。JavaScript は無効にし、
ブラウザからの外部通信を遮断した状態で、初期表示を比較します。

意図しない差分が出るとチェックが失敗します。Actions の
`visual-regression-diffs` で変更前・変更後・差分の画像を確認できます。
意図した変更だと確認した場合は、同じフォルダーの `approval.json` の
該当項目を `tests/visual/approved-diffs.json` に追加してコミットします。
承認はそのページ・画面幅の画像ペアに限り有効です。片方の画像が変わると
再確認が必要になります。

ローカルではマージ先と作業ブランチを別々の作業ツリーに用意し、両方で
`pnpm install --frozen-lockfile` と `pnpm build` を実行します。作業ブランチ側で、
Python 3 が利用できる環境で次のコマンドを実行します。

```sh
pnpm exec playwright install chromium
VISUAL_BASE_DIR=/absolute/path/to/base-worktree pnpm test:visual
```
