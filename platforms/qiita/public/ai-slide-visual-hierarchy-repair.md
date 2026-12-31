---
title: Claude Code が作った .pptx の、いちばん目立つ所を一覧にして、題と合うように直させる
tags:
  - ClaudeCode
  - Python
  - PowerPoint
  - python-pptx
  - 生成AI
private: false
updated_at: '2026-12-31T10:34:58+09:00'
id: 8285fb616b5a589347f9
organization_url_name: null
slide: false
ignorePublish: false
posting_campaign_uuid: null
agreed_posting_campaign_term: false
---

:::note info
この記事は、生成AIを使って作成し、筆者が内容を確認・修正したうえで公開しています。
:::

もう作った `.pptx` から、スライドごとにいちばん目立つ所の一覧を作り、Claude Code に渡して、題（スライドのタイトル）と合うように直させる手順です。題と合う割合は、「見直して」と頼むだけでは 35% から 36%、題に合わせてと頼んで一覧も渡すと 59% でした（参考）。PowerPoint は要りません。

前提は、Claude Code と Python 3.11 以降が入っていることです。コマンドは、Windows 11 の Git Bash、Python 3.14、Claude Code 2.1.358 で通しました。直しの効き目を測ったのは、作った Python のコードと元の文書がある資料だけです。

