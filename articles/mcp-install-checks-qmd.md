---
title: "npm で入れるエージェントの道具は、依存の install script まで調べ、止めて入れる"
emoji: "🧾"
type: "tech"
topics: ["npm", "security", "mcp", "claudecode", "ai"]
published: true
---

:::message
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

文書検索の CLI、qmd を npm で入れると、install script（入れるときに自動で走るコマンド）は、本体には無く、依存の 6 つで走りました。6 つとも止めて入れても、262 文書の索引で検索が動きました。だから、依存まで調べ、まず止めて入れ、動かないときだけ中身を読んで許します。

調べ方は、Gabriel Anhaia 氏の記事「[Before You npx an MCP Server: 8 Checks That Would Have Caught the Fake REA Repo](https://dev.to/gabrielanhaia/before-you-npx-an-mcp-server-8-checks-that-would-have-caught-the-fake-rea-repo-300o)」（英語）に学びました。MCP サーバを入れる前の 8 つの確認をまとめた記事です。後半で、その要点と、qmd に当てはめた結果を紹介します。

読み手は、Claude Code などのエージェントに、MCP サーバや CLI を npm で入れている開発者です。試した環境は、Windows 11、Node.js 26.13.0、npm 11.20.0、qmd 2.9.0 です。

## install script は、本体に無くても依存にある

qmd は、本体の情報だけを `npm view` で見ると、install script がありません。空のプロジェクトに `--ignore-scripts` を付けて入れ、`npm install-scripts ls` で依存まで調べると、7 つのパッケージが挙がりました。

```bash
npm install --ignore-scripts @tobilu/qmd@2.9.0
npm install-scripts ls
```

```text
7 packages have install scripts not yet covered by allowScripts:
  better-sqlite3@13.2.0 (install: node-gyp rebuild)
  node-llama-cpp@3.22.3 (postinstall: node ./dist/cli/cli.js postinstall)
  tree-sitter-go@0.25.0 (install: node-gyp rebuild)
（以下、tree-sitter の 4 つが続く）
```

出力にある allowScripts は、install script の実行を許すパッケージを `package.json` に書く欄です。

一覧の 7 つは候補で、入れるときに走ったのは 6 つでした。止めずに入れて、記録を取った結果です。

| 依存 | 入れるときに走ったか | 走ったコマンド |
| --- | --- | --- |
| tree-sitter の 5 つ | 走った | `node-gyp-build` |
| node-llama-cpp | 走った | `node ./dist/cli/cli.js postinstall` |
| better-sqlite3 | 走らない（`package.json` に `gypfile: false` とある） | なし |

一覧のコマンドも、実際と違うことがあります。一覧で候補の名前を知り、コマンドは、そのパッケージの `package.json` の `scripts` で読みます。`scripts` に無くても、`binding.gyp`（C や C++ のコードを組み立てる設定のファイル）があれば、npm は `node-gyp rebuild` を走らせることがあります。

## npm 11 は、警告を出しても実行する

npm 11.20.0 は、確認していない install script があると警告を出し、そのうえで実行します。自作のパッケージで試すと、グローバルインストールでも同じでした。警告が出たときには、もう実行されています。

npm の版によって、止め方と許し方が違います。npm 12 の列は、元の記事、[npm の警告を調べた記事](https://jacar.es/en/fix-npm-install-scripts-not-yet-covered-by-allowscripts)（英語）、npm の公式文書によるもので、筆者は試していません。

| | npm 11.20.0（試した版） | npm 12 |
| --- | --- | --- |
| 許可していない依存の install script | 警告を出して、実行する。止めるには `--ignore-scripts` を付ける | 既定で実行しない |
| 1 つだけ許す（プロジェクト） | `npm rebuild <名前>` | `npm install-scripts approve` の後に、`npm rebuild` |
| 1 つだけ許す（グローバル） | `npm rebuild -g <名前>` | `--allow-scripts=<名前>` を付けて入れる |

npx でも同じです。npm 11.20.0 で、install script を持つ自作のパッケージを npx で起動すると、script が走りました。`--ignore-scripts` を付けると走らず、道具は起動しました。MCP サーバの設定では、`args` に足します。

```json
{ "command": "npx", "args": ["-y", "--ignore-scripts", "<パッケージの名前>@<版>"] }
```

## 止めて入れても、qmd の検索は動いた

qmd は、install script を全部止めて入れても、キーワードでの検索と、意味の近さでの検索が動きました。確かめたのは Windows 11 の 1 台で、作成済みの 262 文書の索引と、取得済みのモデルを使いました。止めた場合と止めない場合の速さは、比べていません。

動いた理由は、依存の中身から推測できます。better-sqlite3 と tree-sitter の 5 つは、ビルド済みのファイルを同梱しています。node-llama-cpp は、ビルド済みのファイルを、OS ごとの別のパッケージで受け取ります。

動くかどうかは、道具によって違います。前の節で挙げた、npm の警告を調べた記事は、npm 12.2.3 と Linux（arm64）で、qmd とは別の 7 つのパッケージを試し、2 つが install script なしでは読み込めなかったと報告しています。

## 動かないときに、許すかどうかを決める

止めて入れて動かなかったら、install script の中身を読みます。中身は、`node_modules` のそのパッケージのフォルダにある `package.json` の `scripts` と、そこから呼ばれるファイル、`binding.gyp` で読めます。筆者は、次の目安で分けます。

| 中身 | 判断 |
| --- | --- |
| `node-gyp-build` か `node-gyp rebuild` で、`binding.gyp` に、場所を調べる `node -p` のほかのコマンドが無い | 許す |
| 実行ファイルを外から取ってくる | 取得先が本家の配布場所なら、許す |
| 認証情報を読む、本家と違う場所へ通信する、読めない形にしてある | 入れない |

組み立てるには、Python とコンパイラも要ります。qmd では、止めても動いたので、どれも許していません。

許すときは、そのパッケージだけを実行します。npm 11 と自作のパッケージで、プロジェクトとグローバル（`-g`）の両方を確かめました。npx で 1 つだけ許す方法は、確かめていません。

```bash
npm rebuild <パッケージの名前>   # 名前を挙げたパッケージの install script だけが走る
```

## 元の記事の 8 つの確認と、qmd での結果

元の記事は、2026 年 10 月に見つかった偽のリポジトリを題材にしています。REA という MCP サーバの README を写したリポジトリが、トロイの木馬と判定される Windows の実行ファイルを配っていた、という事例です。

次の表は、元の記事の要点を言い換え、qmd で試した結果を並べたものです。元の記事は、本物か（1〜3）、誰が作り何が走るか（4〜6）、どの版のどんな中身か（7〜8）に分けています。来歴の証明は、どのリポジトリのどのコミットから作られたかを示す、署名つきの記録です。

| 元の記事の確認 | qmd 2.9.0 での結果 |
| --- | --- |
| 1. 名前を、検索の結果ではなく、本家の README やサイトから取る | README の名前と同じ（`@tobilu/qmd`） |
| 2. リポジトリの持ち主と、作られた日を見る | 個人のアカウント `tobi` が、2025 年 12 月に作成 |
| 3. npm のパッケージが、同じリポジトリを指すかを見る（公開者が自由に書ける欄なので、4 で裏づける） | 同じリポジトリを指していた |
| 4. 来歴の証明と、署名を確かめる | 証明のコミットは `v2.9.0` のタグと同じ。署名も確かめられた |
| 5. install script を、走る前に読む | 本体には無い。依存の 6 つで走った |
| 6. 使っている npm が、install script を走らせる版かを知る | npm 11.20.0 なので、走らせる |
| 7. `@latest` をやめ、確かめた版に固定する | 2.9.0 に固定した |
| 8. 配布されたファイルを、リポジトリの同じ版と比べる | 配布物だけにあるのは、組み立てた JavaScript のフォルダ |

元の記事には、確認ごとのコマンドと、Claude Code や Codex の設定ファイルから npx で起動するときに、版を固定して install script を止める書き方もあります。

## 来歴の証明で分かる範囲

来歴の証明と署名で確かめられるのは、出どころまでで、中身が安全かどうかは分かりません。元の記事も、同じ限界を挙げています。

qmd の配布物とリポジトリの違いは、組み立てた JavaScript のフォルダ（`dist`）で、実際に動くのはこのコードです。リポジトリに無いので、比べるだけでは確かめられません。来歴の証明は、このフォルダを含む配布物が、`v2.9.0` のコミットから GitHub Actions で作られたことを示しますが、組み立てた中身までは保証しません。だから、出どころを確かめた道具でも、まず止めて入れます。
