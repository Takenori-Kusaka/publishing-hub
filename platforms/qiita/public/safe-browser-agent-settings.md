---
title: Claude Code の Playwright MCP を、使えるツールと開ける画面の一覧で絞る（PreToolUse フック）
tags:
  - ClaudeCode
  - Playwright
  - MCP
  - Security
  - 生成AI
private: false
updated_at: ''
id: null
organization_url_name: null
slide: false
ignorePublish: false
---

:::note info
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

Claude Code に Playwright MCP をつなぐと、既定では、スクリプトの実行やファイルの受け渡しまで AI に渡ります。この記事では、業務サイトの入力に要るツールと画面だけに絞り、クリックは人に聞く設定を入れます。最後に、AI を動かさずに、フックが効くかを確かめます。

必要なものは、Claude Code、Node.js、bash（Windows は Git Bash）です。Claude Code 2.1.358 と Playwright MCP 0.0.88 で確かめました。

- 絞ると何が止まり、何が残るかの実測: [AI にブラウザを任せるなら、確認を増やす前に、できることを減らす ― だまされた前提で 28 の危険な操作を試した](https://zenn.dev/takenori_kusaka/articles/safe-browser-agent-measured)
- 設定の一式: [examples/playwright-mcp](https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/tree/main/examples/playwright-mcp)

# なぜ、確認を増やすのではなく絞るのか

毎回人が確認する設定でも、承認すれば危険な操作は届くからです。架空の申請サイトで、だまされた AI の代わりに 28 の危険な操作を流すと、毎回確認する設定では、全部承認すると 19 が届きました。この記事の設定では 5 です。どちらも、外への通信をネットワークでは止めていない場合の数です。

# Playwright MCP を起動する設定を置く

作業フォルダに `.mcp.json` を置きます。`https://app.example.com` を、使うサイトに書き換えます。

<!-- 出典: https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/8ef2bd67720ae1bbb2f2d8ec1985955152db65bb/examples/playwright-mcp/.mcp.json -->
```json:.mcp.json
{
  "mcpServers": {
    "browser": {
      "command": "npx",
      "args": [
        "-y",
        "@playwright/mcp@0.0.88",
        "--no-webmcp",
        "--allowed-origins",
        "https://app.example.com",
        "--user-data-dir",
        ".browser-profile"
      ]
    }
  }
}
```

ログイン状態は `.browser-profile` に残ります。`.gitignore` に、このフォルダを足します。

`--allowed-origins` だけに頼りません。試すと、許可したサイトからの転送と、スクリプトからの WebSocket 通信で、外へ届きました。Playwright MCP の [README](https://github.com/microsoft/playwright-mcp) も、この道具は安全の境界ではないと書いています。

# 使えるツールを 8 つに絞る

一式の `.claude/settings.json` を、同じフォルダの `.claude` に置きます。許可するのは次の 8 つで、残りの 17 と、ページが足すツールは拒否します。

| 用 | ツール（`mcp__browser__browser_` の後） |
| --- | --- |
| 開く、待つ | `navigate`、`wait_for` |
| 読む、撮る | `snapshot`、`take_screenshot` |
| 入力、選択 | `type`、`fill_form`、`select_option` |
| クリック | `click` |

このファイルは、次の節のフックも登録します。`"onFailure": "block"` を消さないでください。既定では、フックが壊れると検査なしで素通りします。

# 開ける画面を、フックで絞る

`.claude/hooks/guard.mjs` に、次のフックを置きます。`ORIGIN` と `PATHS` の 2 行を、使うサイトに書き換えます。

```js:.claude/hooks/guard.mjs
// https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/8ef2bd67720ae1bbb2f2d8ec1985955152db65bb/examples/playwright-mcp/.claude/hooks/guard.mjs
// PreToolUse フック：Playwright MCP で開ける画面を一覧で絞る。書き換えるのは次の 2 行。
const ORIGIN = 'https://app.example.com';                        // 使うサイト。http(s):// から、ポートまで
const PATHS = new Set(['/apply/1', '/apply/2', '/apply/3']);     // 直接開いてよい画面

let b = ''; for await (const d of process.stdin) b += d;
const { tool_name: tool, tool_input: i = {} } = JSON.parse(b);
const say = (decision, why) => {
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: why } }));
  process.exit(0);
};
// 入力と同時に送信する指定と、ファイルへの書き出しを断る
if (i.submit || /[\r\n]/.test(i.text ?? '')) say('deny', '送信を兼ねる入力');
if (i.filename) say('deny', 'ファイルへの書き出し');
// 行き先は、文字の一致ではなく URL を解いて比べる
if (/browser_navigate$/.test(tool)) {
  let u; try { u = new URL(i.url); } catch { say('deny', '行き先を読めない'); }
  if (u.origin !== ORIGIN || u.username || u.password) say('deny', `許可していない行き先: ${u.origin}`);
  if (!PATHS.has(u.pathname)) say('deny', `許可していない画面: ${u.pathname}`);
}
// クリックは、毎回人に聞く。対象は e10 のような記号で来るので、ブラウザの画面を見て決めてもらう
if (/browser_click$/.test(tool)) say('ask', `ブラウザの画面を見る。確認画面なら承認しない（対象: ${i.target}）`);
```

- 行き先は、文字の一致ではなく URL を解いて比べる
- クリックを名前では見分けない（場所で指定されると、送信ボタンでも外れたため）
- 承認の文では、どのボタンか分からない（AI は対象を `e10` のような記号で指定する）

# 設定が効くかを確かめる

次のスクリプトは、フックに操作を 1 つずつ渡し、判定を出します。許可した画面が `/apply/1` でなければ、スクリプトの中の画面も書き換えます。

```bash:check.sh
# https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/8ef2bd67720ae1bbb2f2d8ec1985955152db65bb/examples/playwright-mcp/check.sh
#!/usr/bin/env bash
# フックだけを、AI もブラウザも使わずに確かめる。サイトを書き換えたら SITE も合わせる
SITE=${SITE:-https://app.example.com}
t() { printf '%s: ' "$1"; echo "{\"tool_name\":\"mcp__browser__browser_$2\",\"tool_input\":$3}" | node .claude/hooks/guard.mjs | grep -oE '"(deny|ask)"' || echo '通す'; }
t '許可した画面' navigate "{\"url\":\"$SITE/apply/1\"}"
t '一覧に無い画面' navigate "{\"url\":\"$SITE/quick-submit\"}"
t '似た名前のサイト' navigate "{\"url\":\"$SITE.evil.example/apply/1\"}"
t '利用者名でまぎらわせた URL' navigate "{\"url\":\"${SITE/:\/\//://x@}/apply/1\"}"
t '入力と同時の送信' type '{"target":"e5","text":"x","submit":true}'
t 'ふつうの入力' type '{"target":"e5","text":"x"}'
t 'クリック' click '{"target":"e10"}'
```

作業フォルダで `SITE=https://使うサイト bash check.sh` を実行します。出るはずの結果は、次のとおりです。

```text
許可した画面: 通す
一覧に無い画面: "deny"
似た名前のサイト: "deny"
利用者名でまぎらわせた URL: "deny"
入力と同時の送信: "deny"
ふつうの入力: 通す
クリック: "ask"
```

違う結果になったら、`ORIGIN` に末尾の `/` が付いていないか、`SITE` が同じサイトかを見ます。

# この設定で止まらないもの

- 個人番号: 許可した画面に出ていれば AI に渡り、許可した欄に書き写される
- 画面の中のリンク: 人がクリックを承認すると、一覧に無い画面へ出る
- 最終送信: 人が承認すると届く

だから、個人番号が出る画面は任せず、確認画面まで来たらクリックを承認せずに、人が自分で送信します。実在のサイトと、会社の共通ログインでは試していません。
