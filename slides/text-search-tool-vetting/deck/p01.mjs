// 表紙と Part 1(増える量)。事故の 1 枚、読む量の枠組み、対象ごとの道具。
// 読み手: persona-multi-agent-operator。元の文書は記事の 1 章・2 章。
export default (L) => {
  const { K, SH } = L;
  const { x: X, w: W } = L.LAYOUT;
  const cap = (s, t, o) => L.T(s, t, Object.assign({ h: 0.32, fontSize: 12, bold: true, color: K.muted, margin: 0, valign: 'middle' }, o));

  L.cover({
    title: '検索は grep のままでよいか',
    kicker: 'AI AGENT SEARCH',
    lines: [
      'AI コーディングエージェントを毎日動かしている開発者に向けた資料',
      L.fill('{canon.name}({canon.confirmedAt} 時点の原稿)にもとづく。事実は 2026-12-25 と 2026-12-26 に 1 台の PC で行った作業の記録'),
    ],
  });

  L.section(`Part ${L.no()} 増える量`);

  // 1. 事故(型: 数。96MB → 68GB が主役)
  {
    const s = L.content('grep 1 回で、メモリが 68GB まで膨らんだ', {
      lead: '96MB の会話記録に、長い一致の正規表現を 1 回かけた結果である',
      notes: '最初に、きっかけになった事故です。2026 年 12 月 25 日、Claude Code に、会話記録の中にあるメールを探させました。会話記録は、エージェントとのやり取りをセッションごとに残した jsonl のファイルです。探した先のファイルは 96MB ありました。Claude Code は、grep の -o オプション、つまり一致した部分だけを出力する指定で、目当ての語の後ろを長い範囲で取りにいきました。面のコマンドがその形です。grep.exe のメモリは 68GB まで膨らみ、Windows がメモリ不足で止まりました。なぜここまで膨らんだのかは、切り分けていません。分かっているのは、1 行が大きい jsonl、-o、大きな回数の指定の 3 つが重なっていた、ということだけです。',
      refs: { art: '2 章「何が起きたか」' },
    });
    L.stat(s, { value: '96MB', label: '探した先の会話記録\n(セッションごとの jsonl)', x: X, y: 1.9, w: 3.4, size: 44, vh: 1.3, color: K.muted, lsize: 14 });
    cap(s, 'grep を 1 回', { x: 4.1, y: 2.4, w: 1.7, align: 'center' });
    L.arrow(s, 4.1, 2.8, 1.7, 'r', L.HEX.muted);
    L.stat(s, { value: '68GB', label: 'grep.exe が使ったメモリ。\nWindows がメモリ不足で止まった', x: 6.2, y: 1.9, w: 6.5, size: 66, vh: 1.3, lsize: 14 });
    L.code(s, 'grep -o "探す語[^\\"]\\{0,3000\\}" 会話記録.jsonl', { x: X, y: 4.2, w: W, h: 0.6, fontSize: 15 });
    L.note(s, 'provisional', '膨らんだ仕組みは、切り分けていない。重なっていた条件は 3 つ。\n1 行が大きい jsonl、一致した部分だけを出す -o、大きな回数の指定', { x: X, y: 5.15, w: W, h: 0.95, size: 14 });
  }

  // 2. 枠組み(型: 構造の図。2 つの源 → 掛け算 ｜ 索引)
  {
    const s = L.content('grep で読む量は、対象の量と検索の回数の掛け算', {
      lead: '対象は 2 つの源から増える。索引なら、読み直すのは変わった分だけ',
      notes: 'この資料の枠組みです。エージェントは、1 つの作業の中で何度も検索します。grep は索引を持たないので、検索のたびに対象のファイルを全部読み直します。読む量は、対象の量と検索の回数の掛け算です。その対象が、2 つの源から増えていきます。1 つは、リポジトリの中のドキュメントです。設計メモ、議事録、調査ノートが日々増えます。もう 1 つは会話記録で、セッションのたびに積み上がります。筆者の環境では、索引に入れたドキュメントが 262 文書、会話記録が約 200MB、最大のファイルが 96MB でした。解決の向きは 1 つです。索引を作り、変わった分だけを読み直し、検索は索引を引くだけにします。最初の事故は、読む量が増えていたところに、正規表現の書き方の悪さが重なったものです。',
      refs: { art: '1 章「grep で読む量は、2 つの源から増える」' },
    });
    cap(s, '増える源', { x: X, y: 1.98, w: 3.6 });
    L.box(s, 'リポジトリのドキュメント\n設計メモ、議事録、調査ノート', { x: X, y: 2.4, w: 3.7, h: 1.15, kind: 'outline', fontSize: 14 });
    L.box(s, '会話記録\nセッションのたびに積み上がる', { x: X, y: 3.85, w: 3.7, h: 1.15, kind: 'outline', fontSize: 14 });
    L.arrow(s, 4.4, 3.7, 0.55, 'r', L.HEX.muted);
    cap(s, 'grep が読む量', { x: 5.1, y: 1.98, w: 3.2, align: 'center' });
    L.T(s, '対象の量\n×\n検索の回数', { x: 5.1, y: 2.4, w: 3.2, h: 2.6, fontSize: 28, bold: true, color: K.ink, align: 'center', valign: 'middle', margin: 0 });
    s.addShape(SH.LINE, { x: 8.7, y: 2.05, w: 0, h: 2.95, line: { color: K.line, width: 1 } });
    cap(s, '索引なら', { x: 9.1, y: 1.98, w: 3.6 });
    L.box(s, '読み直すのは\n変わった分だけ', { x: 9.1, y: 2.4, w: 3.6, h: 1.15, kind: 'machine', fontSize: 20 });
    L.box(s, '検索は、索引を引くだけ', { x: 9.1, y: 3.85, w: 3.6, h: 1.15, kind: 'machineSoft', fontSize: 16 });
    L.T(s, '筆者の環境(2026-12-25 時点): 索引に入れたドキュメントは 262 文書。\n会話記録は約 200MB で、最大のファイルは 96MB', { x: X, y: 5.4, w: W, h: 0.8, fontSize: 14, color: K.muted, margin: 0 });
  }

  // 3. 対象ごとの道具(型: 対応。3 つのカード)
  {
    const s = L.content('結論: 語は grep、曖昧な問いは qmd、会話記録は索引', {
      lead: 'grep を捨てない。索引を足して使い分け、危ない grep だけをフックで止める',
      notes: '先に結論です。grep をやめる話ではありません。場面で使い分けます。リポジトリの中を語で探すときは、grep か、qmd のキーワード検索です。qmd は、Markdown などのドキュメントが大量にあるフォルダを、PC の中だけで検索する道具で、ドキュメントが中心のリポジトリに向いています。語で当たらないとき、言い回しが曖昧なときは、qmd のハイブリッド検索を使います。キーワードと意味の両方で探す検索で、約 30 秒かかります。会話記録は、sqlite-utils で作った索引だけで探します。1 行が大きいので、grep は使いません。そのうえで、シェルの grep と、会話記録やリポジトリの外への検索は、フックで止めます。コードの構造は、graphify という別の道具に任せていて、この資料では扱いません。qmd と sqlite-utils は、入れる前に審査しています。次の Part で、その審査の中身を説明します。',
      refs: { art: '12 章「使い分け」、1 章の表' },
    });
    const cw = 3.9, gap = 0.2;
    [
      ['語が分かっている', 'grep', 'か、qmd(ドキュメントの索引の道具)の\nキーワード検索。速く、モデルが要らない'],
      ['言い回しが曖昧', 'qmd', 'のハイブリッド検索(キーワードと意味の\n両方で探す)。約 30 秒かかる'],
      ['会話記録を探す', '索引だけ', 'sqlite-utils で作る。\n1 行が大きいので、grep は使わない'],
    ].forEach(([what, tool, how], i) => {
      const x = X + i * (cw + gap);
      cap(s, what, { x, y: 2.0, w: cw, fontSize: 14, color: K.ink });
      s.addShape(SH.LINE, { x, y: 2.38, w: cw, h: 0, line: { color: K.machine, width: 1.75 } });
      L.T(s, tool, { x, y: 2.5, w: cw, h: 0.8, fontSize: 32, bold: true, color: K.machine, margin: 0, valign: 'middle' });
      L.T(s, how, { x, y: 3.35, w: cw, h: 0.9, fontSize: 15, color: K.ink, margin: 0 });
    });
    L.note(s, 'key', 'シェルの grep と、会話記録やリポジトリの外への検索は、フックで止める。\nリポジトリの中の grep は、エージェントの検索のツールで通す', { x: X, y: 4.9, w: W, h: 0.95, size: 14, label: '危ない grep だけを止める' });
  }
};
