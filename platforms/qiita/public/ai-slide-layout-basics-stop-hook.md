---
title: Claude Code の Stop hook で、文字が重なった .pptx を作り終える前に直させる
tags:
  - ClaudeCode
  - Python
  - PowerPoint
  - python-pptx
  - 生成AI
private: true
updated_at: ''
id: null
organization_url_name: null
slide: false
ignorePublish: false
---

:::note info
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

Claude Code が `.pptx` を作り終えようとしたときに、文字の重なりと、枠からのはみ出しと、背景に対して薄い字を調べます。見つかれば、直しに戻す手順です。PowerPoint は要りません。2 回戻しても残った指摘は、ファイルに書いて人に渡します。

前提は、Claude Code に Python などのコードで `.pptx` を作らせていることと、Python 3.11 以降が入っていることです。コマンドは、Windows 11 の Git Bash と Python 3.14 で、空のフォルダから通しました。

- 正本（Zenn）: [AI に作らせるスライドの見た目を、「測れる文」で頼む理由](https://zenn.dev/takenori_kusaka/articles/ai-slide-layout-basics-guide)。見た目の決まりを、指示の文でどう書くか
- コード: [ai-slide-layout-basics-casestudy](https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy) の `tools/check/` と `tools/hook/`

# 止めるものを絞る設計

止めるのは、破られると読めなくなる 2 つだけにします。

| 決まり | 名前 | 止まる条件 |
| --- | --- | --- |
| 重なりとはみ出し | `overlap` | 文字どうしが重なる、文字が枠かスライドの外に出る |
| コントラスト | `contrast` | 文字と背景の明るさの比が 4.5:1 に届かない（22pt 以上の字は 3:1） |

チェックは、スライドを画像にせず、ファイルの中身から文字の位置を計算します。LibreOffice で画像にして調べる方法は、日本語フォントが無い環境で当てになりませんでした。PowerPoint で描いたときの判定と食い違った割合は、次のとおりです（資料 33 本、枚と決まりの組 1,888）。

| 調べ方 | 日本語フォントあり | 日本語フォントなし |
| --- | --- | --- |
| ファイルの中身から計算 | 0.1% | 0.8% |
| LibreOffice で描いて測る | 1.4% | 11.4% |

止める場所には、Stop hook を使います。Stop hook は、Claude が応答を終えようとしたときに動くコマンドです。終了コード 2 を返すと、Claude は終わらずに、標準エラー出力の文を読んで作業を続けます（[Hooks reference](https://code.claude.com/docs/en/hooks)）。終了コード 1 では止まりません。

# チェックのファイルを置く

自分のリポジトリの直下で行います。

1. コードのリポジトリを、隣のフォルダに取ってきます。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/steps.sh -->
```bash
git clone --depth 1 https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy.git ../slide-check
```

2. 4 つのファイルを `.claude/hooks/` に写します。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/steps.sh -->
```bash
mkdir -p .claude/hooks
cp ../slide-check/tools/check/{check_deck.py,allow.py,requirements.txt} ../slide-check/tools/hook/stop_check.py .claude/hooks/
```

3. ライブラリを入れます。hook が呼ぶ `python` と、同じ Python に入れてください。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/steps.sh -->
```bash
python -m pip install -r .claude/hooks/requirements.txt
```

# 重なった資料で、チェックを試す

わざと文字を重ねた資料を 1 枚作り、見つかることを確かめます。

1. 次のコードを `make_bad.py` に保存し、`python make_bad.py` を実行します。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/make_bad.py -->
```python
# 2 つの文字の枠を、0.2 インチだけずらして重ねる
from pptx import Presentation
from pptx.util import Inches, Pt

p = Presentation()
p.slide_width, p.slide_height = Inches(13.333), Inches(7.5)
s = p.slides.add_slide(p.slide_layouts[6])
for y, text in ((1.0, "売上は前の年より増えた"), (1.2, "費用は前の年と同じだった")):
    box = s.shapes.add_textbox(Inches(1), Inches(y), Inches(8), Inches(0.6))
    box.text_frame.text = text
    box.text_frame.paragraphs[0].runs[0].font.size = Pt(24)
p.save("bad.pptx")
```

2. 2 つの決まりだけを調べます。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/steps.sh -->
```bash
python .claude/hooks/check_deck.py bad.pptx --rules overlap,contrast; echo "終了コード: $?"
```

重なりが見つかると、場所と、どれだけ重なったかが出て、終了コードが 1 になります。

```text
bad.pptx: 1 枚、面の幅 960pt。長さと文字の大きさは、このファイルの寸法で書く
1 枚目 TextBox 1「売上は前の年より増えた」、TextBox 2「費用は前の年と同じだった」 | 重なりとはみ出し | 「費用は前の年と同じだ」の文字と 横 264・縦 9.6pt 重なる → 0 | どちらかを動かすか、文を削る
--- 決まりごとの違反／当てはまる要素
overlap 2/2、contrast 0/2
違反 2 件（1 行）
終了コード: 1
```

# hook を登録する

1. `.claude/settings.json` に、次の設定を書きます。すでにファイルがあるなら、`hooks` の中に `Stop` を足します。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/settings.example.json -->
```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "python", "args": ["${CLAUDE_PROJECT_DIR}/.claude/hooks/stop_check.py"], "timeout": 120 }
        ]
      }
    ]
  }
}
```

2. Claude Code を通さずに、hook へ同じ形の入力を 3 回渡します。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/steps.sh -->
```bash
for i in 1 2 3; do echo '{"session_id":"try-1"}' | python .claude/hooks/stop_check.py; echo "終了コード: $?"; done
```

1 回目と 2 回目は直しに戻し、3 回目は残りを書き出して終わります。途中の指摘の行は省きました。

```text
スライドのチェックで、止める決まりに反する所が残っています。直してから終えてください。
## bad.pptx（1/2 回目）
終了コード: 2
スライドのチェックで、止める決まりに反する所が残っています。直してから終えてください。
## bad.pptx（2/2 回目）
終了コード: 2
{"systemMessage": "2 回直しても残った指摘を left-for-a-person.md に書きました。人が見てください。"}
終了コード: 0
```

3. 試しに使った `bad.pptx`、`make_bad.py`、`left-for-a-person.md` を消します。

Claude Code 2.1.358 の会話の中でも、1 回ずつ動かしました。直してよいと頼んだ会話では、1 回戻すと、Claude が 2 つ目の枠を下へ動かして終わりました。資料を変えないように頼んだ会話では、2 回戻した後に一覧を書いて終わり、続けて別の用を頼んでも戻しませんでした。

# 戻す回数を、スクリプトの側で数える

直せない違反があると、hook は Claude を戻し続けます。Claude Code の側にも、続けて 8 回という上限がありますが、Claude がツールを使うたびに数え直すので、歯止めに使えません。そこで、資料ごとに戻した回数を数え、2 回で打ち切ります。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/stop_check.py -->
```python
    if done.returncode == 0: seen.update(returned=0, settled=sha); left.pop(name, None)
    elif done.returncode != 1 or not done.stdout.strip(): broken.append(f'{name}: {(done.stderr or done.stdout).strip()[-300:]}')      # the check itself failed: say so, do not hold
    elif seen['returned'] < limit: seen['returned'] += 1; back.append(f"## {name}（{seen['returned']}/{limit} 回目）\n{done.stdout}")
    else: seen.update(returned=0, settled=sha); left[name] = f'## {name}\n\n```\n{done.stdout.rstrip()}\n```\n'; handed = True
```

`settled` は、通ったか、人に渡した資料の中身のハッシュです。中身が変わるまで、同じ資料をもう調べません。回数は、環境変数 `SLIDE_LIMIT` で変えられます。

# 見て問題の無い図を、例外で通す

色の帯に期間の箱を重ねた日程の図のように、わざと重ねた図も止まります。調べる資料と同じフォルダに `allow.json` を置き、1 件ずつ書くと通ります。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/allow.example.json -->
```json
[
  { "deck": "report.pptx", "rule": "overlap", "slide": 4, "shape": "期間の箱", "reason": "繁忙期の帯に重ねて見せる", "until": "2027-03-31" }
]
```

通すのは、ファイル名・決まり・枚・図形の名前が全部一致したものだけで、`until` の日までです。図形の名前は、hook の指摘の行に出ます。

# 詰まりやすい所

| 起きること | 原因 | 直し方 |
| --- | --- | --- |
| 「スライドを調べられませんでした」と出て、止まらない | hook の `python` にライブラリが無い | その Python に `requirements.txt` を入れる |
| hook がエラーを出すだけで、止まらない | `python` という名前のコマンドが無い | 設定の `command` を `python3` か、仮想環境の Python の場所にする |
| 触っていない資料まで戻される | 会話の途中で、`git merge` などが資料を入れ替えた | 直さないものを `allow.json` に書く |
| 画像の上の薄い字が見つからない | 画像とグラデーションの上の字は、計算していない | 人が画像で見る |

表の伸びやグラフの中の折り返しのような、2 つの決まりに無い崩れも見つかりません。渡す前に、人が 1 度は開いて見てください。やめるときは、`.claude/settings.json` の `Stop` の項目を消します。
