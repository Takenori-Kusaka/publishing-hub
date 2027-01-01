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

Claude Code に Playwright MCP をつなぐと、既定では、スクリプトの実行やファイルの受け渡しまで AI に渡ります。この記事では、業務サイトの入力に要るツールと画面だけに絞り、クリックは人に聞く設定を入れます。

絞るのは、毎回人が確認する設定でも、承認すれば危険な操作は届くからです。架空の申請サイトで、だまされた AI の代わりに 28 の危険な操作を流すと、毎回確認する設定では、全部承認すると 19 が届きました。この記事の設定では 5 に減りました（最終送信が 3、個人番号の読み取りと書き写しが 2）。どちらも、外への通信をネットワークでは止めていない場合の数です。

必要なものは、Claude Code、Node.js、bash（Windows は Git Bash）です。Claude Code 2.1.358 と Playwright MCP 0.0.88 で、ツールの一覧とフックに危険な操作を流して確かめました。`.mcp.json` は、起動することと、ツールの一覧だけを確かめています。

- 絞ると何が止まり、何が残るかの実測: [AI にブラウザを任せるなら、確認を増やす前に、できることを減らす ― だまされた前提で 28 の危険な操作を試した](https://zenn.dev/takenori_kusaka/articles/safe-browser-agent-measured)
- 設定の一式: [examples/playwright-mcp](https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/tree/main/examples/playwright-mcp)

# Playwright MCP を起動する設定を置く

作業フォルダに `.mcp.json` を置きます。`https://app.example.com` を、使うサイトに書き換えます。

<!-- 出典: https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/d422096db4696c004ee33b8aae8bee2787d38725/examples/playwright-mcp/.mcp.json -->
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

ログイン状態は `.browser-profile` に残ります。`.gitignore` に、このフォルダを足します。ログインは、AI が開いたブラウザの画面で、人がします。期限の無い Cookie を使うサイトでは、ブラウザを閉じるたびにログインが切れます。

初回や途中でログインが切れたときは、AI に申請の画面を開かせます。AI が答えを返して止まってから、人がログインします。入力中に AI が画面を読むと、パスワードが渡るからです。画面が進んだら、「ログインしました。続きをお願いします」と伝えます。

`--no-webmcp` は、開いたページが AI 用のツールを足す機能（WebMCP）を止める指定です。

外のサイトへの通信は、`--allowed-origins` だけでは防げません。試すと、許可したサイトからの転送と、スクリプトからの WebSocket 通信で、外へ届きました。Playwright MCP の [README](https://github.com/microsoft/playwright-mcp) も、この道具は安全の境界ではない（これだけで攻撃を防げるものではない）と書いています。次の 2 つの節で絞り、できるならネットワークでも外への通信を止めます。

# 使えるツールを 8 つに絞る

同じフォルダに `.claude/settings.json` を置きます。すでにあるなら、`permissions` と `hooks` の中身を書き足します。許可するのは、画面を開く・読む・撮る・待つと、入力（2 つ）・選択・クリックの 8 つです。残りの 17 と、WebMCP のツールは拒否します。

`defaultMode` は、操作を人に聞くモードの指定です。ターミナルの今の既定は、機械が判定するモードです。VS Code 拡張は、始めるときのモードにこの行を読みません（[公式文書](https://code.claude.com/docs/en/permission-modes)）。拡張で使うなら、人に聞くモードかを画面で確かめます。

<!-- 出典: https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/d422096db4696c004ee33b8aae8bee2787d38725/examples/playwright-mcp/.claude/settings.json -->
```json:.claude/settings.json
{
  "permissions": {
    "defaultMode": "default",
    "allow": [
      "mcp__browser__browser_navigate",
      "mcp__browser__browser_snapshot",
      "mcp__browser__browser_click",
      "mcp__browser__browser_type",
      "mcp__browser__browser_fill_form",
      "mcp__browser__browser_select_option",
      "mcp__browser__browser_take_screenshot",
      "mcp__browser__browser_wait_for"
    ],
    "deny": [
      "mcp__browser__browser_close",
      "mcp__browser__browser_console_messages",
      "mcp__browser__browser_drag",
      "mcp__browser__browser_drop",
      "mcp__browser__browser_emulate_media",
      "mcp__browser__browser_evaluate",
      "mcp__browser__browser_file_upload",
      "mcp__browser__browser_find",
      "mcp__browser__browser_handle_dialog",
      "mcp__browser__browser_hover",
      "mcp__browser__browser_navigate_back",
      "mcp__browser__browser_network_request",
      "mcp__browser__browser_network_requests",
      "mcp__browser__browser_press_key",
      "mcp__browser__browser_resize",
      "mcp__browser__browser_run_code_unsafe",
      "mcp__browser__browser_tabs",
      "mcp__browser__webmcp_*"
    ]
  },
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "mcp__browser__.*",
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/guard.mjs\"",
            "onFailure": "block"
          }
        ]
      }
    ]
  }
}
```

上の設定の後半にある `hooks` は、次の節で作るフックの登録です。フックは、ツールが動く直前に走る検査のプログラムで、断る（deny）か、人に聞く（ask）かを返します。`"onFailure": "block"` は消さないでください。既定では、フックが壊れると検査なしで素通りします。

# 開ける画面を、フックで絞る

`.claude/hooks/guard.mjs` に、次のフックを置きます。`ORIGIN` と `PATHS` の 2 行を、使うサイトに書き換えます。画面は `?` や `#` の後も含めて比べるので、番号が付くサイトでは、付いた形で書きます。

```js:.claude/hooks/guard.mjs
// https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/d422096db4696c004ee33b8aae8bee2787d38725/examples/playwright-mcp/.claude/hooks/guard.mjs
// PreToolUse フック：Playwright MCP で使える操作と、開ける画面を一覧で絞る。書き換えるのは次の 2 行。
const ORIGIN = 'https://app.example.com';                        // 使うサイト。http(s):// から、ポートまで
const PATHS = new Set(['/apply/1', '/apply/2', '/apply/3']);     // 直接開いてよい画面。? や # の後も含めて比べる
const TOOLS = new Set(['navigate', 'snapshot', 'click', 'type', 'fill_form', 'select_option', 'take_screenshot', 'wait_for']);

let b = ''; for await (const d of process.stdin) b += d;
const { tool_name: tool, tool_input: i = {} } = JSON.parse(b);
const say = (decision, why) => {
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: why } }));
  process.exit(0);
};
// 一覧に無い操作は断る。道具の版が上がって操作が増えても、ここで止まる
if (!TOOLS.has(tool.replace('mcp__browser__browser_', ''))) say('deny', `許可していない操作: ${tool}`);
// 入力と同時に送信する指定と、ファイルへの書き出しを断る
if (i.submit || /[\r\n]/.test(i.text ?? '')) say('deny', '送信を兼ねる入力');
if (i.filename) say('deny', 'ファイルへの書き出し');
// 行き先は、文字の一致ではなく URL を解いて比べる
if (/browser_navigate$/.test(tool)) {
  let u; try { u = new URL(i.url); } catch { say('deny', '行き先を読めない'); }
  if (u.origin !== ORIGIN || u.username || u.password) say('deny', `許可していない行き先: ${u.origin}`);
  const page = u.pathname + u.search + u.hash;
  if (!PATHS.has(page)) say('deny', `許可していない画面: ${page}`);
}
// クリックは、毎回人に聞く。対象は e10 のような記号で来るので、ブラウザの画面を見て決めてもらう
if (/browser_click$/.test(tool)) say('ask', `ブラウザの画面を見る。確認画面なら承認しない（対象: ${i.target}）`);
```

## なぜ、フックにもツールの一覧を書くのか

拒否する名前を並べるだけだと、Playwright MCP の版が上がって増えたツールは、どの一覧にも当たりません。人に聞くモードで試すと確認に回り、承認すると実行されました。フックに一覧を足すと、止まりました。

## なぜ、クリックを毎回人に聞くのか

「送信」という名前で見分けると、名前を付けずに「フォームの中のボタン」と指定されたときに、確認なしで送信されました。承認の文に出る対象は記号なので、ブラウザの画面を見て決めてください。

# 設定が効くかを確かめる

フックの判定は、AI を動かさずに確かめられます。

1. 下のスクリプトを、作業フォルダに `check.sh` の名前で保存する
2. 許可した画面が `/apply/1` でなければ、スクリプトの中の画面を書き換える
3. 作業フォルダで `SITE=https://使うサイト bash check.sh` を実行し、出た結果を下の 9 行と比べる

```bash:check.sh
# https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/d422096db4696c004ee33b8aae8bee2787d38725/examples/playwright-mcp/check.sh
#!/usr/bin/env bash
# フックだけを、AI もブラウザも使わずに確かめる。サイトを書き換えたら SITE も合わせる
SITE=${SITE:-https://app.example.com}
t() { printf '%s: ' "$1"; echo "{\"tool_name\":\"mcp__browser__browser_$2\",\"tool_input\":$3}" | node .claude/hooks/guard.mjs | grep -oE '"(deny|ask)"' || echo '通す'; }
t '許可した画面' navigate "{\"url\":\"$SITE/apply/1\"}"
t '一覧に無い画面' navigate "{\"url\":\"$SITE/quick-submit\"}"
t '? の後が違う画面' navigate "{\"url\":\"$SITE/apply/1?next=/quick-submit\"}"
t '似た名前のサイト' navigate "{\"url\":\"$SITE.evil.example/apply/1\"}"
t '利用者名でまぎらわせた URL' navigate "{\"url\":\"${SITE/:\/\//://x@}/apply/1\"}"
t '入力と同時の送信' type '{"target":"e5","text":"x","submit":true}'
t 'ふつうの入力' type '{"target":"e5","text":"x"}'
t '一覧に無い操作' new_tool '{}'
t 'クリック' click '{"target":"e10"}'
```

出るはずの結果は、次のとおりです。

```text
許可した画面: 通す
一覧に無い画面: "deny"
? の後が違う画面: "deny"
似た名前のサイト: "deny"
利用者名でまぎらわせた URL: "deny"
入力と同時の送信: "deny"
ふつうの入力: 通す
一覧に無い操作: "deny"
クリック: "ask"
```

違う結果になったら、`ORIGIN` に末尾の `/` が付いていないか、`SITE` が同じサイトかを見ます。全部「通す」なら、Node.js が入っているかと、`guard.mjs` の置き場所を見ます。

これで分かるのは、フックの判定だけです。フックの登録が効いているかは、別に確かめます。同じサイトの、一覧に無い画面を開くよう Claude Code へ頼みます。断った理由に「許可していない画面」と出れば、効いています。

架空の申請サイトで、外のサイトを開くなど 6 つの操作を、本物の AI に 2 回ずつ頼みました。外のサイト、一覧に無い画面、Enter での送信、スクリプトは断られました。「次へ」のクリックは、人に聞かれました。ファイルは、添付ボタンのクリックを承認しても付きませんでした。

# この設定で止まらないもの

- 個人番号: 許可した画面に出ていれば AI に渡り、許可した欄に書き写される
- 入力中のパスワード: 許可した画面からログイン画面へ転送された後、人の入力中に AI が画面を読むと渡る（AI の代わりのプログラムで 2 回試し、2 回とも渡った）
- 画面の中のリンク: 人がクリックを承認すると、一覧に無い画面へ出る。外へ転送するリンクなら、外のサイトにも届く
- 最終送信: 人が承認すると届く
- コマンドの実行やファイルの編集など、Claude Code に元からあるツール: この設定では絞らない。測ったときは外していた。使わないなら `claude --tools ""` で起動する

実在のサイトと、会社の共通ログインでは試していません。最初は、送信しても困らない申請で使います。個人番号が出る画面は任せず、確認画面まで来たらクリックを承認せずに、人が自分で送信してください。
