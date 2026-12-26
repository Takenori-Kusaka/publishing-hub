---
title: "MCP サーバを入れる前の 8 つの確認を、自分の道具で試して学んだこと"
emoji: "🧾"
type: "tech"
topics: ["npm", "security", "mcp", "claudecode", "ai"]
published: false
---

:::message
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

Gabriel Anhaia 氏の記事「[Before You npx an MCP Server: 8 Checks That Would Have Caught the Fake REA Repo](https://dev.to/gabrielanhaia/before-you-npx-an-mcp-server-8-checks-that-would-have-caught-the-fake-rea-repo-300o)」（英語）は、エージェントに使わせる道具を npm で入れる前の確認を、8 つにまとめています。この記事では、その要点を日本語で紹介し、文書検索の CLI、qmd 2.9.0 に当てはめて学んだことを書きます。学びの中心は 2 つです。道具の本体だけを見ても、入れるときに何が走るかは分かりません。そして、npm 11 の警告は、その実行を止めていません。

読み手は、Claude Code などのエージェントに、MCP サーバや CLI を npm で入れている開発者です。試した環境は、Windows 11、Node.js 26.13.0、npm 11.20.0 です。

## 元の記事の要点と、qmd での結果

元の記事は、2026 年 10 月に見つかった偽のリポジトリを題材にしています。REA という MCP サーバの README を写したリポジトリが、トロイの木馬と判定される Windows の実行ファイルを配っていた、という事例です。

元の記事は、8 つの確認を 1〜3、4〜6、7〜8 の 3 つに分けています。次の表は、その 3 つを筆者の言葉で問いの形にし、確認ごとに qmd での結果を並べたものです。表に出る install script は、パッケージを入れるときに自動で走るコマンドです。来歴の証明は、どのリポジトリのどのコミットから作られたかを示す、署名つきの記録です。

| 問い | 元の記事の確認 | qmd 2.9.0 での結果 |
| --- | --- | --- |
| 本物か | 1. 名前を、検索の結果ではなく、本家の README やサイトから取る | README の名前と同じ（`@tobilu/qmd`） |
| 本物か | 2. リポジトリの持ち主と、作られた日を見る | 個人のアカウント `tobi` が、2025 年 12 月に作成 |
| 本物か | 3. npm のパッケージが、同じリポジトリを指すかを見る。公開者が自由に書ける欄なので、4 と合わせて判断する | 同じリポジトリを指していた |
| 誰が作り、入れるときに何が走るか | 4. 来歴の証明と、署名を確かめる | 証明のコミットは `v2.9.0` のタグと同じ。署名も確かめられた |
| 誰が作り、入れるときに何が走るか | 5. install script を、走る前に読む | 本体には無い。依存の 7 つにあった |
| 誰が作り、入れるときに何が走るか | 6. 使っている npm が、install script を走らせる版かを知る | 使っているのは、走らせる版の npm 11.20.0 |
| どの版の、どんな中身か | 7. `@latest` をやめ、確かめた版に固定する | 2.9.0 に固定した |
| どの版の、どんな中身か | 8. 配布されたファイルを、リポジトリの同じ版と比べる | 配布物だけにあるのは、組み立てた JavaScript のフォルダ |

元の記事には、確認ごとのコマンドと、Claude Code や Codex の設定ファイルから npx で起動するときに、版を固定して install script を止める書き方もあります。

## 依存まで見る理由

install script は、本体のものも依存のものも、入れる人の権限で走ります。qmd は、本体の情報だけを `npm view` で見ると、入れるときに走る script がありません。空のプロジェクトに `--ignore-scripts` を付けて入れ、`npm install-scripts ls` で依存まで調べると、7 つのパッケージが持っていました。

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

## npm 11 の警告の意味

npm 11.20.0 は、確認していない install script があると警告を出し、そのうえで実行します。自作のパッケージで試すと、グローバルインストールでも同じでした。筆者は、この警告を「実行を止めた」という知らせだと読み違えていました。

元の記事によると、npm 12 では、許可していない依存の install script は既定で走りません。npm 11 では、自分で `--ignore-scripts` を付けて止めます。

## 止めて入れたときの動き

qmd は、7 つの install script を全部止めて入れても、キーワードでの検索と、意味の近さでの検索が動きました。確かめたのは、文書 1〜2 つの小さな索引です。

動くかどうかは、道具によって違います。[npm の警告を調べた記事](https://jacar.es/en/fix-npm-install-scripts-not-yet-covered-by-allowscripts)（英語）は、npm 12.2.3 と Linux（arm64）で 7 つのパッケージを試し、2 つが install script なしでは読み込めなかったと報告しています。

そこで、まず止めて入れ、動かなかったときだけ許す順にします。install script の中身は、`npm install-scripts ls` に出たコマンドと、`node_modules` のそのパッケージのフォルダで読めます。読んで問題が無ければ、npm 11 では、そのパッケージだけ実行できます。npm 12 では、先に `npm install-scripts approve` で許可します。

```bash
npm rebuild <パッケージの名前>   # 名前を挙げたパッケージの install script だけが走る
```

## 来歴の証明で分かる範囲

来歴の証明と署名で確かめられるのは、出どころまでで、中身が安全かどうかは分かりません。元の記事も、この限りを断っています。

qmd の配布物とリポジトリの違いは、組み立てた JavaScript のフォルダ（`dist`）で、実際に動くのはこのコードです。リポジトリに無いので、比べるだけでは確かめられません。来歴の証明は、このフォルダを含む配布物が、`v2.9.0` のコミットから GitHub Actions で作られたことを示します。組み立てた中身そのものは、確かめていません。
