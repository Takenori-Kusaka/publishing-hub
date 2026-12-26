// Part 2(止める)。フックの入れ方と確かめ方、止めるもの・通すもの、止めない形。
// 読み手: persona-multi-agent-operator。元の文書は記事の「grep をフックで止める」。
export default (L) => {
  const { x: X, w: W } = L.LAYOUT;

  L.section(`Part ${L.no()} 止める`);

  // 1. 置いて登録する(型: 手順とコード)
  {
    const s = L.content('フックは、スクリプトを置き、設定に登録する', {
      lead: '.claude/settings.json に、PreToolUse のフックとして書く',
      notes: 'フックの入れ方の前半です。1 つ目に、スクリプト block_grep.py を、リポジトリの scripts/hooks/ に置きます。スクリプトは、置き場所の 2 つ上のフォルダをリポジトリとみなします。2 つ目に、リポジトリの .claude/settings.json に、下の設定を足します。フックは、Claude Code がツールを呼ぶ前にスクリプトを走らせる仕組みです。対象のツールは、Bash、PowerShell、Grep です。リポジトリと書いた所は、自分のリポジトリの場所に置き換えます。',
      refs: { art: '「grep をフックで止める」の手順 1〜2' },
    });
    L.flow(s, [
      { t: '1 置く', d: 'block_grep.py(記事が案内するフォルダにある)\nを、リポジトリの scripts/hooks/ に置く' },
      { t: '2 登録する', d: 'リポジトリの .claude/settings.json に、\n下の設定を足す' },
    ], { x: X, y: 2.05, w: W, h: 1.25, tSize: 17, dSize: 13 });
    L.code(s, '{\n  "hooks": {\n    "PreToolUse": [\n      {\n        "matcher": "Bash|PowerShell|Grep",\n        "hooks": [{ "type": "command", "command": "python -X utf8 <リポジトリ>/scripts/hooks/block_grep.py" }]\n      }\n    ]\n  }\n}', { x: X, y: 3.55, w: W, h: 2.6, fontSize: 13 });
  }

  // 2. 確かめて書き換える(型: 手順とコード)
  {
    const s = L.content('スクリプトが止めることを確かめ、返す文を書き換える', {
      lead: '止まれば、代わりのコマンドの文が出て、終了コードが 2 になる',
      notes: 'フックの入れ方の後半です。3 つ目に、スクリプトに grep コマンドを呼ぶ入力を渡して、確かめます。止まれば、代わりのコマンドを並べた文が出て、終了コードが 2 になります。この文はエージェントにも見えるので、エージェントは次の手を選べます。4 つ目に、その文を、自分のリポジトリのコマンドと理由に書き換えます。スクリプトの中の HINT という変数です。筆者が確かめたのは、スクリプトに、Claude Code が渡すのと同じ形の入力を渡した範囲です。Claude Code のセッションの中で止まる所は、通していません。',
      refs: { art: '「grep をフックで止める」の手順 3〜4、冒頭の 2 つ目の段落' },
    });
    L.flow(s, [
      { t: '3 確かめる', d: 'スクリプトに、grep コマンドを呼ぶ\n入力を渡す' },
      { t: '4 書き換える', d: '返す文(スクリプトの変数 HINT)を、\n自分のコマンドと理由に替える' },
    ], { x: X, y: 2.05, w: W, h: 1.25, tSize: 17, dSize: 13 });
    L.code(s, '# Git Bash で\necho \'{"tool_name":"Bash","tool_input":{"command":"grep -r foo ."}}\' | python -X utf8 scripts/hooks/block_grep.py; echo "終了コード: $?"\n\nシェルの grep 系と、会話記録・リポジトリ外への Grep は止めています(以下略)\n終了コード: 2', { x: X, y: 3.55, w: W, h: 1.6, fontSize: 11 });
    L.note(s, 'warn', 'スクリプトに、Claude Code が渡すのと同じ形の入力を渡して確かめた。\nClaude Code のセッションの中で止まる所は、通していない', { x: X, y: 5.3, w: W, h: 0.95, size: 14, label: '確かめた範囲' });
  }

  // 3. 止めるもの・通すもの(型: 表)
  {
    const s = L.content('シェルで止めるのは、名前を直に書く grep コマンド', {
      lead: 'シェルのコマンドは、対象を見ずに名前で判定する。パイプの grep も止まる',
      notes: '何を止めて、何を通すかです。Bash と PowerShell では、grep、egrep、fgrep、zgrep、rg、findstr、Select-String を、名前を直に書いて呼ぶコマンドを止めます。シェルのコマンドは、対象を読み取らず、名前だけで判定します。そのため、git log の結果を grep に渡すパイプも止まります。入れる前に知っておきたい変化です。Grep ツールは、対象で分けます。jsonl のファイルと、.claude のフォルダは、リポジトリの中でも止めます。リポジトリの外も止めます。リポジトリの中は通します。リポジトリの中を語で探す手は、Grep ツールに残ります。',
      refs: { art: '「grep をフックで止める」の表、スクリプト block_grep.py' },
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

  // 4. 止めない形(型: 分岐の図)
  {
    const s = L.content('フックには、止めない形がある', {
      lead: '引用符の中、パスを付けた呼び出し、別名、別の道具は通る',
      notes: 'フックの限界です。スクリプトは、引用符の中を見ません。コミットメッセージに grep という語があるだけで止めないためです。そのかわり、引用符やヒアドキュメントの中に書いた grep コマンドは、止まりません。パスを付けて呼んだ grep コマンドも、止まりません。PowerShell の Select-String の別名である sls も、名前の一覧に無いので、止まりません。awk や sed のような別の道具で、同じ読み方をされた場合も、止まりません。フックは止めるだけなので、代わりの手順と理由は、ルールに書きます。',
      refs: { art: '「grep をフックで止める」の表の後の段落、手順を通した記録' },
    });
    L.box(s, 'シェルで\n呼ばれるコマンド', { x: X, y: 3.0, w: 2.4, h: 1.2, kind: 'outline', fontSize: 15 });
    L.arrow(s, X + 2.5, 3.6, 0.6, 'r', L.HEX.muted);
    L.box(s, 'フック\n名前で判定する', { x: X + 3.2, y: 3.0, w: 2.6, h: 1.2, kind: 'machine', fontSize: 15 });
    L.arrow(s, X + 5.9, 2.55, 0.6, 'r', L.HEX.muted);
    L.arrow(s, X + 5.9, 4.3, 0.6, 'r', L.HEX.muted);
    L.box(s, '止まる\n名前を直に書いた grep コマンド', { x: X + 6.6, y: 2.05, w: 5.5, h: 0.95, kind: 'machine', fontSize: 15 });
    L.box(s, '通る\n引用符やヒアドキュメントの中の grep コマンド\nパスを付けて呼んだ grep コマンド\nPowerShell の別名の sls\n別の道具(awk、sed など)での、同じ読み方', { x: X + 6.6, y: 3.3, w: 5.5, h: 1.9, kind: 'soft', fontSize: 14 });
    L.note(s, 'key', '引用符の中を見ないのは、コミットメッセージに grep という語があるだけで止めないため', { x: X, y: 5.5, w: W, h: 0.75, size: 14 });
  }
};
