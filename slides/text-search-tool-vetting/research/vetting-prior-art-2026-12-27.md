# 道具の審査の記事: 先行する記事と、実行した記録（2026-12-27）

別の記事に分ける予定だった「エージェントに使わせる道具を、入れる前に審査する手順」について、書く前に先行する記事を調べ、載せる予定のコマンドを実行した。同じ内容の記事がすでにあったので、手順の記事は書かなかった。オーナーの判断（2026-12-27）で、1 本目の要点を紹介し、qmd に当てはめて学んだことを書く記事（`articles/mcp-install-checks-qmd.md`）にした。

## 先行する記事

次の 3 本は、本文を読んで確かめた。

| 記事 | 扱っていること | 予定していた主張との重なり |
| --- | --- | --- |
| [Before You npx an MCP Server: 8 Checks That Would Have Caught the Fake REA Repo](https://dev.to/gabrielanhaia/before-you-npx-an-mcp-server-8-checks-that-would-have-caught-the-fake-rea-repo-300o) | リポジトリの持ち主と作成日、来歴の証明、空のフォルダへの `--ignore-scripts` でのインストール、`npm audit signatures`、install script、npm 11 と 12 の違い、版の固定、配布物と源の比較 | 読み手、手順、npm 11 での注意が、ほぼ同じ |
| [How do you vet an npm package before you install it?](https://safeguard.sh/resources/blog/npm-how-to-vet-a-package-before-you-install-it) | install script、公開者と来歴、依存の数、要るかどうかの 4 点と、入れる手順 | 4 点で確かめるという組み立てが同じ |
| [Fix: install scripts not yet covered by allowScripts](https://jacar.es/en/fix-npm-install-scripts-not-yet-covered-by-allowscripts) | npm 11 は警告を出して実行し、npm 12 は止める。パッケージごとの実測 | 「警告は、止めたという意味ではない」が同じ。実測は、こちらより広い |

日本語では、[MCPサーバーを野良で入れると何が起きるか](https://zenn.dev/kenimo49/articles/mcp-server-wild-install-risk) などが、入れる前の確認を扱っている。検索の結果の抜粋だけを読んだ。

## 残る違い

- qmd 2.9.0 が、install script を止めた状態で動くかの実測。見つけた範囲の記事には無かった
- 日本語で、手順を通して書いたもの。見つけた範囲には、上の 1 本目と同じ広さのものは無かった

どちらも、1 本の記事の主張を支えるには足りない。前者は、[検索の記事](../../../articles/grep-oom-search-tool-vetting.md)の qmd の入れ方に、`--ignore-scripts` を足せば伝わる。

## 実行した記録

環境は Windows 11、Git Bash、Node.js 26.13.0、npm 11.20.0。`ignore-scripts` の設定は既定の `false`。

### 警告と実行

postinstall がファイルを 1 つ書くだけの、自作のパッケージで確かめた。

| 入れ方 | 警告 | postinstall |
| --- | --- | --- |
| `npm install <tarball>` | 出た | 実行された |
| `npm install --ignore-scripts <tarball>` | 出なかった | 実行されなかった |
| `npm install -g <tarball>` | 出た | 実行された |
| `npm install -g --ignore-scripts <tarball>` | 出なかった | 実行されなかった |
| `npm install -g --strict-allow-scripts <tarball>` | 誤り（`ESTRICTALLOWSCRIPTS`）で止まった | 実行されなかった |

グローバルインストールでも、警告が出たうえで実行された。[以前の測定](reviewer-measurements-2026-12-26.md)では、グローバルインストールは試していなかった。

### install script を止めた qmd

`npm install -g --ignore-scripts @tobilu/qmd@2.9.0` で、空の場所に入れた。索引と設定の場所も、普段とは別の空の場所にした。モデルのファイルは、取り込み済みのものを使った。

| コマンド | 結果 |
| --- | --- |
| `qmd --version`、`collection add`、`update`、`search` | 動いた |
| `qmd embed` | 動いた（文書 1 つ） |
| `qmd query --no-rerank`、`qmd query`（どちらも Vulkan） | 動いた |
| `qmd embed --chunk-strategy auto`（Markdown と Python のファイルを 1 つずつ） | 動いた。`qmd status` は、構文での区切りを active と示した |
| `QMD_FORCE_CPU=1 qmd query --no-rerank`（文書 2 つ） | 動いた |

- 止めた script を持つ依存は 7 つ（`npm install-scripts ls`）: better-sqlite3、node-llama-cpp、tree-sitter の 5 つ
- `npm audit signatures`: 157 パッケージの署名と、35 パッケージの来歴の証明が確かめられた
- 確かめていないこと: Python のほかの言語のファイル、macOS と Linux、npm 12、大きな索引

### 配布物の中の通信先

`dist` の JavaScript から、通信先になりうる URL を探した。見つかったのは、モデルを取り込む huggingface.co と、設定で遠隔の並べ直しを選んだときに使う api.typesafe.ai である。telemetry、analytics、sentry、posthog の語は無かった。語で探しただけで、コードの全部は読んでいない。

### 1 本目の記事の確認を、qmd 2.9.0 に当てはめた結果

| 確認 | コマンド | 結果 |
| --- | --- | --- |
| 名前 | qmd の README の、入れ方のコマンドを読んだ | `@tobilu/qmd` で、入れた名前と同じ |
| 持ち主と作成日 | `gh api repos/tobi/qmd` | 作成は 2025-12-08、fork ではない、持ち主は個人のアカウント `tobi` |
| npm からの参照 | `npm view @tobilu/qmd repository.url` | `git+https://github.com/tobi/qmd.git` |
| 来歴の証明 | registry の attestations を取り、SLSA の内容を読んだ | `refs/tags/v2.9.0`、`.github/workflows/publish.yml`、コミット `aa247d0ee2e5dc3b83e1270714c0f06ca94e2514`。リポジトリの `v2.9.0` のタグと同じコミット |
| 本体の script | `npm view @tobilu/qmd@2.9.0 scripts.preinstall scripts.install scripts.postinstall scripts.prepare` | `prepare` だけ。registry から名前で入れるときは走らない |
| 配布物と源の比較 | `npm pack` と、上のコミットの checkout を `diff -rq` | 配布物だけにあるのは `dist`。ほかに、内容の違うファイルは無い |

`npm install-scripts ls` の出力の全文は、次のとおりである。

```text
7 packages have install scripts not yet covered by allowScripts:
  better-sqlite3@13.2.0 (install: node-gyp rebuild)
  node-llama-cpp@3.22.3 (postinstall: node ./dist/cli/cli.js postinstall)
  tree-sitter-go@0.25.0 (install: node-gyp rebuild)
  tree-sitter-javascript@0.23.1 (install: node-gyp rebuild)
  tree-sitter-python@0.25.0 (install: node-gyp rebuild)
  tree-sitter-rust@0.24.0 (install: node-gyp rebuild)
  tree-sitter-typescript@0.23.2 (install: node-gyp rebuild)
```

### 訂正: 一覧は 7 つ、入れるときに走るのは 6 つ

`npm install --foreground-scripts @tobilu/qmd@2.9.0`（空のプロジェクト、npm 11.20.0）の記録では、走ったのは 6 つだった。`node-llama-cpp` の postinstall と、tree-sitter の 5 つの install（コマンドは `node-gyp-build`）。better-sqlite3 は `gypfile: false` で、走らず、警告にも出ない。`npm install-scripts ls` の「7 つ」と「`node-gyp rebuild`」は、入れるときに走るものと一致しない。better-sqlite3 と tree-sitter の 5 つには `prebuilds` フォルダがある。

### 262 文書の索引と、npx での確認

- `--ignore-scripts` で入れた qmd で、262 文書・1701 チャンクの索引（埋め込みとモデルは作成済み）に `search`、`vsearch`、`query`（Vulkan）を 1 回ずつ実行し、どれも結果を返した
- 自作の道具（依存の postinstall がファイルを 1 つ書く）を `npx --package <tgz>` で起動すると、postinstall が走った。`--ignore-scripts` を付けると走らず、道具は起動した（npm 11.20.0）

### 止めた install script を、1 つだけ実行する

自作のパッケージ 2 つ（`dep-a` と `dep-b`。どちらも postinstall がファイルを 1 つ書く）を `--ignore-scripts` で入れ、`npm rebuild dep-a` を実行した。`dep-a` の postinstall だけが実行された。グローバルに入れた道具の依存でも、`npm rebuild -g dep-a` で同じ結果になった。qmd の依存では試していない（止めたままで動いたため）。