これから作る資料なら、どこを目立たせるかを、先に頼みます。その文と実測は、[AI のスライドは、目立つ所が題とずれる。場所を文で頼むと、合う割合は 35% から 78% になった](https://zenn.dev/takenori_kusaka/articles/ai-slide-visual-hierarchy-guide)で読めます。

# 一覧を渡す設計の理由：「見直して」では変わらなかった

依頼文だけで作らせた同じ 18 本を、4 通りの頼み方で直させました（Claude Opus 5.6、1 本 6 枚）。題と合う割合は、別の AI が最初に目を向けた所が、題の言うことを示していたスライドの割合です。人の目では測っていない、参考の値です。

| 頼み方 | 題と合う割合 |
| --- | --- |
| 直す前 | 35% |
| 「見直して」 | 36% |
| 題に合わせて、と頼む | 47% |
| 題に合わせて、と頼み、スライドの画像も渡す | 48% |
| 題に合わせて、と頼み、目立つ所の一覧も渡す | 59% |

一覧は、[`check_focus.py`](https://github.com/Takenori-Kusaka/ai-slide-visual-hierarchy-casestudy/tree/main/tools/check) が作ります。字の大きさと色はふつうの字と、塗りは背景と比べて、いちばん差の大きい所を挙げます。

# check_focus.py を置く

空のフォルダを作り、その中で行います。

1. `check_focus.py` を取ってきます。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-visual-hierarchy-casestudy/blob/main/tools/check/try/steps.sh -->
```bash
curl -fsSO https://raw.githubusercontent.com/Takenori-Kusaka/ai-slide-visual-hierarchy-casestudy/main/tools/check/check_focus.py
```

2. 試しの資料を作るためのライブラリ、[python-pptx](https://python-pptx.readthedocs.io/) を入れます。`check_focus.py` は、Python だけで動きます。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-visual-hierarchy-casestudy/blob/main/tools/check/try/steps.sh -->
```bash
python -m pip install python-pptx
```

# 題とずれた資料を作る

題は「144 件」の話なのに、「181 件」がいちばん目立つ資料を作ります。

1. 次のコードを `make_demo.py` に保存します。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-visual-hierarchy-casestudy/blob/main/tools/check/try/make_demo.py -->
```python
# 題は「144 件」の話なのに、「181 件」がいちばん目立つ資料を作る（数は架空）
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Inches, Pt

RED, INK = RGBColor(0xB9, 0x38, 0x15), RGBColor(0x22, 0x22, 0x22)
p = Presentation()
p.slide_width, p.slide_height = Inches(13.333), Inches(7.5)


def slide(title):
    s = p.slides.add_slide(p.slide_layouts[5])
    s.shapes.title.left, s.shapes.title.top = Inches(0.8), Inches(0.5)
    s.shapes.title.width, s.shapes.title.height = Inches(11.7), Inches(0.9)
    s.shapes.title.text = title
    s.shapes.title.text_frame.paragraphs[0].runs[0].font.size = Pt(28)
    return s


def text(s, words, x, y, w, size, color=INK, bold=False):
    f = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(size / 40)).text_frame
    f.text = words
    font = f.paragraphs[0].runs[0].font
    font.size, font.color.rgb, font.bold = Pt(size), color, bold


slide("二重出荷の報告")

s = slide("二重に出荷した 181 件のうち、144 件は中央倉庫だった")
text(s, "181 件", 0.8, 1.7, 4, 54, RED, True)
text(s, "二重に出荷した件数", 0.8, 2.8, 5, 16)
rows = [("倉庫", "二重に出荷した件数"), ("中央倉庫", "144 件"), ("西倉庫", "22 件"), ("北倉庫", "15 件")]
t = s.shapes.add_table(len(rows), 2, Inches(0.8), Inches(3.6), Inches(8), Inches(2.4)).table
for r, row in enumerate(rows):
    for c, words in enumerate(row):
        t.cell(r, c).text = words
        t.cell(r, c).text_frame.paragraphs[0].runs[0].font.size = Pt(16)

p.save("deck.pptx")
```

2. 資料を作ります。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-visual-hierarchy-casestudy/blob/main/tools/check/try/steps.sh -->
```bash
python make_demo.py
```

`deck.pptx` ができます。

# 目立つ所を一覧にする

一覧を `check.txt` に書き出して、中を見ます。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-visual-hierarchy-casestudy/blob/main/tools/check/try/steps.sh -->
```bash
python check_focus.py deck.pptx > check.txt
cat check.txt
```

2 枚目では、赤い「181 件」と、表の見出しの青い塗りが競っています。「割れている」は、目立つ所が 2 つ以上あって、1 つに決まらないという意味です。題の言う「144 件」は、挙がっていません。かっこの中の「差」は、ふつうの字や背景との色の違いです。

```text
2 枚目「二重に出荷した 181 件のうち、144 件は中央倉庫だった」 いちばん目立つ所: 割れている
  - 「181 件」 字の大きさ 54pt（ふつうの字の 3.38 倍）、字の色 B93815（差 70）
  - 「倉庫 / 二重に出荷した件数」 塗り 4F81BD（差 60）
focus.json が無いので、一覧だけを出した。題と合っているかは分からない
```

`focus.json` は、スライドごとに目立たせる所を書いておくファイルで、この手順では使いません。1 枚目は表紙とみなして、調べません。

# 一覧を渡して直させる

1. 同じフォルダで Claude Code を開き、次の文を貼ります。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-visual-hierarchy-casestudy/blob/main/tools/check/try/ask.md -->
```markdown
このフォルダの deck.pptx は、make_demo.py が作ったスライドです。題（スライドのタイトル）で言っていることが、いちばん目立つように直してください。いまのスライドで、枚ごとにいちばん目立つ印がどこに付いているかを調べた結果が check.txt にあります。読んでから直してください。

- 直したものを、同じ deck.pptx という名前で保存してください。枚数はそのままにし、伝えている内容は変えないでください
```

2. 直し終わったら、もう 1 度調べます。

<!-- 出典: https://github.com/Takenori-Kusaka/ai-slide-visual-hierarchy-casestudy/blob/main/tools/check/try/steps.sh -->
```bash
python check_focus.py deck.pptx
```

いちばん目立つ所が「144 件」の 1 つになれば、一覧の上では題と合っています。

```text
2 枚目「二重に出荷した 181 件のうち、144 件は中央倉庫だった」 いちばん目立つ所: 1 つ
  - 「144 件」 字の大きさ 54pt（ふつうの字の 3.38 倍）、字の色 B93815（差 70）
focus.json が無いので、一覧だけを出した。題と合っているかは分からない
```

手元の `CLAUDE.md` などを読ませない `claude -p` で、フォルダを分けて 3 回試し、3 回ともこの結果でした。1 回は 43〜48 秒、費用は定価の計算で 0.34〜0.45 ドルです。

# 題を隠して、人が見る

一覧が 1 つになっても、題と合っているとは限りません。`check_focus.py` は題の意味を読まないので、最後は人が開いて見ます。

1. 題を手で隠して、最初に見えた所を指します。
2. 指した所だけで、題の中身を言えるか答えます。
3. 違う所を指したら、目立たせる所を書いて頼み直します。
4. 場所が合っても、題の中身を言えないなら、割合や目標の値を横に足します。

試しの資料の「144 件」は、題の数字を大きくしただけなので、題を読んだ人に新しいことは伝わりません。「144 件の横に、181 件の約 80% と書き足して」のように頼みます。

# 自分の資料で使う

資料 1 本につき、フォルダを 1 つ用意します。

1. 資料を `deck.pptx` という名前で写し、作ったコードと、元の文書も同じフォルダに置きます。
2. `check_focus.py` を写し、一覧を `check.txt` に書き出します。
3. 頼む文の 1 文目を「このフォルダの deck.pptx は、（元の文書の名前）の内容をまとめたスライドで、（コードの名前）が作りました」に替えて貼ります。

18 本で測ったときの文は、書き出しが少し違い、元の文書の名前も入っていました。コードが無ければ、1 文目を「（元の文書の名前）の内容をまとめたスライドです」で終えます。この形は測っていません。

# 詰まりやすい所

| 起きること | 原因 | 直し方 |
| --- | --- | --- |
| `curl` が引数の誤りで止まる、`check.txt` の日本語が化ける | Windows PowerShell 5.1 では、`curl` が別の命令を指し、`>` が別の文字コードで書き出す | Git Bash で流す |
| 目立つ所の一覧でなく、`focus.json` との違いが出る | 同じフォルダに `focus.json` がある | `python check_focus.py deck.pptx --focus none` と打つ |
| 太字だけの所や、画像、SmartArt の中が挙がらない | 比べる対象に入っていない | 人が開いて見る |
| 直した後も「割れている」と出る | 表の見出しや、1 行おきの塗りが残っている | 挙がった所の塗りを外すように、もう 1 度頼む |
| `python` が見つからない | macOS と Linux では、名前が `python3` のことがある | `python3` と打つ |
| `pip` が、入れるのを断る | OS が管理する Python を使っている | `python3 -m venv .venv` で作った環境で行う |
