// Part 6(危ない grep を止める)。フックの動き、止めるもの・通すもの。
// 読み手: persona-multi-agent-operator。元の文書は記事の 10 章。
export default (L) => {
  const { K, SH } = L;
  const { x: X, w: W } = L.LAYOUT;

  L.section(`Part ${L.no()} 危ない grep を止める`);

  // 1. フックの動き(型: 分岐の図)
  {
    const s = L.content('危ない grep はフックで止め、代わりのコマンドを返す', {
      lead: 'エージェントは、次の手として、通る検索を選べる',
      notes: '事故を繰り返さないための仕組みです。ルールを書くだけでは、エージェントは同じ手を使うことがあります。そこで、Claude Code の PreToolUse フックを使います。ツールを呼ぶ前に走るスクリプトです。エージェントがツールを呼ぶと、フックがコマンドを見ます。止める対象なら、終了コード 2 で終わり、標準エラーに、代わりに使うコマンドを書きます。この文は Claude に見えるので、Claude は次の手として、qmd か、会話記録の検索を選べます。それ以外は、そのまま通します。引用符の中と、ヒアドキュメントの中は見ません。最初の版は、コミットメッセージのような文章に grep という語があるだけで止めてしまったので、直しました。何を止めて何を通すかは、次の 1 枚にあります。',
      refs: { art: '10.1 節「grep をフックで止める」', ext: 'Claude Code のフックの説明(code.claude.com)' },
    });
    L.box(s, 'エージェントが\nツールを呼ぶ', { x: X, y: 2.8, w: 2.7, h: 1.2, kind: 'outline', fontSize: 16 });
    L.arrow(s, 3.4, 3.4, 0.6, 'r', L.HEX.muted);
    L.box(s, 'フック\nClaude Code の PreToolUse。\nツールを呼ぶ前に走る', { x: 4.1, y: 2.8, w: 3.1, h: 1.2, kind: 'machine', fontSize: 15 });
    s.addShape(SH.LINE, { x: 7.2, y: 3.4, w: 0.4, h: 0, line: { color: K.muted, width: 1.75 } });
    s.addShape(SH.LINE, { x: 7.6, y: 2.65, w: 0, h: 1.75, line: { color: K.muted, width: 1.75 } });
    L.arrow(s, 7.6, 2.65, 0.5, 'r', L.HEX.muted);
    L.arrow(s, 7.6, 4.4, 0.5, 'r', L.HEX.muted);
    L.box(s, '止める対象なら、止める\n代わりのコマンドを返す', { x: 8.2, y: 2.05, w: 4.5, h: 1.2, kind: 'machine', fontSize: 18 });
    L.box(s, 'それ以外は、通す', { x: 8.2, y: 3.9, w: 4.5, h: 1.0, kind: 'soft', fontSize: 16 });
    L.note(s, 'key', '止めるときは終了コード 2 で終わり、標準エラーに代わりのコマンドを書く。この文は、Claude に見える', { x: X, y: 5.3, w: W, h: 0.85, size: 14 });
  }

  // 2. 止めるもの・通すもの(型: 表と注記)
  {
    const s = L.content('止めるのはシェルの grep。リポジトリの中の検索は通す', {
      lead: 'フックが見るのは、コマンドの名前と対象だけ。ルールに理由も書く',
      notes: '何を止めて、何を通すかです。Bash と PowerShell では、grep、egrep、fgrep、zgrep、rg、findstr、Select-String を含むコマンドを止めます。事故を起こしたのは、この経路でした。エージェントの検索のツール、Grep ツールは、対象で分けます。会話記録と、リポジトリの外は止めます。リポジトリの中は通します。つまり、リポジトリの中を語で探す grep は、このツールの経路で残っています。限界もあります。フックが見ているのは、コマンドの名前と対象だけです。ほかの道具で同じ読み方をすれば、止まりません。だから、リポジトリの CLAUDE.md には、代わりの手順と、理由を書きました。理由は、96MB の jsonl に長い一致の指定をかけて、Windows のメモリを使い切った、という事実です。フックは、してはいけないことを止めます。ルールは、代わりに何をするかと、なぜかを伝えます。両方が要ります。',
      refs: { art: '10.1 節のフックの動きの表、10.2 節「ルールには理由を書く」' },
    });
    L.table(s, [
      ['呼ばれたツール', '対象', '動き'],
      ['Bash、PowerShell', 'grep、egrep、fgrep、zgrep、rg、findstr、Select-String を含むコマンド(パイプの先も)', '止める'],
      ['Grep ツール', '会話記録(jsonl、会話記録のフォルダ)', '止める'],
      ['Grep ツール', 'リポジトリの外', '止める'],
      ['Grep ツール', 'リポジトリの中', '通す'],
    ], { x: X, y: 2.05, w: W, colW: [2.8, 7.5, 1.8], fontSize: 14, rowH: 0.58 });
    L.note(s, 'warn', 'ほかの道具で同じ読み方をすれば、止まらない。ルールに、代わりの手順と理由を書いて補う', { x: X, y: 5.25, w: W, h: 0.85, size: 14, label: 'フックの限界' });
  }
};
