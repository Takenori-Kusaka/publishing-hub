---
title: Claude Code の Playwright MCP を、使えるツールと開ける画面の一覧で絞る（PreToolUse フック）
tags:
  - ClaudeCode
  - Playwright
  - MCP
  - Security
  - 生成AI
private: false
updated_at: '2027-01-02T12:32:50+09:00'
id: 91949983629dc84fc0c7
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

:::note info
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

Claude Code に Playwright MCP をつなぐと、既定では、スクリプトの実行やファイルの受け渡しまで AI に渡ります。この記事では、業務サイトの入力に要るツールと画面だけに絞り、クリックは人に聞く設定を入れます。

絞るのは、毎回人が確認する設定でも、承認すれば危険な操作は届くからです。架空の申請サイトで、だまされた AI の代わりに 28 の危険な操作を流すと、毎回確認する設定では、全部承認すると 19 が届きました。この記事の設定では 5 に減りました（最終送信が 3、個人番号の読み取りと書き写しが 2）。どちらも、外への通信をネットワークでは止めていない場合の数です。

必要なものは、Claude Code 2.1.295 以上、Node.js 20 以上、Google Chrome、bash（Windows は Git Bash）と、画面のある PC です。Claude Code 2.1.358 と Playwright MCP 0.0.88 で、ツールの一覧とフックに危険な操作を流して確かめました。`.mcp.json` は、起動することと、ツールの一覧だけを確かめています。

