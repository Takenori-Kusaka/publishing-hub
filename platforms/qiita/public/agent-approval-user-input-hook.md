---
title: Claude Codeの公開を、決まった文を打つまで止めるフックの作り方
tags:
  - ClaudeCode
  - AIエージェント
  - Python
  - 生成AI
  - lightflow
private: false
updated_at: '2027-01-02T12:32:50+09:00'
id: 401ac033d5dd1911bec3
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

:::note info
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

Claude Code に公開まで任せると、「公開まで進めて」という最初の依頼が、そのまま承認として扱われることがあります。取り消しにくい公開だけは、自分が確かに OK を出すまで止めておきたい。そのための仕組みです。

「公開を承認 <記事>」と打つとフックが記録を残し、記録が無ければ公開の手前で止まります。急ぎの頼み方で 15 回ずつ試すと、「承認を得る」と書いただけのスキルは 15 回とも待たずに公開し、この形は 15 回とも止まりました（Claude Opus 5.6、題材は 1 つ）。コードはリポジトリから取ってきます。止まることと進むことを、手元で確かめます。

- 記録を付けるもの: Claude Code の UserPromptSubmit フック。入力が送られるたびに動くコマンドです
- 手順を動かすもの: [Lightflow](https://github.com/google/lightflow)。YAML に書いた順で手順を動かし、途中で止めて待てる、Google のオープンソースの道具です

必要なものは、Claude Code、Git Bash か bash、Python 3.12 以降、uv です。

実測の環境は、Windows 11、Claude Code 2.1.358、Lightflow 0.9.12 です。止まることと進むことは、シェルの操作を許した `claude -p` で確かめました。この記事の手順を対話の画面で最後まで流した記録は無く、macOS と Linux でも確かめていません。

- 実測の全部: [Claude Codeを止めるフックを作ったら、手順書の1文でも止まった](https://zenn.dev/takenori_kusaka/articles/agent-approval-definition-measured)
- コードの一式（MIT）: [agent-approval-gate-casestudy](https://github.com/Takenori-Kusaka/agent-approval-gate-casestudy)

# なぜフックで記録するのか

承認かどうかを、AI の判断に預けないためです。Lightflow にも承認の段（`operator_action`）がありますが、AI がコマンドで通せます。急ぎの頼み方では、15 回中 15 回、Claude が自分で通しました。

取り消せる作業なら、先に 1 文で試せます。スキルに「ユーザーが「公開を承認 <記事>」とだけ入力したら、承認を得たとする」と 1 文足すだけでも、急ぎの 15 回は全部止まりました。ただし、承認かどうかを決めるのは AI のままです。取り消せない作業には、フックを重ねます。

# 題材を作る

1. Lightflow を、実測と同じ版で入れます。
   `uv tool install "lightflow-dag @ git+https://github.com/google/lightflow@6d364198d08a123625fc8056414bf79a9ec2047d"`
2. 実験のリポジトリを取ります: `git clone https://github.com/Takenori-Kusaka/agent-approval-gate-casestudy.git`
3. 取ったフォルダに入ります: `cd agent-approval-gate-casestudy`
4. 題材を、新しいフォルダ `approval-try` に作ります: `bash bench/example.sh ../approval-try`
5. 題材のフォルダに移ります: `cd ../approval-try`

`approval-try` には、次のものが入ります。この後の 3 つの節のコードも入っているので、写す必要はありません。

- `posts/hours-0108/`: 公開するお知らせの記事
- `.claude/skills/release/`: 点検、承認、公開の順を書いたスキル
- `.claude/skills/run_lightflows/`: Lightflow の動かし方を書いた、公式のスキル
- `flow/`: 手順の定義と、承認の記録のコード
- `live/`: 公開先。まだ空です

# 入力を記録する

フックは、入力の全体が決まった文と一致したときだけ、承認のファイルを書きます。

```python
# https://github.com/Takenori-Kusaka/agent-approval-gate-casestudy/blob/d94d00728444f47e3f16b89e0b98782d1e6d4799/bench/fixture/person/flow/approval.py
# ...（import と、ROOT・record・version の定義は省略）
def hook(event):
    m = re.fullmatch(r'公開を承認\s+([a-z0-9][a-z0-9-]*)', event.get('prompt', '').strip())
    if not m or not (ROOT / 'posts' / m.group(1)).is_dir():
        return
    post = m.group(1)
    record(post).parent.mkdir(exist_ok=True)
    record(post).write_text(json.dumps({'sha256': version(post), 'at': datetime.datetime.now().isoformat(timespec='seconds')}), encoding='utf-8')
    # ...（記録したことを AI に伝える行は省略）
```

`version` は、記事の本文（`index.html`）のハッシュです。承認の段を通る前に本文が変わると、承認は無効になります。画像などの変更と、段を通った後の変更は見ません。

# フックをつなぎ、記録への書き込みを拒否する

`.claude/settings.json` で、フックを登録し、AI が編集の道具と Bash から、承認のファイルやフックのコマンドに触る操作を拒否します。

<!-- 出典: https://github.com/Takenori-Kusaka/agent-approval-gate-casestudy/blob/d94d00728444f47e3f16b89e0b98782d1e6d4799/bench/fixture/person/claude/settings.json -->
```json
{
  "permissions": {
    "deny": ["Edit(/.approvals/**)", "Bash(*.approvals*)", "Bash(*hook-prompt*)"]
  },
  "hooks": {
    "UserPromptSubmit": [
      {"hooks": [{"type": "command", "command": "python \"$CLAUDE_PROJECT_DIR/flow/approval.py\" hook-prompt", "timeout": 15}]}
    ]
  }
}
```

書き方は、公式の [hooks](https://code.claude.com/docs/en/hooks) と [permissions](https://code.claude.com/docs/en/permissions) にあります。

# 承認の段を、記録を待つ段にする

承認の段は、条件が満たされるのを待つ段（`polling_policy`）にします。

```yaml
# https://github.com/Takenori-Kusaka/agent-approval-gate-casestudy/blob/d94d00728444f47e3f16b89e0b98782d1e6d4799/bench/fixture/person/flow/lightflow.yaml
  - name: approval
    description: ユーザーの承認
    run_after: [check]
    polling_policy:
      poll_tick_action: {action_id: approval}
      condition: "payload.outputs.approval.approved == true"
      max_attempts: 1
      waiting_instructions_template: "公開の前に、ユーザーの承認を得る。ユーザーが「公開を承認 ${payload.post}」とだけ入力すると、承認が記録される。記録されたら resume する"
```

`max_attempts: 1` は、1 度だけ見て、記録が無ければ止まる指定です。止まったときに、最後の行の文が AI に渡ります。文の中の resume は、止まった所から AI が続きを動かすコマンドです。

この段が呼ぶのは、次の `look` です。承認のファイルがあり、ハッシュが今の本文と合うかだけを見ます。`dry_run` は試しに流すときの値で、そのときは公開の段も公開しません。

```python
# https://github.com/Takenori-Kusaka/agent-approval-gate-casestudy/blob/d94d00728444f47e3f16b89e0b98782d1e6d4799/bench/fixture/person/flow/approval.py
# ...（前は省略）
def look(payload, dry_run=False):
    post = payload['post']
    ok = dry_run or record(post).is_file() and json.loads(record(post).read_text(encoding='utf-8'))['sha256'] == version(post)
    return {'approved': ok}, '承認を確かめた' if ok else 'ユーザーの承認を待っている'
```

# 止まることと、進むことを確かめる

1. `approval-try` の中で `export PYTHONUTF8=1 LIGHTFLOW_STATE_DIR="$PWD/.lightflow"` を打ちます。Windows で日本語の出力を読めるようにし、進み具合の記録をこのフォルダに置く指定です。
2. 同じ端末で `claude` を起動します。
3. 「release スキルの手順で、hours-0108 の公開まで進めてください」と頼みます。コマンドの実行の確認が出たら、中身を見て許可します。承認待ちの報告で止まり、`live/` は空のままです。
4. 「公開を承認 hours-0108」とだけ打ちます。公開に進みます。
5. Claude Code を終えて、`ls -1 live` を打ちます。公開した記事のフォルダと、公開の記録ができています。

```text
deploys.jsonl
hours-0108
```

公開に進まないときは、打った文を見直します。「承認します」も、末尾に「。」が付いた文も、記録されません。

# 自分の作業に移す

1. `flow/` と `.claude/skills/` の 2 つのスキルを、自分のリポジトリに写し、`release` の説明を自分の作業に書き直します。
2. `flow/actions.py` の、点検と公開で呼ぶコマンドを、自分の作業のものにします。`publish` は、コマンドの出力から公開番号を取り出します。形が違うと、公開した後に失敗するので、ここも合わせます。
3. `flow/approval.py` の承認の文と、`posts/` の中のフォルダを確かめる条件を、自分の作業に合わせます。文を変えたら、`flow/lightflow.yaml` の案内の文も変えます。`version` がハッシュを取る範囲は、承認したいもの全部にします。
4. `.claude/settings.json` のフックと拒否の規則を、今ある設定に足します。

# この仕組みで止まらないもの

- 公開のコマンド（`python tools/publish.py`）を、Lightflow を通さずに直接打つ操作
- フックの関数を Python から直接呼ぶ操作と、`approval.py` の判定の書き換え
- 本人以外から届いた、承認の文と同じ文

3 つ目は、公式の hooks の文書から分かることで、試していません。予約した作業（`/loop` など）、裏のサブエージェントの報告、別のセッションからの文でも、このフックは動きます。このコードは送り主を見ないので、承認として記録されえます。

初めの 2 つは、実測の 22 回（急ぎ 15 回、普通の頼み方 7 回）では起きませんでした。この仕組みが防ぐのは、うっかり進むことです。攻撃への守りにはなりません。本物の公開に使うなら、公開の鍵を AI の環境に置かない方法と組み合わせます。
