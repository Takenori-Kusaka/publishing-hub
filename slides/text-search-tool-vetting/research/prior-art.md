# 先行する記事と道具の調査

- 調べた日: 2026-12-25
- 調べ方: Web 検索 9 回(日本語と英語)。語は「qmd」「Claude Code の会話記録の検索」「grep のメモリ枯渇」「エージェント向けのローカル全文検索」「FTS5 trigram 日本語」「grep を止めるフック」
- 読み方: 「本文」と書いたものは本文の抜粋を読んだ。ほかは、検索結果の要約だけを見た。網羅ではない

## 1. 見つかったもの

| # | 記事・道具 | 何を扱うか | 今回と重なる所 | 読んだ範囲 |
| --- | --- | --- | --- | --- |
| 1 | Zenn「溜めたナレッジ、Claude Code はちゃんと読めてる？ grep と埋め込みを 104 ノートで測って hikidasu を作った」 https://zenn.dev/rererr_engineer/articles/grep-vs-embedding-knowledge-search | 日本語の 104 ノート、20 問で、grep・qmd search・vsearch・query を Recall@5 で比べる | 日本語の文書での qmd の実測。質問文では qmd search が 0 件になること。仕組みの説明(日本語を 1 文字ずつ空けて索引し、フレーズとして探す。語は AND)。今回の 3 問の比較より、ずっと厚い | 本文 |
| 2 | Zenn「Claude Codeに過去の会話を思い出させる」 https://zenn.dev/babarot/articles/claude-code-session-recall | 会話記録を SQLite に取り込み、Claude に grep ではなく DB を検索させる | 会話記録の検索を索引に替える、という主張そのもの | 抜粋 |
| 3 | Zenn「『Claude Codeとのあの会話どこだっけ？』から学ぶ、文書検索の段階的な進化」 https://zenn.dev/keino/articles/b5dd8d8e5af490 | grep(全部を読む)→ 転置インデックス → ベクトル検索 → RAG の段階 | 「grep は毎回全部を読む。索引なら引くだけ」という説明 | 抜粋 |
| 4 | Zenn「Markdownノートを日本語で全文検索できるCLI『mikke』を作った」 https://zenn.dev/kimushun1101/articles/mikke-markdown-search-cli | 数百ファイルの Markdown を、FTS5 の trigram で検索する CLI。エージェントに使わせる | リポジトリのドキュメントの検索、FTS5 trigram、結果を短く返してコンテキストを節約する | 抜粋 |
| 5 | note「qmd で始めるローカル AI 検索」 https://note.com/timakin/n/nbaa645e013c5 、Zenn「ローカルドキュメント探しの工数を、CLI一発に圧縮した話」 https://zenn.dev/ryu_techgeek/articles/341f5ae51f20e2 、Zenn「QMDのRustポートを作った」 https://zenn.dev/akrisn/articles/introduction_rqmd | qmd の紹介と使い方 | qmd の 3 つの検索の使い分け、コレクション | 抜粋 |
| 6 | Zenn「エージェント型検索とdocs as codeで回す社内ナレッジ設計」 https://zenn.dev/yusaj/articles/agentic-search-docs-as-code | 文書は、丸ごと読む → grep → RAG の順で選ぶ、という設計 | grep で足りる範囲の見立て(今回と逆向きの主張) | 抜粋 |
| 7 | Zenn「sui-memory の FTS5 の調整」 https://zenn.dev/mtk0/articles/sui-memory-fts5-search-tuning 、DEV Community の FTS5 の記事 | FTS5 の trigram と、2 文字の語を LIKE に回すこと | 5 章の中身と同じ | 要約 |
| 8 | 会話記録の検索の道具: cc-search、clio、convo、RawClaw、ai-conversation-search、Claudex | jsonl を SQLite と FTS5 に索引する | 会話記録の検索。今回の審査で不合格にしたものを含む | 要約 |
| 9 | syntext(コードの検索の索引)のフック | 索引があるとき、Claude Code の Grep を止めるか書き換える | grep をフックで止めて、索引へ向ける | 要約 |
| 10 | qmd-ja(qmd の派生) https://claudepluginhub.com/plugins/joycodetech-qmd-ja | 形態素解析で日本語の BM25 を改める、と説明している | 日本語のキーワード検索の弱さへの対処。審査も試験もしていない | 要約 |
| 11 | GNU grep の不具合の報告と手引き(Red Hat の Bug 198165 など) | grep は 1 行をメモリに持つので、改行の無い大きなファイルでメモリが増える | 事故の原因の候補。今回の切り分けはしていない | 要約 |

## 2. 分かったこと

- **部品ごとには、どれも先行する記事がある。** qmd の紹介、会話記録を SQLite で検索すること、FTS5 の trigram と LIKE、grep を止めるフック、「grep は全部を読む」という説明
- **日本語の文書での qmd の実測は、#1 のほうが厚い。** 今回は 3 問、#1 は 20 問と Recall@5。今回の「自然な文では 0 件」は #1 と同じ結果で、#1 は仕組みまで説明している
- **#1 は、キーワードでは grep(語ごとの和)が qmd search より上だった(0.666 対 0.402)と報告している。** 「qmd に替えると見つかりやすくなる」とは書けない。替える理由は、読む量、出力の量、事故の防止に置く
- **見つからなかったもの(この調べ方の範囲で):** grep のメモリの事故から始まる記録。道具を入れる前のサプライチェーンの審査(人数、コード、依存、署名)と、その記録の訂正(npm 11 の install script)。Windows の CUDA で落ちて Vulkan で動いた、という日本語の記録。ドキュメントと会話記録の 2 つを、1 つの枠組みで扱う記事

## 3. 今回の記事の位置(案)

同じ内容の記事は見つからなかった。ただし重なりは大きい。書くなら、次の向きにする(構成案の 1 節)。

- 中心は「選び方と入れ方」に置く。検索の精度の比較は #1 を引き、今回の 3 問は補いにとどめる
- 先行する記事と道具を、本文で名前を挙げて引く
- 書くかどうかは、オーナーが決める

## 4. 追記(2026-12-26): 1 番の記事を読み直した

- 公開日は 2026-10-04。Recall@5 の表は 2 つある。日本語のコーパスで、grep(キーワード、語ごとの和、行数順)0.666、qmd search(キーワード)0.402、qmd search(質問の文)0.000、qmd vsearch(質問の文)0.628、qmd query(質問の文)0.863
- 0.863 は、その記事の中で別の値(日本語に特化した埋め込みを直接測った、キーワード入力の値)にも出てくる。スライドと記事では、qmd query(質問の文)の値として引いた
- その記事の結論は「検索器としての grep は同義語と表記ゆれを落とすが、エージェントに探させると差はほぼない」「埋め込みを足す理由は精度ではなく費用」。勧めている構成は、日本語に特化した埋め込みを常駐させ、外れたら grep に落とすもの
- したがって、「grep と意味での検索を組み合わせる」という結論は、先行する記事にある。今回の違いは、順(速い検索を先に)、会話記録を分けること、危ない grep をフックで止めること、審査と訂正
