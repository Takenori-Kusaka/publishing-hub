// Part 5 出荷のたびに出る 1 枚(詳しい説明。要旨の 6 枚目を引き受ける)。
// 1 つの記入例を全枚で使う。数字は架空。元は附属書 H H.1 の例(50 件 = 人が確かめた 20 件 + AI のレビューで取り込んだ 30 件、抜き取り 5 件)。
// 聞き手: 品質保証部(.claude/skills/persona-qa-manager)。事実ごとの出どころは reviews/verify_m04.md。
export default (L) => {
  const { K, SH } = L;
  const X = 0.6, W = 12.1;
  const EX = '架空の例: 8 名の開発で、変更 50 件を出荷する';
  const line = (s, x, y, w, color = K.line, width = 0.75) => s.addShape(SH.LINE, { x, y, w, h: 0, line: { color, width } });
  const cap = (s, t, o) => L.T(s, t, Object.assign({ h: 0.32, fontSize: 12, bold: true, color: K.muted, margin: 0, valign: 'middle' }, o));

  L.section('Part 5 出荷のたびに出る 1 枚');

  // 1. 扉
  L.divider('PART 5', '出荷のたびに出る 1 枚', '確かめた範囲と、確かめていない範囲を、件数で受け取る', [
    '何が届いて、どこを見ればよいのか',
    'まずいときに、差し戻せるのか',
    '品質保証部は、何に署名するのか',
    '顧客には、何と伝えればよいのか',
  ], 'ここからは、出荷のたびに品質保証部へ届く 1 枚の話です。標準では、保証の開示と呼びます。1 つの記入例を使って、上から順に読んでいきます。例は、8 名の開発チームが変更 50 件を出荷する場面です。数字はすべて架空で、実際の案件の記録ではありません。答える問いは 4 つです。何が届いて、どこを見ればよいのか。まずいときに差し戻せるのか。品質保証部は何に署名するのか。顧客には何と伝えればよいのか。');

  // 2. 記入例の全体(型: 部分と全体。1 枚の紙の見本。結果の行を主役にする)
  {
    const s = L.content('届くのは、この 1 枚。確かめた範囲が、件数で載る', {
      lead: '架空の例: 変更 50 件の出荷。AI のレビューで取り込む範囲を書いた場合',
      tag: '記入例',
      notes: '届く 1 枚の記入例です。数字は架空で、AI のレビューで取り込む範囲を、チームが先に書いた場合です。書かない場合は、2 枚後でお見せします。上の 7 行が、標準が決めた 7 項目です。いちばん下が、組織として品質を保証すると言える変更の件数です。6 つの条件に照らして数えたもので、出荷してよいかの判定ではありません。出荷判定は、この紙を受け取った後に、品質保証部が行います。この 1 枚は、誰かが新しく書く報告書ではありません。承認や検査など、仕事の途中で残した記録から、値を写し、件数を数えて作ります。新しい判断や、AI の要約と評価は書きません。誰がどう写すかは、各社が決めます。2 行目のほか 1 件は、安全の検証の記録です。安全に関わるソフトウェアではないので、対象外にしています。標準が決めているのは項目と目的で、体裁ではありません。見た目は説明用です。',
      refs: { std: '第 4 章 G-7「保証の開示」「保証の主張の成立判定」', annex: '附属書 H H.1・H.6' },
    });
    s.addShape(SH.RECTANGLE, { x: X, y: 1.95, w: W, h: 4.5, fill: { color: K.card }, line: { color: K.line, width: 0.75 } });
    const rows = [
      ['体制と独立性', '別の人が確かめた変更 25 件、確かめていない変更 25 件'],
      ['外した項目と、その理由', '設計審査会は必要なときだけ開く(3〜9 名の体制のため)ほか 1 件'],
      ['リスク区分ごとの件数', '戻すのに相手の同意が要る 2 件、人手で戻せる 18 件、自動で戻せる 30 件'],
      ['機械検査の結果', '実施した検査は通過。部品の脆弱性の検査は未実施'],
      ['残存リスク・不具合・例外', '消化していないテスト 2 件、既知の不具合 3 件、例外 0 件'],
      ['検出能力を確かめた結果', '見逃しが無いか。人の確認は確かめた。AI のレビューは未測定(2 回の出荷)'],
      ['生成の条件と、体制の変化', 'AI への指示ファイルの版 3 つ。確認者が 1 名交代'],
    ];
    rows.forEach(([k, v], i) => {
      const y = 2.02 + i * 0.47;
      if (i) line(s, X + 0.25, y, W - 0.5, K.line, 0.5);
      L.T(s, String(i + 1), { x: X + 0.25, y, w: 0.4, h: 0.47, fontSize: 14, bold: true, color: K.machine, margin: 0, valign: 'middle' });
      L.T(s, k, { x: X + 0.7, y, w: 3.2, h: 0.47, fontSize: 14, bold: true, margin: 0, valign: 'middle' });
      L.T(s, v, { x: 4.2, y, w: 8.3, h: 0.47, fontSize: 14, margin: 0, valign: 'middle' });
    });
    line(s, X + 0.25, 5.42, W - 0.5, K.machine, 1.75);
    L.T(s, '「保証する」と\n言える範囲', { x: X + 0.25, y: 5.5, w: 3.2, h: 0.85, fontSize: 16, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    L.T(s, '25 件。残りの 25 件は対象外', { x: 4.2, y: 5.46, w: 8.3, h: 0.55, fontSize: 24, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    L.T(s, '6 つの条件に照らして数えた件数。出荷判定は、この紙を受け取った後に行う', { x: 4.2, y: 6.0, w: 8.3, h: 0.36, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
  }

  // 3. 判定の結果(型: 部分と全体。1 升 = 1 件)
  {
    const s = L.content('「保証する」と言えるのは、別の人が確かめた変更だけ', {
      lead: `${EX}。1 マスが変更 1 件`,
      tag: '「保証する」と言える範囲',
      notes: 'いちばん下の件数の中身です。1 マスが変更 1 件です。塗ったマスは、作成を指示した人とは別の人が確かめた変更です。人が読んだ 20 件と、AI のレビューで取り込んだ後に別の人が抜き取って確かめた 5 件、合わせて 25 件です。白いマスは、AI のレビューで取り込み、抜き取らなかった 25 件です。5 件が良ければ、残りも妥当だろうと推定はしますが、確かめた件数には数えません。AI のレビューも、人の確認には数えません。だから、この 25 件は保証するとは言えません。出荷はできますが、品質保証の対象外として出荷したと記録し、顧客へ伝えます。対象外として出荷することは、会社の方針で決めた権限者が受け入れます。全件を人が読む形を選べば、この理由の対象外は無くなります。ほかの条件は、この例ではそろっているものとしています。判定は記録だけから決まり、誰が出しても同じ件数になります。',
      refs: { std: '第 4 章 G-7「保証の主張の成立判定」', annex: '附属書 H H.1「保証の主張の成立条件」(50 件の例)' },
    });
    const U = 0.44, G = 0.1;
    const grid = (x, y, n, cols, fill) => {
      for (let i = 0; i < n; i++) {
        const on = fill(i);
        s.addShape(SH.RECTANGLE, { x: x + (i % cols) * (U + G), y: y + Math.floor(i / cols) * (U + G), w: U, h: U, fill: { color: on ? K.human : K.paper }, line: { color: on ? K.human : K.faint, width: 1 } });
      }
    };
    cap(s, '人が読んだ 20 件', { x: X, y: 2.0, w: 2.8 });
    grid(X, 2.4, 20, 5, () => true);
    cap(s, 'AI のレビューで取り込んだ 30 件', { x: 3.9, y: 2.0, w: 5 });
    grid(3.9, 2.4, 5, 1, () => true);
    grid(4.6, 2.4, 25, 5, () => false);
    cap(s, '抜き取り 5', { x: 3.6, y: 5.12, w: 1.05, color: K.humanText, fontSize: 12, align: 'center' });
    cap(s, '抜き取らなかった 25', { x: 4.6, y: 5.12, w: 2.7, align: 'center' });
    L.T(s, '25 件', { x: 8.0, y: 2.2, w: 4.7, h: 0.8, fontSize: 40, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    L.T(s, '「品質を保証する」と言える', { x: 8.0, y: 3.0, w: 4.7, h: 0.4, fontSize: 16, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '別の人が確かめた 20 + 5 件', { x: 8.0, y: 3.4, w: 4.7, h: 0.35, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
    L.T(s, '25 件', { x: 8.0, y: 3.95, w: 4.7, h: 0.8, fontSize: 40, bold: true, color: K.muted, margin: 0, valign: 'middle' });
    L.T(s, '品質保証の対象外として出荷する', { x: 8.0, y: 4.75, w: 4.7, h: 0.4, fontSize: 16, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '顧客へ、そう伝える', { x: 8.0, y: 5.15, w: 4.7, h: 0.35, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
    L.note(s, 'key', '確かめた 5 件だけを数え、残り 25 件の合格は示さない。「保証する」と言いたい範囲は、人が全件を読む', { x: X, y: 5.72, w: W, h: 0.68, label: 'ここでの抜き取り' });
  }

  // 4. 試行で勧める形(型: 比較。同じ 1 枚で、値が変わる所だけを並べる)
  {
    const s = L.content('別の人が全件を読む形なら、対象外は 0 件になる', {
      lead: '架空の例: 同じ 50 件。試行では、右の形を勧める(提案)',
      tag: '試行で届く 1 枚',
      notes: '前の 2 枚は、AI のレビューで取り込む範囲を、チームが先に書いた場合でした。書かなければ、標準の既定の形になり、グロース以降の案件では、出荷までに別の人が全件を読みます。届く 1 枚で値が変わる所だけを並べました。別の人が確かめた変更は 50 件になり、確かめていない変更は 0 件です。AI のレビューを確認の手段に数えなければ、その未測定も出ません。対象外は 0 件です。ただし、これは、トップの方針が有効で、人の見逃しの確かめが期限の内にあるなど、ほかの条件もそろったときです。例外承認で、別の人が読む前に出荷した変更があれば、それも対象外です。試行は、こちらの形で始めることを提案します。標準の要求ではありません。読む手間は増えます。AI のレビューで取り込むかは、試行の記録を見てから考えます。',
      refs: { std: '第 4 章 G-6「出荷の前の確認」・G-7「保証の主張の成立判定」、第 8 章', annex: '附属書 H H.1「保証の主張の成立条件」' },
    });
    const C1 = 4.2, C2 = 8.5, CW2 = 4.2;
    s.addShape(SH.RECTANGLE, { x: C2 - 0.15, y: 1.95, w: CW2 + 0.15, h: 3.45, fill: { color: K.card }, line: { color: K.humanMark, width: 1.5 } });
    cap(s, 'AI のレビューで取り込む範囲を書く', { x: C1, y: 2.02, w: 4.1 });
    cap(s, '書かない(既定の形)', { x: C2, y: 2.02, w: CW2, color: K.humanText });
    line(s, X, 2.4, W, K.faint, 1);
    [
      ['別の人が確かめた変更', '25 件', '50 件'],
      ['確かめていない変更', '25 件', '0 件'],
      ['AI のレビューの見逃し', '未測定', '数えないので、出ない'],
    ].forEach(([a, b, c], i) => {
      const y = 2.45 + i * 0.62;
      L.T(s, a, { x: X, y, w: 3.5, h: 0.6, fontSize: 16, margin: 0, valign: 'middle' });
      L.T(s, b, { x: C1, y, w: 4.0, h: 0.6, fontSize: 16, color: K.muted, margin: 0, valign: 'middle' });
      L.T(s, c, { x: C2, y, w: CW2, h: 0.6, fontSize: 16, bold: true, margin: 0, valign: 'middle' });
      line(s, X, y + 0.61, W);
    });
    L.T(s, '品質保証の対象外', { x: X, y: 4.4, w: 3.5, h: 0.9, fontSize: 18, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '25 件', { x: C1, y: 4.4, w: 4.0, h: 0.9, fontSize: 30, bold: true, color: K.muted, margin: 0, valign: 'middle' });
    L.T(s, '0 件', { x: C2, y: 4.4, w: CW2, h: 0.9, fontSize: 36, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    L.note(s, 'warn', 'トップの方針が有効で、人の見逃しの確かめも期限の内にあるなど、ほかの条件もそろったとき', { x: X, y: 5.65, w: W, h: 0.72, label: '0 件になるのは' });
  }

  // 5. 項目1(型: 重なり。3 つの条件がそろうと 1 件。下に、外れる例)
  {
    const s = L.content('確かめた 1 件と数えるのは、3 つそろった確認だけ', {
      lead: '承認のボタンが押された数ではない',
      tag: '1 体制と独立性',
      notes: '項目 1 の、別の人が確かめた件数の数え方です。承認のボタンが押された数ではありません。3 つそろったものだけを数えます。1 つ目は、人の名簿に載っている人であること。2 つ目は、その変更の作成を指示した人ではないこと。3 つ目は、変更がどう動くかを自分の言葉で書いていることです。下は、数えない例です。AI や自動化のアカウントの承認、本人の承認、問題なしの一言だけの承認は、数えません。確かめた人がどれだけ深く読んだかは、この数だけでは分かりません。それは項目 6 の、見逃しの確かめで見ます。確かめていない変更は、件数に入るだけでは済みません。AI のレビューで取り込んだ記録や、例外の承認などが無ければ、差し戻しになります。数え方の決まりは、ほかにもあります。',
      refs: { std: '第 4 章 G-6、G-7 基準 5', annex: '附属書 H H.6「独立した人の確認の数え方」、H.3 観点 6' },
    });
    const CX = [0.6, 4.0, 7.4], CW = 2.9;
    [
      ['名簿に載っている人', ['AI や自動化のアカウント', '名簿に無い人']],
      ['作成を指示していない人', ['作成を指示した本人', '2 人で指示し、互いに承認']],
      ['自分の言葉で\n動きを書いた', ['「問題なし」の一言だけ', 'ほかの人と同じ文']],
    ].forEach(([t, ng], i) => {
      L.box(s, t, { x: CX[i], y: 2.15, w: CW, h: 0.95, kind: 'humanSoft', fontSize: 16 });
      if (i) L.T(s, '+', { x: CX[i] - 0.5, y: 2.15, w: 0.5, h: 0.95, fontSize: 24, bold: true, color: K.muted, align: 'center', valign: 'middle', margin: 0 });
      ng.forEach((n, r) => L.T(s, n, { x: CX[i], y: 4.15 + r * 0.55, w: CW, h: 0.5, fontSize: 14, color: K.ink, margin: 0, valign: 'middle' }));
    });
    L.arrow(s, 10.4, 2.62, 0.5, 'r', L.HEX.muted);
    L.T(s, '1 件', { x: 11.0, y: 2.15, w: 1.7, h: 0.95, fontSize: 36, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    cap(s, '数えない承認', { x: X, y: 3.65, w: 4 });
    line(s, X, 4.02, 9.7, K.faint, 1);
    L.T(s, '0 件', { x: 11.0, y: 4.2, w: 1.7, h: 0.95, fontSize: 36, bold: true, color: K.muted, margin: 0, valign: 'middle' });
    L.note(s, 'key', '数えられる確認が 1 つも無い変更は、「確かめていない変更」の件数に入る', { x: X, y: 5.65, w: W, h: 0.68, label: '数えられなかった変更は' });
  }

  // 6. 項目3(型: 比較。戻しにくさごとの棒。塗り = 別の人が確かめた)
  {
    const s = L.content('戻しにくい変更を、人が読んだかが分かる', {
      lead: `${EX}`,
      tag: '3 リスク区分ごとの件数',
      notes: '項目 3 は、変更を戻しにくさで 3 つに分けた件数です。いちばん戻しにくいのは、戻すのに相手の同意が要る変更です。認証や個人データ、事業の継続に影響する変更も、ここに入ります。標準では R1 と呼びます。次が、人手をかければ自社の判断で戻せる変更、R2。最後が、戻す手段が自動化されている変更などで、R3 です。この例では、R1 の 2 件と R2 の 18 件は、別の人が全部確かめています。R3 の 30 件は AI のレビューで取り込み、5 件を抜き取っています。AI のレビューで取り込む範囲は、チームが先に書いて決めます。R1 は、何を書いてもその範囲に入りません。区分を誰が決めたかも出ます。作成を指示した本人の記載だけで決まっている場合は、そう表示します。この例の割り方は架空で、標準が勧める割合ではありません。',
      refs: { std: '第 4 章 G-7「保証の開示」項目 3、第 3 章 3.8.1、第 8 章「人が必ず決める範囲」、G-7 基準 5、第 7 章 7.3' },
    });
    const BX = 5.0, UNIT = 0.19, BH = 0.72;
    cap(s, '塗り = 別の人が確かめた変更', { x: BX, y: 2.0, w: 5, color: K.humanText });
    [
      ['相手の同意が要る(R1)', '認証・個人データ・事業継続に関わる変更も', 2, 2],
      ['人手で戻せる(R2)', '自社の判断だけで戻せる', 18, 18],
      ['自動で戻せる(R3)', '戻す手段が自動化されている', 30, 5],
    ].forEach(([t, d, n, read], i) => {
      const y = 2.5 + i * 1.05;
      L.T(s, t, { x: X, y, w: 4.2, h: 0.42, fontSize: 18, bold: true, margin: 0, valign: 'middle' });
      L.T(s, d, { x: X, y: y + 0.42, w: 4.2, h: 0.32, fontSize: 12, color: K.muted, margin: 0, valign: 'middle' });
      s.addShape(SH.RECTANGLE, { x: BX, y, w: n * UNIT, h: BH, fill: { color: K.paper }, line: { color: K.faint, width: 1 } });
      s.addShape(SH.RECTANGLE, { x: BX, y, w: read * UNIT, h: BH, fill: { color: K.human }, line: { color: K.human, width: 1 } });
      L.T(s, `${n} 件のうち ${read} 件`, { x: BX + n * UNIT + 0.15, y, w: i ? 2.0 : 4, h: BH, fontSize: i ? 16 : 24, bold: true, color: i < 2 ? K.humanText : K.ink, margin: 0, valign: 'middle' });
    });
    L.note(s, 'key', 'R1 は、AI のレビューでは取り込めない。別の人の確認が無ければ、例外承認の記録が要る', { x: X, y: 5.72, w: W, h: 0.68, label: 'いちばん戻しにくい変更は' });
  }

  // 7. 項目4(型: 値を引く。検査の一覧。未実施の行を主役にする)
  {
    const s = L.content('「通った」と「検査していない」は、別の値で載る', {
      lead: '架空の例。未実施が続いた長さも、一緒に見える',
      tag: '4 機械検査の結果',
      notes: '項目 4 は、機械の検査の結果です。大事なのは、検査していないものが、通ったように見えないことです。検査が 0 件の指摘で終わったのか、そもそも動かしていないのかを、別の値で出します。この例では、部品の脆弱性の検査を、会社の設定で動かしていません。その理由と、3 回の出荷で続いていることが並びます。会社が設定で選べる一部の検査だけの話で、テストが失敗した変更や、秘密の情報が混ざった変更は、取り込めません。未実施が長いことだけでは、既定では差し戻せません。止めたい会社は、試行の前に、受け入れない条件に書いておきます。書いていなくても、異議として決裁の記録に残せます。ただし、見せれば気づくという前提に、実測はありません。',
      refs: { std: '第 4 章 G-7「保証の開示」項目 4、G-5、第 6 章 テンプレ 11', rec: '暫定 EV-0292(根拠の水準 E0)' },
    });
    const rows = [['テスト', '通過', ''], ['静的解析(コードの機械的な点検)', '通過', ''], ['秘密の情報の混入', '通過', ''], ['部品の脆弱性', '未実施', '理由: 道具を選んでいる途中\n3 回の出荷で続いている']];
    rows.forEach(([a, b, c], i) => {
      const hot = i === 3, y = hot ? 4.0 : 2.1 + i * 0.6, h = hot ? 1.2 : 0.6;
      if (hot) s.addShape(SH.RECTANGLE, { x: X, y, w: W, h, fill: { color: K.card }, line: { color: K.warn, width: 1.5 } });
      else line(s, X, y + h, W);
      L.T(s, a, { x: X + 0.25, y, w: 4.6, h, fontSize: hot ? 20 : 15, bold: hot, color: hot ? K.ink : K.muted, margin: 0, valign: 'middle' });
      L.T(s, b, { x: 5.2, y, w: 2.2, h, fontSize: hot ? 28 : 15, bold: true, color: hot ? K.warnText : K.muted, margin: 0, valign: 'middle' });
      if (c) L.T(s, c, { x: 7.7, y, w: 4.8, h, fontSize: 16, margin: 0, valign: 'middle' });
    });
    L.note(s, 'human', '会社の「受け入れない条件」に先に書いておけば、当たる出荷を差し戻せる。書いていなければ、異議を残す', { x: X, y: 5.5, w: W, h: 0.72, label: '未実施のまま出したくないなら' });
  }

  // 8. 項目6(型: 時間の線。2 本の帯。塗り = 確かめた)
  {
    const s = L.content('見逃しを確かめていなければ、「未測定」と載る', {
      lead: '架空の例。確認が働いていたかを、会社が選んだ方法で調べた結果',
      tag: '6 検出能力を確かめた結果',
      notes: '項目 6 は、確認が本当に働いているかを調べた結果です。承認の件数や差し戻しの率を見ても、見逃しは分かりません。そこで、見逃しが起きていないかを、会社が選んだ方法で確かめます。この例では、人の確認は、前々回の出荷の前に 1 度確かめました。その後に確認者が 1 名交代し、確かめた 3 名のうち 2 名が今も担当しています。この会社は、1 名の交代では結果を無効にしないと決めています。全員が離れていれば、未測定に戻ります。AI のレビューは前回から使い始め、まだ確かめていないので、未測定が 2 回続いています。未測定は、それだけでは差し戻せません。会社が、受け入れない条件に未測定を書いている場合は別です。確かめる方法と頻度は標準が決めていないので、どう確かめたかも並べ、結果の強さは読む人が判断します。結果を個人の評価には使いません。',
      refs: { std: '第 5 章 5.6.2「見逃しの確かめ」、第 4 章 G-7 項目 6・成立条件 5', rec: '暫定 EV-0450(根拠の水準 E0)' },
    });
    const PX = [4.2, 6.2, 8.2, 10.2];
    ['3 回前', '前々回', '前回', '今回'].forEach((t, k) => cap(s, t, { x: PX[k] - 0.8, y: 2.0, w: 1.6, align: 'center', color: k === 3 ? K.ink : K.muted }));
    const dot = (x, y, fill, color, r = 0.17) => s.addShape(SH.OVAL, { x: x - r, y: y - r, w: 2 * r, h: 2 * r, fill: { color: fill }, line: { color, width: 2 } });
    // 人の確認: 確かめた回は 1 つの点、その結果が使える間は帯
    const Y1 = 2.8, Y2 = 4.2;
    L.T(s, '人の確認', { x: X, y: Y1 - 0.35, w: 2.9, h: 0.7, fontSize: 16, bold: true, color: K.muted, margin: 0, valign: 'middle' });
    s.addShape(SH.RECTANGLE, { x: PX[1], y: Y1 - 0.17, w: PX[3] - PX[1] + 0.4, h: 0.34, fill: { color: K.machineSoft }, line: { color: K.machineSoft, width: 0 } });
    L.T(s, 'この結果を使える間', { x: PX[1] + 0.5, y: Y1 - 0.17, w: 3.6, h: 0.34, fontSize: 12, color: K.machine, margin: 0, align: 'center', valign: 'middle' });
    dot(PX[1], Y1, K.machine, K.machine);
    cap(s, '確かめた', { x: PX[1] - 0.8, y: Y1 + 0.2, w: 1.6, align: 'center', color: K.machine });
    L.T(s, '3 名中 2 名が\n今も担当', { x: 10.85, y: Y1 - 0.35, w: 1.85, h: 0.7, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
    // AI のレビュー: 主役
    s.addShape(SH.RECTANGLE, { x: X, y: Y2 - 0.6, w: W, h: 1.3, fill: { color: K.card }, line: { color: K.warn, width: 1.5 } });
    L.T(s, 'AI のレビュー', { x: X + 0.25, y: Y2 - 0.4, w: 2.9, h: 0.8, fontSize: 20, bold: true, margin: 0, valign: 'middle' });
    s.addShape(SH.LINE, { x: PX[2] + 0.2, y: Y2, w: 1.6, h: 0, line: { color: K.warn, width: 1.5, dashType: 'dash' } });
    [PX[2], PX[3]].forEach((x) => dot(x, Y2, K.paper, K.warn, 0.2));
    cap(s, '使い始めた', { x: PX[2] - 0.9, y: Y2 + 0.28, w: 1.8, align: 'center', bold: false });
    L.T(s, '未測定', { x: 10.75, y: Y2 - 0.42, w: 1.85, h: 0.5, fontSize: 24, bold: true, color: K.warnText, margin: 0, valign: 'middle' });
    L.T(s, '2 回の出荷', { x: 10.75, y: Y2 + 0.08, w: 1.85, h: 0.35, fontSize: 13, color: K.warnText, margin: 0, valign: 'middle' });
    L.note(s, 'warn', '会社が決めた期間を超えて続くと、「保証する」と言えなくなる', { x: X, y: 5.5, w: W, h: 0.72, label: '未測定が続くと' });
  }

  // 9. 前回の値(型: 比較。2 時点を結ぶ線)
  {
    const s = L.content('前回の値が並ぶので、悪くなったかが読める', {
      lead: '架空の例: 変更の件数も、確かめていない件数も増えた',
      tag: '1・3・6 前回の出荷との比べ',
      notes: '1 枚だけでは、悪くなっているのか、ずっと同じなのかが分かりません。そこで、項目 1 と 3 と 6 には、前回の出荷の値が並びます。この例では、変更の件数が 40 件から 50 件に増え、確かめていない変更も 18 件から 25 件に増えました。並ぶのは値だけです。良い悪いの評価は付きません。読み取るのは出荷判定者です。割合で見ると 45% から 50% ですが、標準が比べるのは件数です。確かめていない変更が前回より増えたときは、出荷判定者は、異議があるかないかと、そう考えた理由を、決裁の記録に書きます。増えた原因を説明するのは開発の側で、出荷判定者が書くのは、受け取ってどう考えたかです。最初の出荷では、比べる値が無いので、判定していないと表示します。',
      refs: { std: '第 4 章 G-7「保証の開示」、G-8「出荷判定者の異議」', annex: '附属書 H H.6「値の推移と、値の出所を併記する」' },
    });
    const x0 = 2.2, x1 = 6.4, base = 5.75, u = 0.06;
    const yv = (v) => base - v * u;
    cap(s, '前回の出荷', { x: x0 - 1, y: 2.0, w: 2, align: 'center' });
    cap(s, '今回の出荷', { x: x1 - 1, y: 2.0, w: 2, align: 'center' });
    [x0, x1].forEach((x) => s.addShape(SH.LINE, { x, y: 2.35, w: 0, h: base - 2.35, line: { color: K.line, width: 1 } }));
    [[40, 50, K.muted, '変更の件数'], [18, 25, K.machine, '確かめていない変更']].forEach(([a, b, c, name]) => {
      s.addShape(SH.LINE, { x: x0, y: yv(b), w: x1 - x0, h: yv(a) - yv(b), flipV: true, line: { color: c, width: 2.5 } });
      [[x0, a], [x1, b]].forEach(([x, v]) => s.addShape(SH.OVAL, { x: x - 0.09, y: yv(v) - 0.09, w: 0.18, h: 0.18, fill: { color: c }, line: { color: c, width: 0 } }));
      L.T(s, String(a), { x: x0 - 1.1, y: yv(a) - 0.3, w: 0.85, h: 0.6, fontSize: 24, bold: true, color: c, margin: 0, align: 'right', valign: 'middle' });
      L.T(s, String(b), { x: x1 + 0.25, y: yv(b) - 0.3, w: 0.8, h: 0.6, fontSize: 24, bold: true, color: c, margin: 0, valign: 'middle' });
      L.T(s, name, { x: x1 + 1.0, y: yv(b) - 0.3, w: 2.2, h: 0.6, fontSize: 14, bold: true, color: c, margin: 0, valign: 'middle' });
    });
    L.T(s, '並ぶのは値だけ', { x: 9.8, y: 2.5, w: 2.9, h: 0.4, fontSize: 18, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '良い・悪いの評価は付かない。読むのは出荷判定者', { x: 9.8, y: 2.95, w: 2.9, h: 0.8, fontSize: 14, margin: 0 });
    L.T(s, '増えたら、素通りできない', { x: 9.8, y: 4.05, w: 2.9, h: 0.4, fontSize: 18, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    L.T(s, '「異議なし」と書くときも、そう考えた理由を残す', { x: 9.8, y: 4.5, w: 2.9, h: 0.8, fontSize: 14, margin: 0 });
  }

  // 10. 項目5(型: 流れ。3 つの一覧 → 受け入れる人 → 2 つの結果)
  {
    const s = L.content('残るリスクは、受け入れる人の前に並ぶ', {
      lead: '架空の例。品質保証部は、リスクを受け入れる役を負わない',
      tag: '5 残存リスク・不具合・例外',
      notes: '項目 5 は、出荷しても残るリスクです。消化していないテスト、既知の不具合、まだ片付いていない例外承認が並びます。消化していないテストには、理由と、代わりに何をしたかと、それでも残るリスクが書いてあります。書くのは、消化できない状態を生じさせた側で、出荷判定者ではありません。受け入れるかどうかを決めるのは、事業決裁者です。受け入れるなら、決裁の記録に記名します。受け入れられないなら、どの事実が受け入れられないかを書いて差し戻します。品質保証部は、一覧が揃っていることを確かめますが、残るリスクを受け入れる役は負いません。会社の方針で決めた段階を超えるリスクは、事業決裁者だけでは受け入れられず、上の権限者が決めます。法令や契約を満たさないことは、誰も受け入れられません。AI が止まったときの備えなども載り、方針で決めた権限者が期限をつけて受け入れます。区切りの棚卸しで、承知の上で出荷すると決めた理解の空白も、ここに残るリスクとして載ります。前の区切りより前から持ち越している件数も載りますが、件数で良し悪しは決めません。',
      refs: { std: '第 4 章 G-7「未消化が残る場合に書くもの」、G-8「受容の基準との照合と上申」、第 3 章 3.4.3' },
    });
    [['2 件', '消化していないテスト'], ['3 件', '既知の不具合'], ['0 件', '片付いていない例外承認']].forEach(([n, t], i) => {
      const y = 2.15 + i * 1.0;
      s.addShape(SH.RECTANGLE, { x: X, y, w: 4.2, h: 0.85, fill: { color: K.card }, line: { color: K.card, width: 0 } });
      L.T(s, n, { x: X + 0.2, y, w: 1.1, h: 0.85, fontSize: 24, bold: true, color: K.machine, margin: 0, valign: 'middle' });
      L.T(s, t, { x: X + 1.35, y, w: 2.75, h: 0.85, fontSize: 16, margin: 0, valign: 'middle' });
    });
    L.arrow(s, 4.95, 3.57, 0.75, 'r', L.HEX.muted);
    L.box(s, '事業決裁者', { x: 5.85, y: 3.0, w: 2.6, h: 1.15, kind: 'human', fontSize: 20 });
    L.arrow(s, 8.6, 3.3, 0.75, 'r', L.HEX.muted);
    L.arrow(s, 8.6, 3.85, 0.75, 'r', L.HEX.muted);
    L.T(s, '受け入れて、記名する', { x: 9.5, y: 2.55, w: 3.2, h: 0.95, fontSize: 18, bold: true, margin: 0, valign: 'bottom' });
    L.T(s, '差し戻し、理由を書く', { x: 9.5, y: 3.65, w: 3.2, h: 0.95, fontSize: 18, bold: true, margin: 0, valign: 'top' });
    L.T(s, '区切りの棚卸しで、承知の上で出荷すると決めた理解の空白(台帳で未返却の行)も、ここに並ぶ', { x: X, y: 5.8, w: W, h: 0.34, fontSize: 14, bold: true, color: K.ink, margin: 0, valign: 'middle' });
    L.T(s, 'テストを消化していない理由・代わりにしたこと・残るリスクは、その状態を生じさせた側が書く', { x: X, y: 6.14, w: W, h: 0.32, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
    L.T(s, '法令や契約を満たさないことは、誰も受け入れられない', { x: X, y: 5.3, w: W, h: 0.5, fontSize: 18, bold: true, margin: 0, valign: 'middle' });
  }

  // 11. 項目7(型: 時間の帯。問題のあった版の範囲を縦に抜く)
  {
    const s = L.content('問題が出たとき、調べる範囲を絞れる', {
      lead: '架空の例: 指示ファイルの 2 つ目の版に、誤りが見つかった',
      tag: '7 生成の条件と、体制の変化',
      notes: '項目 7 は、変更を作ったときの条件です。AI は、指示ファイルに書かれた決まりを読んで作ります。どの変更が、どの版の指示ファイルで作られたかが残っています。後で 2 つ目の版に誤りが見つかったら、その版で作った 14 件を引き出して調べます。50 件全部を調べ直さなくて済みます。使った AI のモデルは、変更ごとではなく、いつからいつまで何を使うと決めていたかの履歴から引きます。期間中に体制が変わったこと、AI が使えなかった期間とその間の扱いも、この項目に載ります。この記録は、同じ物をもう一度作るためのものではありません。同じ指示を与えても、AI は同じ物を作りません。作った物が正しいことの証拠にもなりません。あくまで、影響の範囲を絞る手がかりです。',
      refs: { std: '第 5 章 5.8.2「記録の要求事項」、第 4 章 G-7 項目 7' },
    });
    const TX = 3.6, TW = 9.1, per = TW / 50;
    const segs = [[16, '1 つ目の版', '16 件'], [14, '2 つ目の版', '14 件'], [20, '3 つ目の版', '20 件']];
    let acc = 0;
    segs.forEach(([n, t, c], i) => {
      const x = TX + acc * per, w = n * per, hot = i === 1;
      if (hot) s.addShape(SH.RECTANGLE, { x, y: 2.05, w, h: 2.95, fill: { color: K.card }, line: { color: K.warn, width: 1.5, dashType: 'dash' } });
      s.addShape(SH.RECTANGLE, { x: x + 0.04, y: 2.25, w: w - 0.08, h: 0.8, fill: { color: hot ? K.machine : K.paper }, line: { color: hot ? K.machine : K.faint, width: 1 } });
      L.T(s, `${t}\n${c}`, { x: x + 0.04, y: 2.25, w: w - 0.08, h: 0.8, fontSize: 14, bold: true, color: hot ? K.paper : K.muted, margin: 0, align: 'center', valign: 'middle' });
      acc += n;
    });
    L.T(s, 'AI が読む\n指示ファイル', { x: X, y: 2.25, w: 2.9, h: 0.8, fontSize: 16, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '使うと決めた AI', { x: X, y: 3.25, w: 2.9, h: 0.55, fontSize: 16, bold: true, margin: 0, valign: 'middle' });
    s.addShape(SH.RECTANGLE, { x: TX + 0.04, y: 3.25, w: TW - 0.08, h: 0.55, fill: { type: 'none' }, line: { color: K.faint, width: 1 } });
    L.T(s, '期間中、同じモデル', { x: 9.2, y: 3.25, w: 3.3, h: 0.55, fontSize: 14, color: K.muted, margin: 0, align: 'center', valign: 'middle' });
    L.T(s, '体制の変化', { x: X, y: 4.05, w: 2.9, h: 0.55, fontSize: 16, bold: true, margin: 0, valign: 'middle' });
    s.addShape(SH.LINE, { x: TX, y: 4.33, w: TW, h: 0, line: { color: K.faint, width: 1 } });
    s.addShape(SH.OVAL, { x: 10.3, y: 4.22, w: 0.22, h: 0.22, fill: { color: K.human }, line: { color: K.human, width: 0 } });
    L.T(s, '確認者が交代', { x: 9.4, y: 4.45, w: 2.0, h: 0.35, fontSize: 13, bold: true, color: K.humanText, margin: 0, align: 'center', valign: 'middle' });
    L.T(s, '調べるのは、50 件ではなく 14 件', { x: X, y: 5.2, w: W, h: 0.6, fontSize: 24, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    L.T(s, '変更ごとに版が残るので、引き出せる。ただし、作った物が正しいことの証拠ではない', { x: X, y: 5.85, w: W, h: 0.4, fontSize: 14, color: K.muted, margin: 0, valign: 'middle' });
  }

  // 12. 差し戻し(型: 比較。2 列。左を主役に)
  {
    const s = L.content('差し戻すのは、欠けているとき。多いときではない', {
      lead: '数の多さで落とすと、形だけ整えた記入が増えるため',
      tag: '差し戻し',
      notes: '出荷判定者が差し戻せるのは、どんなときかです。左が、差し戻すものです。項目が空欄のとき、または標準が作成を求める記録が無くて埋められないとき。別の人の確認も、それに代わる記録も無い変更があるとき。会社が、こうなら受け入れないと先に決めた条件に当たるとき。そして、テストの消化、未解決の不具合、企画で決めた安定性の値など、出荷基準を満たさないときです。区切りに当たる出荷で、理解の空白の棚卸しの記録や、挙げた行ごとの見立てと判断が無いときも、ここに入ります。区切りでない出荷でも、すでに挙げた行に見立てと判断があるかを見ます。右は、差し戻さないものです。AI のレビューで取り込み、その記録が残っている変更の件数が多いこと、見逃しの確かめが未測定のこと、会社の設定で検査を動かしていないことです。数の多さで落とすと、形だけ整えた記入が増えるからです。ただし、受け入れない条件に未測定などを書いておけば、当たる出荷は差し戻せます。条件は会社に 1 つの方針に書き、トップが定めます。品質保証部は案を作れます。',
      refs: { std: '第 4 章 G-7 の基準・「記載の欠落」の表、第 3 章 3.4.3 要求事項 10、第 6 章 テンプレ 11' },
    });
    const LXX = X, RXX = 7.3;
    L.T(s, '差し戻す', { x: LXX, y: 2.0, w: 5.9, h: 0.55, fontSize: 24, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    L.T(s, '差し戻さない', { x: RXX, y: 2.0, w: 5.4, h: 0.55, fontSize: 24, bold: true, color: K.muted, margin: 0, valign: 'middle' });
    line(s, LXX, 2.62, 6.1, K.humanMark, 2);
    line(s, RXX, 2.62, 5.4, K.faint, 2);
    ['空欄か、要る記録が無くて埋められない項目', '人の確認も、取り込みや例外の記録も無い変更', '会社の「受け入れない条件」に当たる事実', '出荷基準を満たさないもの', '棚卸しの記録や、挙げた行の見立て・判断が無い'].forEach((t, i) =>
      L.T(s, t, { x: LXX, y: 2.72 + i * 0.5, w: 6.1, h: 0.55, fontSize: 17, bold: true, margin: 0, valign: 'middle' }));
    ['AI のレビューで取り込み、人が見ていない件数', '見逃しを確かめていない「未測定」', '会社の設定で動かしていない検査'].forEach((t, i) =>
      L.T(s, t, { x: RXX, y: 2.72 + i * 0.5, w: 5.4, h: 0.55, fontSize: 15, color: K.muted, margin: 0, valign: 'middle' }));
    s.addShape(SH.RECTANGLE, { x: X, y: 5.3, w: W, h: 1.05, fill: { color: K.card }, line: { color: K.card, width: 0 } });
    s.addShape(SH.RECTANGLE, { x: X, y: 5.3, w: 0.06, h: 1.05, fill: { color: K.humanMark }, line: { color: K.humanMark, width: 0 } });
    L.T(s, '右のものも止めたいなら、先に「受け入れない条件」へ書く', { x: X + 0.26, y: 5.36, w: W - 0.4, h: 0.5, fontSize: 20, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '例: 「AI のレビューの見逃しを確かめていない」。品質保証部が案を作り、トップが定める', { x: X + 0.26, y: 5.86, w: W - 0.4, h: 0.4, fontSize: 14, margin: 0, valign: 'middle' });
  }

  // 13. 異議(型: 流れ。上に 3 段、下に理由を書く 4 つの場合)
  {
    const s = L.content('差し戻せない数字には、異議を残せる', {
      lead: '異議は出荷を止めないが、有無を書かなければ決裁へ進めない',
      tag: '異議',
      notes: '差し戻せない数字に納得できないとき、出荷判定者には異議を残す道があります。決裁の記録に、異議の有無を必ず書きます。異議が無いときも、異議なしと書きます。空欄のままでは、事業決裁者は受け入れを記名できません。事業決裁者が異議を退けて受け入れたときは、その事実と理由が、会社の方針で決めた上の権限者へ必ず届きます。異議は、出荷を止める権限ではありません。下の 4 つのどれかに当たるときは、異議なしと書く場合でも、理由を書きます。理由が無ければ空欄と同じ扱いで、受け入れを記名できません。この例では 2 つ当たります。見逃しの確かめが前回に続いて未測定で、確かめていない変更が 18 件から 25 件に増えたからです。品質や安全の異常に気づいたときは、これとは別に、誰でも停止を申し立てられます。',
      refs: { std: '第 4 章 G-8「出荷判定者の異議」「受容の基準との照合と上申」、第 7 章 7.11', rec: '暫定 EV-0063(根拠の水準 E0)' },
    });
    L.box(s, '異議の有無を書く', { x: X, y: 2.35, w: 3.5, h: 0.9, kind: 'human', fontSize: 18 });
    L.arrow(s, 4.2, 2.8, 0.55, 'r', L.HEX.muted);
    L.box(s, '読んで、決める', { x: 4.85, y: 2.35, w: 3.5, h: 0.9, kind: 'humanSoft', fontSize: 18 });
    L.arrow(s, 8.45, 2.8, 0.55, 'r', L.HEX.muted);
    L.box(s, '退けた事実が届く', { x: 9.1, y: 2.35, w: 3.6, h: 0.9, kind: 'outline', fontSize: 18 });
    [['出荷判定者', X], ['事業決裁者', 4.85], ['会社の方針で決めた上申先', 9.1]].forEach(([t, x]) => cap(s, t, { x, y: 1.98, w: 3.4 }));
    cap(s, '「異議なし」でも理由を書く、4 つの場合', { x: X, y: 3.75, w: 7 });
    line(s, X, 4.12, W, K.faint, 1);
    [
      ['戻しにくい変更(R1)に、別の人の確認が無い', false],
      ['見逃しの確かめが、前回に続いて「未測定」', true],
      ['確かめていない変更などが、前回より増えた', true],
      ['抜き取りを、作成を指示した本人がしている', false],
    ].forEach(([t, hit], i) => {
      const y = 4.2 + i * 0.5;
      L.T(s, t, { x: X, y, w: 7.4, h: 0.48, fontSize: 16, bold: hit, color: hit ? K.ink : K.muted, margin: 0, valign: 'middle' });
      if (hit) L.T(s, '架空の例では当たる', { x: 8.3, y, w: 4.4, h: 0.48, fontSize: 14, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    });
  }

  // 14. 顧客へ(型: 読ませる説明。文の見本を大きく)
  {
    const s = L.content('顧客へは、決まった文と件数で伝える', {
      lead: '言い換えない。件数だけを入れる',
      tag: '顧客への伝え方',
      notes: '顧客へ渡すときの書き方です。この例では、2 つの文をどちらもそのまま書きます。言い換えず、件数だけを入れます。言い回しで弱めないためです。全件が対象外のときは、別に決まった文があります。外へ渡すときは、見逃しの確かめの率は出さず、確かめた事実、時期、推移の向きで示します。未測定は、外へも未測定と、続いた長さを伝えます。人の氏名は、席の名前と件数にします。人が書いた理由の文と、一部の件数の内訳も出さず、種類や件数で示します。項目と件数そのものは減らしません。注意が 1 つあります。ここでの品質保証は、無償で直すといった契約上の保証の話ではありません。取り違えられると困るので、文面は先に法務部門が確かめます。どの機能の話か、不具合が出たらどうするかも聞かれます。標準に答えは無いので、試行の前に開発と法務と用意します。',
      refs: { annex: '附属書 H H.6「定型の文」「組織の外へ渡すとき」、H.8「対外的に使う表現」、H.9 問 16' },
    });
    s.addShape(SH.RECTANGLE, { x: X, y: 1.95, w: W, h: 1.75, fill: { color: K.card }, line: { color: K.line, width: 0.75 } });
    L.T(s, '本リリースの変更 50 件のうち 25 件は、品質保証の対象外として出荷しました。', { x: X + 0.3, y: 2.05, w: W - 0.6, h: 0.6, fontSize: 20, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    L.T(s, '本リリースの変更 50 件のうち 25 件は、作成を指示した者から独立した人による確認を経ていません。', { x: X + 0.3, y: 2.68, w: W - 0.6, h: 0.6, fontSize: 16, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    cap(s, '架空の件数を入れた例', { x: 10.2, y: 3.34, w: 2.3, align: 'right', bold: false });
    cap(s, '社内の 1 枚から、変えて渡すもの(項目と件数は、減らさない)', { x: X, y: 3.85, w: 6 });
    line(s, X, 4.2, W, K.faint, 1);
    [['見逃しの確かめ', '率の値は出さない', '確かめた事実と時期、推移の向き。未測定は、そう書く'], ['人を指す所', '氏名は出さない', '席の名前と件数'], ['理由の文、一部の内訳', '中身は出さない', '種類と日付、件数']].forEach(([a, b, c], k) => {
      const y = 4.25 + k * 0.44;
      L.T(s, a, { x: X, y, w: 2.5, h: 0.42, fontSize: 15, bold: true, margin: 0, valign: 'middle' });
      L.T(s, b, { x: 3.2, y, w: 2.7, h: 0.42, fontSize: 15, color: K.muted, margin: 0, valign: 'middle' });
      L.arrow(s, 6.0, y + 0.21, 0.5, 'r', L.HEX.muted);
      L.T(s, c, { x: 6.75, y, w: 5.95, h: 0.42, fontSize: 15, bold: true, margin: 0, valign: 'middle' });
    });
    L.note(s, 'warn', '契約で何を担保するかは、契約で別に定める。顧客へ出す文面は、先に法務部門が確かめる', { x: X, y: 5.6, w: W, h: 0.72, label: 'ここでの「品質保証」は、契約上の保証とは別' });
  }

  // 15. 限界(型: 対応。言えないこと → 何で確かめるか)
  {
    const s = L.content('この 1 枚だけでは分からないことが、3 つある', {
      lead: '分からないことは、分からないと言う',
      tag: '限界',
      notes: 'この 1 枚の限界です。1 つ目。不具合がもう無いとは言えません。この 1 枚が示すのは、何を確かめ、何を確かめていないかです。標準も、欠陥が無いことは主張していません。だから、開示したことは、出荷してよい理由にもなりません。2 つ目。名簿に載っている人が実在するか、名簿とアカウントの対応が正しいかは、機械では確かめていません。内部監査で確かめます。3 つ目。7 項目で足りるのか、多すぎるのかは、まだ検証していません。そこで試行では、品質保証部が実際に見た項目、見なかった項目、足してほしかった項目を記録します。試行が終わったときに、その記録で見直せます。ここは、品質保証部の皆さんの意見が、いちばん効く所です。',
      refs: { std: '第 4 章 G-7「保証の開示」、第 1 章 1.9', annex: '附属書 H H.3 観点 6・H.6、附属書 D 6 節', rec: '暫定 EV-0045(根拠の水準 E0)' },
    });
    cap(s, '分からないこと', { x: X, y: 2.0, w: 5 });
    cap(s, 'どうするか', { x: 7.0, y: 2.0, w: 5 });
    line(s, X, 2.38, W, K.machine, 1.75);
    [
      ['不具合が、もう無いか', '約束しない。標準も、欠陥が無いことは主張しない'],
      ['名簿の人は、正しいか', '内部監査で、名簿と実在の人を照らす'],
      ['7 項目で足りるか', '試行で、見た項目と、足りない項目を記録する'],
    ].forEach(([a, b], i) => {
      const y = 2.5 + i * 1.1;
      L.T(s, a, { x: X, y, w: 5.4, h: 0.95, fontSize: 20, bold: true, margin: 0, valign: 'middle' });
      L.arrow(s, 6.1, y + 0.48, 0.6, 'r', L.HEX.muted);
      L.T(s, b, { x: 7.0, y, w: 5.7, h: 0.95, fontSize: 16, margin: 0, valign: 'middle' });
      line(s, X, y + 1.02, W);
    });
  }

  // 16. まとめ(型: 順序。4 つの手順)
  {
    const s = L.content('品質保証部が、出荷のたびにすることは 4 つ', {
      lead: '署名が示すのは、基準を満たし、記録がそろっていること。正しさの承認ではない',
      tag: 'まとめ',
      notes: 'まとめです。品質保証部が出荷のたびにすることは 4 つです。1 つ目は、7 項目と、保証すると言える範囲の件数に、欠けが無いかを確かめること。2 つ目は、会社の受け入れない条件と、テストの消化や未解決の不具合などの出荷基準に照らすこと。区切りに当たる出荷では、理解の空白の棚卸しの記録も、ここで確かめます。どちらも、だめなら差し戻します。3 つ目が、出荷判定の署名です。示すのは、出荷基準を満たしていることと、記録と開示がそろっていることです。作った物が正しいことの承認でも、残るリスクを受け入れたことでもありません。4 つ目は、決裁の記録に異議の有無を書くこと。決まった 4 つの場合は、理由も書きます。しないことも決まっています。この段階で、テストやレビューをやり直しません。突き合わせで疑いが出たときだけ、対象を絞って確かめます。残るリスクも受け入れません。出荷とは別に、戻すのに相手の同意が要る変更を実施してよいかを、今のリリース会議で決める役もあります。',
      refs: { std: '第 4 章 G-7「出荷判定者の署名の意味」、G-8', annex: '附属書 H H.5・H.12「品質保証部門が行うこと」' },
    });
    [
      ['1', '欠けが無いか確かめる', '7 項目と、保証と言える件数', '欠けていれば、差し戻す'],
      ['2', '条件と基準に照らす', '受け入れない条件、出荷基準。\n区切りの出荷では棚卸しの記録', '合わなければ、差し戻す'],
      ['3', '出荷判定に署名する', '基準の充足と、記録の完備', '正しさの承認ではない'],
      ['4', '異議の有無を書く', '決裁の記録へ', '4 つの場合は、理由も書く'],
    ].forEach(([n, t, d, r], i) => {
      const w = 2.8, x = X + i * 3.1, hot = i === 2;
      if (hot) s.addShape(SH.RECTANGLE, { x: x - 0.12, y: 2.0, w: w + 0.24, h: 2.95, fill: { color: K.card }, line: { color: K.humanMark, width: 1.5 } });
      L.T(s, n, { x, y: 2.1, w, h: 0.85, fontSize: 44, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
      line(s, x, 3.02, w, K.humanMark, 2);
      L.T(s, t, { x, y: 3.12, w, h: 0.55, fontSize: 18, bold: true, margin: 0, valign: 'middle' });
      L.T(s, d, { x, y: 3.7, w, h: 0.5, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
      L.T(s, r, { x, y: 4.25, w, h: 0.5, fontSize: 15, bold: true, margin: 0, valign: 'middle' });
    });
    L.note(s, 'key', 'テストやレビューのやり直し。残るリスクの受け入れ', { x: X, y: 5.4, w: 5.95, h: 0.82, label: 'しないこと', size: 14 });
    L.note(s, 'human', '実施してよいかを、今のリリース会議で決める。署名とは別', { x: 6.75, y: 5.4, w: 5.95, h: 0.82, label: '出荷とは別に: 相手の同意が要る変更(R1)', size: 14 });
  }
};