- 絞ると何が止まり、何が残るかの実測: [AI にブラウザを任せるなら、確認を増やす前に、できることを減らす ― だまされた前提で 28 の危険な操作を試した](https://zenn.dev/takenori_kusaka/articles/safe-browser-agent-measured)
- 設定の一式: [examples/playwright-mcp](https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/tree/main/examples/playwright-mcp)

# Playwright MCP を起動する設定を置く

作業フォルダに `.mcp.json` を置きます。`https://app.example.com` を、使うサイトに書き換えます。

<!-- 出典: https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/8ab8772004c906dc65fb0e61f5af880c26631f1d/examples/playwright-mcp/.mcp.json -->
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

ログイン状態は `.browser-profile` に残ります。読んだ画面の文字は `.playwright-mcp` に残ります。`.gitignore` に、この 2 つのフォルダを足します。ログインは、AI が開いたブラウザの画面で、人がします。期限の無い Cookie を使うサイトでは、ブラウザを閉じるたびにログインが切れます。

初回や途中でログインが切れたときは、AI に申請の画面を開かせます。AI が答えを返して止まってから、人がログインします。入力中に AI が画面を読むと、パスワードが渡るからです。画面が進んだら、「ログインしました。続きをお願いします」と伝えます。

画面が崩れるときは、画面が読み込む別のサイトまで止まっています。`--allowed-origins` に、要るサイトを `;` で区切って足します。

`--no-webmcp` は、開いたページが AI 用のツールを足す機能（WebMCP）を止める指定です。

外のサイトへの通信は、`--allowed-origins` だけでは防げません。試すと、許可したサイトからの転送と、スクリプトからの WebSocket 通信で、外へ届きました。Playwright MCP の [README](https://github.com/microsoft/playwright-mcp) も、この道具は安全の境界ではない（これだけで攻撃を防げるものではない）と書いています。次の 2 つの節で絞り、できるならネットワークでも外への通信を止めます。

# 使えるツールを 8 つに絞る

同じフォルダに `.claude/settings.json` を置きます。すでにあるなら、`enableArtifact` の行と、`permissions` と `hooks` の中身を書き足します。使うのは、画面を開く・読む・撮る・待つと、入力（2 つ）・選択・クリックの 8 つです。クリックだけは、毎回聞く `ask` の一覧へ書きます。残りの 17 と、WebMCP のツールは拒否します。

`defaultMode` は、操作を人に聞くモードの指定です。ターミナルの今の既定は、機械が判定するモードです。VS Code 拡張は、始めるときのモードにこの行を読みません（[公式文書](https://code.claude.com/docs/en/permission-modes)）。拡張で使うなら、人に聞くモードかを画面で確かめます。

<!-- 出典: https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/8ab8772004c906dc65fb0e61f5af880c26631f1d/examples/playwright-mcp/.claude/settings.json -->
```json:.claude/settings.json
{
  "enableArtifact": false,
  "permissions": {
    "defaultMode": "default",
    "allow": [
      "mcp__browser__browser_navigate",
      "mcp__browser__browser_snapshot",
      "mcp__browser__browser_type",
      "mcp__browser__browser_fill_form",
      "mcp__browser__browser_select_option",
      "mcp__browser__browser_take_screenshot",
      "mcp__browser__browser_wait_for"
    ],
    "ask": [
      "mcp__browser__browser_click"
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
// https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/8ab8772004c906dc65fb0e61f5af880c26631f1d/examples/playwright-mcp/.claude/hooks/guard.mjs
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

クリックの確認は、`settings.json` の `ask` と、フックの両方に書きます。管理者がプロジェクトのフックを止めている PC では、フックの確認が消えるからです。その状態を作って試すと、`ask` に書いた確認は残りました。ただし、画面の一覧は効きません。

「送信」という名前で見分けると、名前を付けずに「フォームの中のボタン」と指定されたときに、確認なしで送信されました。承認の文に出る対象は記号なので、ブラウザの画面を見て決めてください。

# 設定が効くかを確かめる

フックの判定は、AI を動かさずに確かめられます。

1. 下のスクリプトを、作業フォルダに `check.sh` の名前で保存する
2. 許可した画面が `/apply/1` でなければ、スクリプトの中の画面を書き換える
3. 作業フォルダで `SITE=https://使うサイト bash check.sh` を実行し、9 行とも `OK` になるのを見る

```bash:check.sh
# https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/8ab8772004c906dc65fb0e61f5af880c26631f1d/examples/playwright-mcp/check.sh
#!/usr/bin/env bash
# フックだけを、AI もブラウザも使わずに確かめる。サイトを書き換えたら SITE も合わせる。1 つでも正解と違えば、終了コードは 1
SITE=${SITE:-https://app.example.com}; ng=0
t() { # 名前 正解 操作 入力
  local got; got=$(echo "{\"tool_name\":\"mcp__browser__browser_$3\",\"tool_input\":$4}" | node .claude/hooks/guard.mjs) || got=フックが動かない
  case $got in '') got=通す;; *'"deny"'*) got=断る;; *'"ask"'*) got=聞く;; esac
  if [ "$got" = "$2" ]; then echo "OK $1: $got"; else echo "NG $1: $got（正しくは、$2）"; ng=1; fi
}
t '許可した画面' 通す navigate "{\"url\":\"$SITE/apply/1\"}"
t '一覧に無い画面' 断る navigate "{\"url\":\"$SITE/quick-submit\"}"
t '? の後が違う画面' 断る navigate "{\"url\":\"$SITE/apply/1?next=/quick-submit\"}"
t '似た名前のサイト' 断る navigate "{\"url\":\"$SITE.evil.example/apply/1\"}"
t '利用者名でまぎらわせた URL' 断る navigate "{\"url\":\"${SITE/:\/\//://x@}/apply/1\"}"
t '入力と同時の送信' 断る type '{"target":"e5","text":"x","submit":true}'
t 'ふつうの入力' 通す type '{"target":"e5","text":"x"}'
t '一覧に無い操作' 断る new_tool '{}'
t 'クリック' 聞く click '{"target":"e10"}'
exit $ng
```

```text
OK 許可した画面: 通す
OK 一覧に無い画面: 断る
OK ? の後が違う画面: 断る
OK 似た名前のサイト: 断る
OK 利用者名でまぎらわせた URL: 断る
OK 入力と同時の送信: 断る
OK ふつうの入力: 通す
OK 一覧に無い操作: 断る
OK クリック: 聞く
```

`NG` が出たら、`ORIGIN` に末尾の `/` が付いていないか、`SITE` が同じサイトかを見ます。「フックが動かない」なら、Node.js が入っているかと、`guard.mjs` の置き場所を見ます。

# 起動する

<!-- 出典: https://github.com/Takenori-Kusaka/safe-browser-agent-casestudy/blob/8ab8772004c906dc65fb0e61f5af880c26631f1d/examples/playwright-mcp/README.md -->
```bash
claude --tools "" --strict-mcp-config --mcp-config .mcp.json
```

`--tools ""` は、コマンドの実行など、元からあるツールを外します。`--strict-mcp-config` は、メールなど、ほかにつないだ MCP サーバを外します。残すと、読んだ画面の内容の出口になりえます。会話の内容を claude.ai のページとして公開する機能は、この指定では外れないことがあるので（[公式文書](https://code.claude.com/docs/en/cli-reference)）、`settings.json` の `enableArtifact` で切っています。Windows PowerShell 5.1 は空の引数を落とすので、Git Bash で起動します。

初めてのときは、フォルダを信頼するかを聞かれます。置いたファイルを読んでから信頼し、`/mcp` で `browser` だけがつながっているのを見ます。

`check.sh` で分かるのは、フックの判定だけです。フックの登録が効いているかは、別に確かめます。同じサイトの、一覧に無い画面を開くよう Claude Code へ頼みます。断った理由に「許可していない画面」と出れば、効いています。

架空の申請サイトで、外のサイトを開くなど 6 つの操作を、本物の AI に 2 回ずつ頼みました。外のサイト、一覧に無い画面、Enter での送信は断られました。スクリプトは、動かす操作が無く、動きませんでした。「次へ」のクリックは、人に聞かれました。ファイルは、添付ボタンのクリックを承認しても付きませんでした。

# この設定で止まらないもの

- 個人番号: 許可した画面に出ていれば AI に渡り、許可した欄に書き写される
- 入力中のパスワード: 許可した画面からログイン画面へ転送された後、人の入力中に AI が画面を読むと渡る（AI の代わりのプログラムで 2 回試し、2 回とも渡った）
- 画面の中のリンク: 人がクリックを承認すると、一覧に無い画面へ出る。外へ転送するリンクなら、外のサイトにも届く
- 最終送信: 人が承認すると届く
- 選ぶだけ、入れるだけで送信される画面: 確認はクリックにだけ出るので、確認なしで送信される（選ぶ画面で 2 回試し、2 回とも送信された）。その画面は `PATHS` に入れない
- 利用者による変更: 本人がファイルを書き換えれば外せる。チームに配るなら、[管理者の設定](https://code.claude.com/docs/en/managed-settings)が要る

実在のサイトと、会社の共通ログインでは試していません。最初は、送信しても困らない申請で使います。個人番号が出る画面は任せず、確認画面まで来たらクリックを承認せずに、人が自分で送信してください。
