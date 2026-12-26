// Part 2(止める)。フックの入れ方と確かめ方、止めるもの・通すもの、止めない形。
// 読み手: persona-multi-agent-operator。元の文書は記事の「grep をフックで止める」。
export default (L) => {
  const { x: X, w: W } = L.LAYOUT;

  L.section(`Part ${L.no()} 止める`);

  // 1. 入れ方と確かめ方(型: 手順とコード)
  {
    const s = L.content('フックは、置く、登録する、確かめる、書き換える、の順に入れる', {
      lead: '止まれば、代わりのコマンドの文が出て、終了コードが 2 になる',
      notes: 'フックの入れ方です。1 つ目に、スクリプト block_grep.py を、リポジトリの scripts/hooks/ に置きます。スクリプトは、置き場所の 2 つ上のフォルダをリポジトリとみなします。2 つ目に、リポジトリの .claude/settings.json に、PreToolUse のフックとして登録します。対象のツールは、Bash、PowerShell、Grep です。3 つ目に、スクリプトに grep コマンドを呼ぶ入力を渡して、確かめます。止まれば、代わりのコマンドを並べた文が出て、終了コードが 2 になります。この文はエージェントにも見えるので、エージェントは次の手を選べます。4 つ目に、その文を、自分のリポジトリのコマンドと理由に書き換えます。確かめたのは、スクリプトに同じ形の入力を渡した範囲です。Claude Code を起動して、フックが呼ばれる所までは通していません。',
      refs: { art: '「grep をフックで止める」の手順 1〜4' },
    });
    L.flow(s, [
      { t: '1 置く', d: 'block_grep.py を\nscripts/hooks/ に' },
      { t: '2 登録する', d: '.claude/settings.json の\nPreToolUse に' },
      { t: '3 確かめる', d: 'grep を呼ぶ入力を\n渡す' },
      { t: '4 書き換える', d: '返す文を、自分の\nコマンドと理由に' },
    ], { x: X, y: 2.05, w: W, h: 1.5, tSize: 17, dSize: 13 });
    L.code(s, 'echo \'{"tool_name":"Bash","tool_input":{"command":"grep -r foo ."}}\' | python -X utf8 scripts/hooks/block_grep.py; echo "終了コード: $?"\n\nシェルの grep 系と、会話記録・リポジトリ外への Grep は止めています(以下略)\n終了コード: 2', { x: X, y: 3.85, w: W, h: 1.6, fontSize: 12 });
    L.note(s, 'provisional', 'Claude Code から呼ばれる所は、通していない', { x: X, y: 5.7, w: W, h: 0.6, size: 13 });
  }

  // 2. 止めるもの・通すもの(型: 表)
  {
    const s = L.content('止めるのは、名前を直に書いて呼ぶ grep コマンド', {
      lead: 'シェルのコマンドは、対象を見ずに名前で判定する。パイプの grep も止まる',
      notes: '何を止めて、何を通すかです。Bash と PowerShell では、grep、egrep、fgrep、zgrep、rg、findstr、Select-String を、名前を直に書いて呼ぶコマンドを止めます。シェルのコマンドは、対象を読み取らず、名前だけで判定します。そのため、git log の結果を grep に渡すパイプも止まります。入れる前に知っておきたい変化です。Grep ツールは、対象で分けます。jsonl のファイルと、.claude のフォルダは、リポジトリの中でも止めます。リポジトリの外も止めます。リポジトリの中は通します。リポジトリの中を語で探す手は、Grep ツールに残ります。',
      refs: { art: '「grep をフックで止める」の表' },
    });
    L.table(s, [
      ['呼ばれたツール', '対象', '動き'],
      ['Bash、PowerShell', 'grep、egrep、fgrep、zgrep、rg、findstr、Select-String を、名前を直に書いて呼ぶコマンド', '止める'],
      ['Grep ツール', 'jsonl のファイルと、.claude のフォルダ(リポジトリの中でも)', '止める'],
      ['Grep ツール', 'リポジトリの外', '止める'],
      ['Grep ツール', 'リポジトリの中', '通す'],
    ], { x: X, y: 2.05, w: W, colW: [2.8, 7.5, 1.8], fontSize: 14, rowH: 0.6 });
    L.note(s, 'warn', 'git log | grep のようなパイプも止まる。リポジトリの中を語で探す手は、Grep ツールに残る', { x: X, y: 5.35, w: W, h: 0.8, size: 14, label: '入れると変わること' });
  }

  // 3. 止めない形(型: 一覧)
  {
    const s = L.content('フックには、止めない形がある', {
      lead: '会話記録への grep を減らす仕組みで、すべてを防ぐものではない',
      notes: 'フックの限界です。スクリプトは、引用符の中を見ません。コミットメッセージに grep という語があるだけで止めないためです。そのかわり、引用符やヒアドキュメントの中に書いた grep コマンドは、止まりません。パスを付けて呼んだ grep コマンドも、止まりません。PowerShell の Select-String の別名である sls も、名前の一覧に無いので、止まりません。grep の仲間ではない別の道具で、同じ読み方をされた場合も、止まりません。別の担当が、スクリプトに 32 通りの呼び出しを渡して確かめた結果です。フックは、会話記録への grep を減らす仕組みで、すべてを防ぐものではありません。だから、ルールにも、代わりの手順と理由を書きます。',
      refs: { art: '「grep をフックで止める」の表の後の段落' },
    });
    L.box(s, 'シェルで\n呼ばれるコマンド', { x: X, y: 3.0, w: 2.4, h: 1.2, kind: 'outline', fontSize: 15 });
    L.arrow(s, X + 2.5, 3.6, 0.6, 'r', L.HEX.muted);
    L.box(s, 'フック\n名前で判定する', { x: X + 3.2, y: 3.0, w: 2.6, h: 1.2, kind: 'machine', fontSize: 15 });
    L.arrow(s, X + 5.9, 2.55, 0.6, 'r', L.HEX.muted);
    L.arrow(s, X + 5.9, 4.3, 0.6, 'r', L.HEX.muted);
    L.box(s, '止まる\n名前を直に書いた grep コマンド', { x: X + 6.6, y: 2.05, w: 5.5, h: 0.95, kind: 'machine', fontSize: 15 });
    L.box(s, '通る\n引用符やヒアドキュメントの中の grep コマンド\nパスを付けて呼んだ grep コマンド\nPowerShell の別名の sls\n別の道具での、同じ読み方', { x: X + 6.6, y: 3.3, w: 5.5, h: 1.9, kind: 'soft', fontSize: 14 });
    L.note(s, 'key', '引用符の中を見ないのは、コミットメッセージに grep という語があるだけで止めないため', { x: X, y: 5.5, w: W, h: 0.75, size: 14 });
  }
};
