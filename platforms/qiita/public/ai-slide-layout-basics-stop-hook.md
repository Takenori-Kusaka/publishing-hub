---
title: Claude Code の Stop hook で、文字が重なった .pptx を作り終える前に直させる
tags:
  - ClaudeCode
  - Python
  - PowerPoint
  - python-pptx
  - 生成AI
private: false
updated_at: '2026-12-28T15:35:49+09:00'
id: 227bcd82ed28d477a8e0
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

:::note info
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

Claude Code が `.pptx` を作り終えようとしたときに、文字の重なりと、枠からのはみ出しと、背景に対して薄い字を調べます。見つかれば、直しに戻す手順です。PowerPoint は要りません。2 回戻しても残った指摘は、ファイルに書いて人に渡します。

前提は、Claude Code に Python などのコードで `.pptx` を作らせていることと、Python 3.11 以降が入っていることです。コマンドは、Windows 11 の Git Bash、Python 3.14、Claude Code 2.1.358 で、空のフォルダから通しました。

見た目の決まりを、指示の文でどう書くかは、[AI に作らせるスライドの見た目を、「測れる文」で頼む理由](https://zenn.dev/takenori_kusaka/articles/ai-slide-layout-basics-guide)に書きました。

# 直しに戻す条件の設計を確かめる

直しに戻すのは、破られると読めなくなる 2 つだけです。

| 決まり | 名前 | 戻す条件 |
| --- | --- | --- |
| 重なりとはみ出し | `overlap` | 文字どうしが重なる、文字が枠の辺をまたぐ、文字が枠かスライドの外に出る、文字が自動で縮められている |
| コントラスト | `contrast` | 文字と背景の明るさの比が 4.5:1 に届かない（22pt 以上の字と、18pt 以上の太字は 3:1） |

チェックは、スライドを画像にせず、ファイルの中身から文字の位置を計算します。調べるのは、会話が始まった後に保存された、プロジェクトのフォルダの中の `.pptx` です。ファイルの名前は問いません。前からあって、保存し直していない資料は調べません。

Stop hook は、Claude が応答を終えようとしたときに動くコマンドです。終了コード 2 を返すと、Claude は終わらずに、標準エラー出力の文を読んで作業を続けます（[Hooks reference](https://code.claude.com/docs/en/hooks)）。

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

3. ライブラリを入れます。hook が呼ぶ `python` と、同じ Python に入れてください。Mac や Linux で断られたら、仮想環境を作って入れます（hook の動きは、Windows でだけ確かめました）。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/steps.sh -->
```bash
python -m pip install -r .claude/hooks/requirements.txt
```

# 重なった資料で、チェックを試す

わざと文字を重ねた資料を 1 枚作り、見つかることを確かめます。

1. 次のコードを `make_bad.py` に保存します。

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

2. 資料を作って、2 つの決まりだけを調べます。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/steps.sh -->
```bash
python make_bad.py
python .claude/hooks/check_deck.py bad.pptx --rules overlap,contrast; echo "終了コード: $?"
```

重なりが見つかると、場所と、どれだけ重なったかが出て、終了コードが 1 になります。「→ 0」は、重なりを 0 にする、という直しの目標です。

```text
bad.pptx: 1 枚、面の幅 960pt。長さと文字の大きさは、このファイルの寸法で書く
1 枚目 TextBox 1「売上は前の年より増えた」、TextBox 2「費用は前の年と同じだった」 | 重なりとはみ出し | 「費用は前の年と同じだ」の文字と 横 264・縦 9.6pt 重なる → 0 | どちらかを動かすか、文を削る
--- 決まりごとの違反／当てはまる要素
overlap 2/2、contrast 0/2
違反 2 件（1 行）
終了コード: 1
```

# hook を登録する

1. 自分だけで試すうちは `.claude/settings.local.json` に、次の設定を書きます。手で作ったときは、このファイルと `left-for-a-person.md` を `.gitignore` に足します。すでにファイルがあるなら、`hooks` の中に `Stop` を足します。`Stop` もあるなら、その `[ ]` の中に 1 件足します。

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

2. Claude Code を通さずに、hook へ会話の番号だけを 3 回渡します。やり直すときは、`try-1` を別の名前に替えます。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/steps.sh -->
```bash
for i in 1 2 3; do echo '{"session_id":"try-1"}' | python .claude/hooks/stop_check.py; echo "終了コード: $?"; done
```

1 回目と 2 回目は直しに戻し、3 回目は残りを書き出して終わります。

```text
スライドのチェックで、止める決まりに反する所が残っています。直してから終えてください。
## bad.pptx（1/2 回目）
（指摘の行は省略）
終了コード: 2
スライドのチェックで、止める決まりに反する所が残っています。直してから終えてください。
## bad.pptx（2/2 回目）
（指摘の行は省略）
終了コード: 2
{"systemMessage": "2 回直しても残った指摘を left-for-a-person.md に書きました。人が見てください。"}
終了コード: 0
```

3. `bad.pptx` と `left-for-a-person.md` を消し、Claude Code を開いて、`/hooks` の一覧に `Stop` が出ることを見ます。

4. Claude に、次のように頼みます。

```text
python make_bad.py を実行してください。終わろうとして指摘を受けたら、make_bad.py を直して作り直してください。
```

1 回戻されて、2 つ目の枠を下へ動かした資料ができれば、動いています。終わったら、`bad.pptx` と `make_bad.py` を消します。

直しに戻すのは、資料ごとに 2 回までです。回数は、設定の `env` に `SLIDE_LIMIT` を書くと変えられます。通った資料と、人に渡した資料は、中身が変わるまでもう調べません。

チームで使うと決めたら、設定を `.claude/settings.json` に移します。全員の PC で動くので、ライブラリも全員に要ります。やめるときは、足した 1 件を設定から消します。

# 見て問題の無い図を、例外で通す

色の帯に期間の箱を重ねた日程の図のように、わざと重ねた図も、直しに戻されます。調べる資料と同じフォルダに `allow.json` を置き、1 件ずつ書くと通ります。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-layout-basics-casestudy/blob/main/tools/hook/try/allow.example.json -->
```json
[
  { "deck": "report.pptx", "rule": "overlap", "slide": 4, "shape": "期間の箱", "reason": "繁忙期の帯に重ねて見せる", "until": "2027-03-31" }
]
```

通すのは、ファイル名・決まり・枚・図形の名前が全部一致したものだけで、`until` の日までです。`reason` が空だと通りません。hook の指摘の 1 行につき 1 件を書くので、文字どうしの重なりは、2 つの図形の分で 2 件になります。

# 詰まりやすい所

| 起きること | 原因 | 直し方 |
| --- | --- | --- |
| 「スライドを調べられませんでした」と出て、直しに戻らない | hook の `python` にライブラリが無いか、`allow.json` の書き方が違う | 続きに出る文を読み、ライブラリを入れるか、`allow.json` を直す |
| hook がエラーを出すだけで、直しに戻らない | `python` という名前のコマンドが無い | 設定の `command` を `python3` か、仮想環境の Python の場所にする |
| 触っていない資料まで戻される | 会話の途中で、`git merge` などが資料を保存し直した | 直さないものを `allow.json` に書く |
| 資料が何十本も入れ替わると、直しに戻らない | 1 本に 1〜2 秒かかり、`timeout` の 120 秒を過ぎた | `timeout` を延ばす |
| 画像の上の薄い字が見つからない | 画像とグラデーションの上の字は、計算していない | 人が画像で見る |

表の伸びやグラフの中の折り返しのような、2 つの決まりに無い崩れも見つかりません。渡す前に、人が 1 度は開いて見てください。
