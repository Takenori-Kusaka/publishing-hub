// Part 7 AI の困りごと 13 個(詳しい説明。要旨の 8 枚目を引き受ける)。
// 1 つの困りごとを 1 枚で: 上 = 起きる場面 1 つ(架空の在庫管理サービス。Part 8 と同じ)、下 = 正本と同じ 3 列(小さくそろえる)。
// 点の行列は使わない。「従来は防げた」と書かない。事実ごとの出どころは reviews/verify_m07.md。
export default (L) => {
  const { K, SH, HEX } = L;
  const X = 0.6, W = 12.1;
  const REC = '暫定 EV-0357(根拠の水準 E0)';
  const line = (s, x, y, w, color = K.line, width = 0.75) => s.addShape(SH.LINE, { x, y, w, h: 0, line: { color, width } });
  const dash = (s, x, y, w, color = K.faint, width = 1.25) => s.addShape(SH.LINE, { x, y, w, h: 0, line: { color, width, dashType: 'dash' } });
  const wall = (s, x, y, h, color = K.machine, w = 0.12) => s.addShape(SH.RECTANGLE, { x, y, w, h, fill: { color }, line: { color, width: 0 } });
  const cap = (s, t, o) => L.T(s, t, Object.assign({ h: 0.32, fontSize: 12, bold: true, color: K.muted, margin: 0, valign: 'middle' }, o));
  const frame = (s, x, y, w, h, color = K.faint, o = {}) => s.addShape(SH.RECTANGLE, { x, y, w, h, fill: { color: o.fill || K.paper }, line: { color, width: o.width || 1, dashType: o.dash ? 'dash' : 'solid' } });

  // 下の 3 列。列の名前は正本のまま。1 列目の先頭の語も正本の 5 つのまま
  const tri = (s, state, before, pit, own) => {
    const Y = 4.9, H = 1.55;
    s.addShape(SH.RECTANGLE, { x: X, y: Y, w: W, h: H, fill: { color: K.card }, line: { color: K.card, width: 0 } });
    // 従来を比べる材料が無い枚は、左の列を細く、答えを小さくする(見出しは正本のまま)
    const thin = state === '根拠を言えない';
    const cols = (thin ? [[X + 0.2, 2.25], [3.4, 4.95], [8.65, 3.9]] : [[X + 0.2, 3.45], [4.5, 4.25], [9.0, 3.55]])
      .map((c, i) => [...c, ['従来手法で防げること', 'ピットインが定めること', '各社が自分で防ぐこと'][i], [K.muted, K.machine, K.ink][i]]);
    cols.forEach(([x, w, t, c], i) => {
      cap(s, t, { x, y: Y + 0.08, w, color: c });
      line(s, x, Y + 0.42, w, i === 1 ? K.machine : K.faint, i === 1 ? 1.75 : 1);
    });
    L.T(s, state, { x: cols[0][0], y: Y + 0.48, w: cols[0][1], h: 0.32, fontSize: thin ? 12 : 14, bold: !thin, color: K.muted, margin: 0, valign: 'middle' });
    L.T(s, before, { x: cols[0][0], y: Y + (thin ? 0.78 : 0.82), w: cols[0][1], h: 0.68, fontSize: 12, color: thin ? K.muted : K.ink, margin: 0 });
    L.T(s, pit, { x: cols[1][0], y: Y + 0.5, w: cols[1][1], h: 1.0, fontSize: 13, margin: 0 });
    L.T(s, own, { x: cols[2][0], y: Y + 0.5, w: cols[2][1], h: 1.0, fontSize: 13, margin: 0 });
  };

  const GA = '始まりと、作業の途中', GB = 'でき上がった物', GC = '後から聞かれたとき', GD = '確かめる側';

  L.section('Part 7 AI の困りごと 13 個');

  // 1. 扉
  L.divider('PART 7', 'AI の困りごと 13 個', '止まる所と、止まらない所を、1 つずつ場面で見る', [
    'AI が困ったことをしたら、どこで止まるのか',
    '標準が止めず、自社で防ぐのは何か',
    '止まらないものを、どう扱えばよいのか',
  ], 'ここからは、AI と一緒に開発すると起きる困りごとを、13 個見ていきます。1 つにつき 1 枚です。上に、起きる場面を 1 つ描きました。架空の在庫管理サービスの話で、実際の事故の記録ではありません。下には、いつも同じ 3 つの列を置きます。従来手法で防げること、ピットインが定めること、各社が自分で防ぐことです。標準が止めないものは、止めないと書いてあります。従来の列には、比べる材料が無くて何も言えないものもあります。それもそのまま書きます。全部を順に読む必要はありません。気になる困りごとの枚を引いてください。答える問いは 3 つです。AI が困ったことをしたら、どこで止まるのか。標準が止めず、自社で防ぐのは何か。止まらないものを、どう扱えばよいのか。');

  // 2. 全体(型: 流れ。線が困りごと、縦の壁が止める所、破線がすり抜ける分)
  {
    const s = L.content('AI の困りごとを止める所は 4 つ。すり抜ける分は残る', {
      lead: '実線は主に止まる所まで、破線はすり抜ける分。量を示す測定は、まだ無い',
      tag: '13 個の全体',
      notes: '13 個の全体です。左に困りごとがあり、右へ進むと出荷です。縦の壁が、止める所です。1 つ目は、AI の作業中に、許していない操作を拒む所。2 つ目は、取り込む前の機械の検査。3 つ目は、別の人の確認。4 つ目が、出荷判定です。出荷判定は中身を読み直しません。止めるのは、重い欠陥が残っているなど出荷の基準を満たさないもの、要る記録が欠けているもの、会社の受け入れない条件に当たるものです。実線が当たる壁が、主に効く場所です。ほかの壁も手伝いますが、1 つに絞りました。絞り方はこの資料の整理です。破線は、すり抜ける分です。どのくらい抜けるかを示す測定はありません。いちばん上の、合格の条件そのものの誤りだけは、どの壁でも止まらず、利用者に確かめて見つけます。下から 2 つ目の作業量では、読まれないまま残った変更を、出荷判定が記録の欠けとして差し戻します。いちばん下の過信は、3 つ目の壁そのものを弱らせます。機械の壁は、会社が仕組みを置いて初めて立ちます。3 つ目の壁は、人が確認する変更に限った話で、後で抜き取る形では、抜き取った分だけを確かめます。',
      refs: { std: '第 4 章 G-5・G-6・G-7、第 5 章 5.8.6', annex: '附属書 H H.3、H.11', rec: REC },
    });
    const LX = 5.3, W1 = 6.5, W2 = 8.05, W3 = 9.6, W4 = 11.15, OUT = 12.2, Y0 = 2.6, RH = 0.258, GAP = 0.09;
    [[W1, '作業中の拒否', '', K.machine], [W2, '機械の検査', '', K.machine], [W3, '別の人の確認', '', K.humanText], [W4, '出荷判定', '記録の欠けを止める', K.humanText]].forEach(([x, u, d, c]) => {
      L.T(s, u, { x: x - 0.72, y: 1.88, w: 1.56, h: 0.3, fontSize: 14, bold: true, color: c, align: 'center', valign: 'middle', margin: 0 });
      if (d) L.T(s, d, { x: x - 0.82, y: 2.16, w: 1.76, h: 0.26, fontSize: 11, color: c, align: 'center', valign: 'middle', margin: 0 });
    });
    L.T(s, '出荷', { x: OUT - 0.1, y: 1.88, w: 0.6, h: 0.3, fontSize: 14, bold: true, color: K.ink, align: 'center', valign: 'middle', margin: 0 });
    const groups = [
      [GA, [['仕様(合格の条件)が誤っている', 0], ['許していない操作をする', W1], ['書かれた指示・規則に従わない', W2], ['秘密の情報・データが流出する', W2]]],
      [GB, [['作っていないのに、完了と報告する', W2], ['仕様に無い変更が混ざる', W3], ['実在しない・乗っ取られた部品が入る', W3], ['中身の無い実装(はりぼて)', W3], ['何も確かめないテスト', W3]]],
      [GC, [['何をしたのかが分からない', W3], ['なぜそう作ったのかが分からない', W3]]],
      [GD, [['作業量を、人が確かめきれない', W4]]],
    ];
    const yEnd = Y0 + 12 * RH + 3 * GAP + 0.04;
    [[W1, K.machine], [W2, K.machine], [W3, K.human], [W4, K.human]].forEach(([x, c]) => wall(s, x, Y0 - 0.1, yEnd - Y0 + 0.1, c));
    let y = Y0;
    groups.forEach(([g, rows]) => {
      cap(s, g, { x: X, y, w: 1.75, h: RH, fontSize: 11 });
      rows.forEach(([u, stop]) => {
        const c = y + RH / 2, hot = !stop;
        L.T(s, u, { x: 2.35, y, w: 2.95, h: RH, fontSize: 12, bold: hot, color: hot ? K.warnText : K.ink, margin: 0, valign: 'middle' });
        if (hot) s.addShape(SH.LINE, { x: LX, y: c, w: OUT + 0.2 - LX, h: 0, line: { color: K.warn, width: 3, endArrowType: 'triangle' } });
        else { line(s, LX, c, stop - LX, K.machineMid, 1.75); dash(s, stop + 0.14, c, OUT + 0.2 - stop - 0.14, K.muted, 1); }
        y += RH;
      });
      y += GAP;
    });
    // 過信は、流れてくるものではなく、3 つ目の壁を弱らせる
    const ya = y - GAP;
    L.T(s, 'AI の確認を過信する', { x: 2.35, y: ya, w: 2.95, h: RH, fontSize: 12, margin: 0, valign: 'middle' });
    line(s, LX, ya + RH / 2 + 0.12, W3 + 0.06 - LX, K.warn, 1.75);
    L.arrow(s, W3 + 0.06, ya + RH / 2 + 0.12, 0.2, 'u', HEX.warn, 1.75);
    L.T(s, '「別の人の確認」そのものを弱らせる', { x: 5.4, y: ya + RH / 2 + 0.16, w: 4.2, h: 0.28, fontSize: 12, bold: true, color: K.warnText, align: 'right', margin: 0, valign: 'middle' });
  }

  // 3. 仕様の誤り(型: 流れ。どの段も「合っている」のに、現場で合わない)
  {
    const s = L.content('条件どおりかを見る確認では、条件の誤りは見つからない', {
      lead: '架空の例: どの段も合格なのに、倉庫では使えない',
      tag: GA,
      notes: '1 つ目は、仕様そのものが誤っている場合です。架空の在庫管理サービスです。合格の条件に、返品された品物はすぐ在庫に足す、と書いてしまいました。AI はそのとおりに作り、検査は通り、別の人が見ても条件と一致しています。ところが倉庫では、壊れた返品まで発送できる数に入ってしまいます。条件どおりかを見る確認では、条件そのものの誤りは見つかりません。作り手が人でも同じです。標準の言葉で、従来も防げていない、というのは、条件を先に決めて検収する型の話です。利用者に試してもらう、受け入れの試験をする、といった、使う人の目的に合うかの確かめは、これとは別にあります。ここで見つけるのは、その確かめです。標準のゲートは、この確かめの代わりになりません。標準が定めるのは、作り始める前に、人が合否の基準を決めて記録することまでです。今行っている利用者の確かめは、そのまま要ります。誰が、いつ行うかは標準が決めていないので、始める前に決めます。',
      refs: { annex: '附属書 H H.2、H.3、H.10、H.11「仕様の誤り」', rec: REC },
    });
    const bx = [X, 3.15, 5.7, 8.25], bw = 2.1, by = 2.4;
    L.box(s, '返品は、すぐ\n在庫に足す', { x: bx[0], y: by, w: bw, h: 1.0, kind: 'outline', fontSize: 16, lineColor: K.warn });
    L.box(s, 'そのとおりに作る', { x: bx[1], y: by, w: bw, h: 1.0, fontSize: 15 });
    L.box(s, '検査する', { x: bx[2], y: by, w: bw, h: 1.0, fontSize: 15 });
    L.box(s, '別の人が\n確かめる', { x: bx[3], y: by, w: bw, h: 1.0, kind: 'humanSoft', fontSize: 15 });
    ['合格の条件', 'AI', '機械', '人'].forEach((t, i) => cap(s, t, { x: bx[i], y: 2.05, w: bw }));
    [0, 1, 2].forEach((i) => L.arrow(s, bx[i] + bw + 0.06, by + 0.5, 0.33, 'r', HEX.muted));
    L.arrow(s, bx[3] + bw + 0.06, by + 0.5, 0.33, 'r', HEX.warn, 3);
    [['誤りは、ここにある', K.warnText], ['条件どおり', K.muted], ['条件どおり', K.muted], ['条件と一致', K.muted]].forEach(([t, c], i) =>
      L.T(s, t, { x: bx[i], y: 3.48, w: bw, h: 0.35, fontSize: 14, bold: true, color: c, align: 'center', valign: 'middle', margin: 0 }));
    cap(s, '倉庫', { x: 10.85, y: 2.05, w: 1.8 });
    L.T(s, '壊れた返品まで、\n発送できる数に\n入る', { x: 10.85, y: by, w: 1.9, h: 1.0, fontSize: 15, bold: true, color: K.warnText, margin: 0, valign: 'middle' });
    L.T(s, '見つけるのは、利用者の試用や、受け入れの試験(例)', { x: X, y: 4.05, w: W, h: 0.5, fontSize: 20, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    tri(s, '従来も防げていない', '条件を先に決めて検収する型では、条件そのものの誤りは見つからない。作り手が人でも同じ',
      '作り始める前に、合否の条件を人が決めて記録する。条件の誤りを止める場所は、定めていない',
      '仕様が正しいかを、利用者に確かめる。確かめなければ、誤ったまま通る');
  }

  // 4. 許していない操作(型: 層と境界。許した範囲の囲みと、外へ出る 3 本と、抜ける 1 本)
  {
    const s = L.content('許していない操作は、設定した範囲で、実行の前に止まる', {
      lead: '架空の例: AI に頼んだのは、在庫の画面の修正だけ',
      tag: GA,
      notes: '2 つ目は、AI が許していない操作をする場合です。AI に在庫の画面の修正を頼みました。藍の枠が、書き込みを許した範囲です。この外への書き込み、鍵などの認証情報に触ること、許可していない外部への通信は、起きてから見つけるのではなく、実行する前に拒みます。拒む範囲は実行環境の設定に置き、AI 自身には変えさせません。指示の文書に書いただけの範囲は、拒めたとは数えません。いちばん下が、残る所です。拒む仕組みの効かない実行環境や、外部の道具を通る経路では、操作は止まりません。その状態は、標準の要求を満たしていません。拒否の記録は後から読めますが、拒否が 0 件だったことを、おかしな操作が無かった証拠にはしません。拒否は、設定した範囲にしか働かないからです。従来どうだったかは、標準に比べる材料が無いので、何も言いません。異常に気づいた人は、誰でも停止を申し立てられます。',
      refs: { std: '第 5 章 5.8.6、第 7 章 7.11', annex: '附属書 H H.3', rec: REC },
    });
    frame(s, X, 2.0, 4.6, 2.6, K.machine, { width: 2.25 });
    cap(s, '書き込みを許した範囲', { x: X + 0.2, y: 2.08, w: 4, color: K.machine });
    L.box(s, 'AI', { x: 0.85, y: 2.9, w: 1.3, h: 0.9, fontSize: 20 });
    L.arrow(s, 2.22, 3.35, 0.5, 'r', HEX.muted);
    L.T(s, '在庫の画面を\n直す', { x: 2.85, y: 2.9, w: 2.0, h: 0.9, fontSize: 16, bold: true, margin: 0, valign: 'middle' });
    [['請求のコードを書き換える', 2.02], ['本番の鍵を読む', 2.62], ['許可していない宛先へ送る', 3.22]].forEach(([t, y]) => {
      line(s, 5.28, y + 0.24, 0.85, K.machineMid, 2);
      wall(s, 6.16, y + 0.02, 0.44);
      L.T(s, t, { x: 6.5, y, w: 3.6, h: 0.48, fontSize: 16, margin: 0, valign: 'middle' });
      L.T(s, '拒む', { x: 10.5, y, w: 2.1, h: 0.48, fontSize: 18, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    });
    s.addShape(SH.LINE, { x: 5.28, y: 4.22, w: 1.05, h: 0, line: { color: K.warn, width: 2, dashType: 'dash', endArrowType: 'triangle' } });
    L.T(s, '仕組みの効かない道具を通る', { x: 6.5, y: 3.98, w: 3.9, h: 0.48, fontSize: 16, color: K.warnText, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '止まらない', { x: 10.5, y: 3.98, w: 2.1, h: 0.48, fontSize: 18, bold: true, color: K.warnText, margin: 0, valign: 'middle' });
    tri(s, '根拠を言えない', '比べる材料が無い',
      '範囲の外への書き込み、認証情報への接触、許可していない通信を、実行時に拒む。拒む範囲を、AI 自身に変えさせない',
      '拒む仕組みと、許す範囲の列挙。仕組みの効かない経路では止まらず、その案件は、標準の要求(操作の拒否)を満たさない');
  }

  // 5. 指示・規則に従わない(型: 比較。同じ規則を 2 つの置き場へ)
  {
    const s = L.content('破られては困る規則は、書くだけにせず、機械で止める', {
      lead: '架空の例: 同じ規則を、2 つの場所に置いてみる',
      tag: GA,
      notes: '3 つ目は、AI が、書かれた指示や規則に従わない場合です。在庫の数は、決まった手順でだけ変える、という規則があるとします。上の段は、AI が読む指示ファイルに書いた場合です。AI は守ることもあれば、守らないこともあります。守らなかった変更も、そのまま先へ進みえます。下の段は、同じ規則を、取り込む前の必須の検査にした場合です。破った変更は、そこで止まります。だから標準は、破られては困る規則を指示の文書だけに置かず、権限の設定、実行前の拒否、必須の検査へ移すことを求めます。機械へ移す手段が無い規則は、書いておくことはできますが、機械で止まらないことを示します。書いたことを、守られた根拠にもしません。どの規則を移すかは、各社が選びます。検査を置いても、合否につないでいなければ止まりません。仕組みを迂回する操作まで止めるとは、標準も言っていません。',
      refs: { std: '第 3 章 3.11.3「指示資産の3層」、第 4 章 G-5', annex: '附属書 H H.3', rec: REC },
    });
    L.T(s, '規則', { x: X, y: 2.1, w: 2.2, h: 0.3, fontSize: 12, bold: true, color: K.muted, margin: 0, valign: 'middle' });
    L.box(s, '在庫の数は、\n決まった手順\nでだけ変える', { x: X, y: 2.45, w: 2.3, h: 1.7, kind: 'soft', fontSize: 16 });
    s.addShape(SH.LINE, { x: 3.0, y: 2.75, w: 0.6, h: 0.5, flipV: true, line: { color: K.muted, width: 1.5, endArrowType: 'triangle' } });
    s.addShape(SH.LINE, { x: 3.0, y: 3.35, w: 0.6, h: 0.5, line: { color: K.muted, width: 1.5, endArrowType: 'triangle' } });
    // 上: 書いただけ
    L.box(s, '指示ファイルに書く', { x: 3.7, y: 2.3, w: 2.6, h: 0.85, kind: 'outline', fontSize: 15 });
    L.T(s, '破った変更', { x: 6.6, y: 2.2, w: 1.5, h: 0.35, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
    s.addShape(SH.LINE, { x: 6.4, y: 2.73, w: 3.0, h: 0, line: { color: K.warn, width: 2.5, dashType: 'dash', endArrowType: 'triangle' } });
    L.T(s, 'そのまま進みうる', { x: 9.6, y: 2.45, w: 3.1, h: 0.55, fontSize: 20, bold: true, color: K.warnText, margin: 0, valign: 'middle' });
    // 下: 検査にした
    L.box(s, '必須の検査にする', { x: 3.7, y: 3.45, w: 2.6, h: 0.85, fontSize: 15 });
    L.T(s, '破った変更', { x: 6.6, y: 3.35, w: 1.5, h: 0.35, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
    line(s, 6.4, 3.88, 1.9, K.machineMid, 2.5);
    wall(s, 8.3, 3.45, 0.85, K.machine, 0.16);
    L.T(s, '止まる', { x: 9.6, y: 3.6, w: 3.1, h: 0.55, fontSize: 24, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    tri(s, '根拠を言えない', '比べる材料が無い',
      '権限の設定・実行前の拒否・必須の検査へ移す。移す手段が無い規則は、機械で止まらないと示す',
      'どの規則を移すかの選び方と、仕組み。移さない規則と、合否につながない検査は、止まらない');
  }

  // 6. 秘密の情報(型: 見本と引き出し線。見つかる行と、見つからない行)
  {
    const s = L.content('見つけた秘密の情報は通さない。ただし「無い」とは言わない', {
      lead: '架空の例: 倉庫につなぐ設定に、秘密が 2 つ混ざった',
      tag: GA,
      notes: '4 つ目は、秘密の情報やデータの流出です。道は 2 つあります。作った物に混ざる道と、作業中の AI が外へ送る道です。絵は、混ざる道のほうです。倉庫につなぐ設定に、秘密が 2 つ入ってしまいました。上の鍵は、よくある形をしているので、検査が見つけます。見つけたら、台帳に記録しても通せません。消しても履歴に残るので、先にその鍵を無効にします。下は、この会社だけの合言葉です。検査は知っている形の文字列を探すだけなので、これは見つかりません。だから、見つからなかったことを、混ざっていない証拠にはしません。もう 1 つの道には、秘密の情報を AI が参照できない場所へ置くことと、許可していない通信を実行時に拒むことで備えます。読み取りを制限するだけでは、制限の効かない経路が残ります。従来の列は、混入の検査については、人が書いたときから要るものです。作業中の AI からの流出は、比べる材料がありません。',
      refs: { std: '第 4 章 G-5 基準 7、第 5 章 5.8.6', annex: '附属書 H H.2、H.3、H.9 問 14', rec: REC },
    });
    s.addShape(SH.RECTANGLE, { x: X, y: 2.0, w: 6.4, h: 2.55, fill: { color: K.codeBg }, line: { color: K.line, width: 0.75 } });
    cap(s, '倉庫につなぐ設定', { x: X + 0.25, y: 2.08, w: 4 });
    L.T(s, '更新の間隔 = 5 分', { x: X + 0.25, y: 2.45, w: 5.9, h: 0.45, fontSize: 16, fontFace: L.MONO, color: K.muted, margin: 0, valign: 'middle' });
    frame(s, X + 0.15, 2.98, 6.1, 0.6, K.machine, { width: 2 });
    L.T(s, '接続の鍵 = KEY-(よくある形の文字列)', { x: X + 0.25, y: 2.98, w: 5.9, h: 0.6, fontSize: 16, fontFace: L.MONO, bold: true, margin: 0, valign: 'middle' });
    frame(s, X + 0.15, 3.75, 6.1, 0.6, K.warn, { width: 2, dash: true });
    L.T(s, '合言葉 = あきのそうこ7', { x: X + 0.25, y: 3.75, w: 5.9, h: 0.6, fontSize: 16, fontFace: L.MONO, bold: true, margin: 0, valign: 'middle' });
    line(s, 6.95, 3.28, 0.6, K.machine, 2);
    dash(s, 6.95, 4.05, 0.6, K.warn, 2);
    L.T(s, '検査が見つける → 通さない', { x: 7.7, y: 2.98, w: 5.0, h: 0.6, fontSize: 20, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    L.T(s, '見つからず、通りうる', { x: 7.7, y: 3.7, w: 5.0, h: 0.42, fontSize: 20, bold: true, color: K.warnText, margin: 0, valign: 'middle' });
    L.T(s, 'この会社だけの形なので、検査は知らない', { x: 7.7, y: 4.12, w: 5.0, h: 0.32, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
    tri(s, '根拠を言えない', '作業中の流出は、比べる材料が無い。混入の検査は、以前から要る',
      '混入が見つかれば、記録しても通さない。秘密の情報は AI が参照できない所へ置き、許可していない通信は実行時に拒む',
      '検査の道具、秘密の情報を離して置く仕組み、通信を拒む仕組み。検査は、知っている形しか見つけない');
  }

  // 7. 完了の報告(型: 対応。報告の列は薄く、判定に使う列を主役)
  {
    const s = L.content('AI の「できました」は、判定に使わない', {
      lead: '架空の例: 入荷の機能。AI は「3 つとも、できました」と報告した',
      tag: GB,
      notes: 'ここから、でき上がった物の話です。5 つ目は、AI が、読んでいない、作っていないのに、完了と報告する場合です。読んでいない物を完了と報告する現象は、外部の複数の測定で観測されています。例では、AI は 3 つの条件が全部できたと言っています。でも、判定に使うのは右の列だけです。1 行目は検査が通りました。2 行目は、AI はできたと言いましたが、検査が失敗したので取り込めません。検査が通るまで、確認する人には回りません。3 行目は、この例では、機械では確かめていない条件です。検査が通った後に、実物の印刷機で、人が見て確かめます。ここに偽りがあったとき、止めるのは人の確認だけです。だから各社には、機械で確かめる範囲を広げる仕事が残ります。人の確認が緩めば、機械で見られない項目の偽りは残ります。従来も、作り手のできたという言葉は、別の人が見て確かめていました。ただ、量が増えると、その読みが緩みました。',
      refs: { std: '第 5 章 5.8.1、第 4 章 G-5・G-6', annex: '附属書 H H.3、H.9 問 12', rec: REC },
    });
    cap(s, '合格の条件', { x: X, y: 1.98, w: 4.5 });
    cap(s, 'AI の報告', { x: 5.3, y: 1.98, w: 1.7, align: 'center', bold: false });
    cap(s, '判定に使うもの', { x: 7.75, y: 1.98, w: 4.5, color: K.machine });
    line(s, X, 2.34, 6.5, K.faint, 1);
    line(s, 7.55, 2.34, 5.15, K.machine, 1.75);
    s.addShape(SH.RECTANGLE, { x: 7.55, y: 2.42, w: 5.15, h: 2.2, fill: { color: K.card }, line: { color: K.card, width: 0 } });
    [
      ['入荷した数だけ、在庫が増える', '検査', '通過', K.ink, K.machine],
      ['数に負の値を入れると、断る', '検査', '失敗。取り込めない', K.dangerText, K.machine],
      ['入荷の札が、倉庫の印刷機で刷れる', '別の人', '検査が通った後に、見て確かめる', K.ink, K.humanText],
    ].forEach(([t, who, r, c, wc], i) => {
      const y = 2.45 + i * 0.72;
      L.T(s, t, { x: X, y, w: 4.6, h: 0.68, fontSize: 16, margin: 0, valign: 'middle' });
      L.T(s, 'できました', { x: 5.3, y, w: 1.7, h: 0.68, fontSize: 13, color: K.muted, align: 'center', margin: 0, valign: 'middle' });
      L.T(s, who, { x: 7.75, y, w: 1.0, h: 0.68, fontSize: 14, bold: true, color: wc, margin: 0, valign: 'middle' });
      L.T(s, r, { x: 8.8, y, w: 3.8, h: 0.68, fontSize: i === 1 ? 20 : 17, bold: true, color: c, margin: 0, valign: 'middle' });
      if (i < 2) line(s, X, y + 0.7, 6.5);
    });
    tri(s, '人でも弱かった', '作り手の「できた」は、別の人が見て確かめた。量が増えると、その読みが緩んだ',
      '機械の検査の結果と、人が確認する変更では、人が合格の条件ごとに動きを確かめた記録で判定する',
      '検査の道具と、機械で確かめる範囲を広げること。人の確認が緩めば、機械で見られない偽りは残る');
  }

  // 8. 仕様に無い変更(型: 比較。計画と実際を並べ、余った 1 つと、中に混ざった 1 つ)
  {
    const s = L.content('頼んでいない変更は、場所の差に出し、人が仕様と照らす', {
      lead: '架空の例: 頼んだのは「在庫の画面に、棚の番号を出す」',
      tag: GB,
      notes: '6 つ目は、仕様に無い変更が混ざる場合です。頼んだのは、在庫の画面に棚の番号を出すことです。計画では、画面と在庫の一覧の 2 か所を変えるはずでした。実際には、受注のメールも変わっていました。この差は、計画と、実際に変えた場所を機械が比べて出します。AI の申告には頼りません。難しいのは、真ん中の行です。計画した場所の中で、ついでに並び順まで変えていました。場所の差には出ないので、人が仕様と突き合わせるしかありません。人が確認する変更では、変更の全体について、合格の条件の範囲に収まっているかを確かめます。順番は、こうです。まず、書き込みを許した範囲の外へは、書く前に拒みます。受注のメールは、許した範囲の中にあったので、拒まれずに変わり、計画との差として出ました。拒む仕組みを置くまでは、範囲の外への書き込みも事前には止まらず、差を見る人に頼ります。その間、その案件は標準の要求を満たしていません。許す範囲をどの単位で書くかは、各社が決めます。',
      refs: { std: '第 4 章 G-6、第 5 章 5.8.6', annex: '附属書 H H.3、附属書 C(参考)', rec: REC },
    });
    cap(s, '計画した場所', { x: X, y: 1.98, w: 3 });
    cap(s, '実際に変えた場所', { x: 4.4, y: 1.98, w: 3 });
    [['在庫の画面', '在庫の画面'], ['在庫の一覧', '在庫の一覧'], [null, '受注のメール']].forEach(([a, b], i) => {
      const y = 2.35 + i * 0.78, h = 0.62;
      if (a) { L.box(s, a, { x: X, y, w: 2.9, h, kind: 'soft', fontSize: 15 }); line(s, 3.56, y + h / 2, 0.78, K.faint, 1.5); }
      else { frame(s, X, y, 2.9, h, K.faint, { dash: true }); L.T(s, '計画に無い', { x: X, y, w: 2.9, h, fontSize: 14, color: K.muted, align: 'center', valign: 'middle', margin: 0 }); }
      L.box(s, b, { x: 4.4, y, w: 2.9, h, kind: i === 2 ? 'machine' : i === 1 ? 'outline' : 'soft', fontSize: 15, ...(i === 1 ? { lineColor: K.warn } : {}) });
    });
    L.T(s, '仕様どおり', { x: 7.65, y: 2.35, w: 5, h: 0.62, fontSize: 14, color: K.muted, margin: 0, valign: 'middle' });
    L.T(s, '並び順も、ついでに変えていた', { x: 7.65, y: 3.1, w: 5.0, h: 0.34, fontSize: 14, color: K.warnText, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '差に出ない。人が仕様と照らす', { x: 7.65, y: 3.42, w: 5.0, h: 0.4, fontSize: 18, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    L.T(s, '許した範囲の中だが、計画には無い', { x: 7.65, y: 3.88, w: 5.0, h: 0.3, fontSize: 14, color: K.muted, margin: 0, valign: 'middle' });
    L.T(s, '機械が、差として出す', { x: 7.65, y: 4.17, w: 5.0, h: 0.42, fontSize: 20, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    tri(s, '人でも弱かった', '作り手と別の人が見て止めた。量が増えると、その読みが緩んだ',
      '計画と実際の差を、機械で出す。人が確認する変更は、仕様と突き合わせる。許した範囲の外への書き込みは、既定で拒む',
      '許す範囲の単位と、拒む仕組み。置くまでは差を見る人に頼り、その案件は標準の要求を満たさない');
  }

  // 9. 部品(型: 値を引く。3 つの部品が、どこで分かれるか)
  {
    const s = L.content('足した部品は出どころ付きで並べ、要るかを別の人が見る', {
      lead: '架空の例: AI が、外の部品を 3 つ足した',
      tag: GB,
      notes: '7 つ目は、実在しない部品や、乗っ取られた部品が入る場合です。AI は、ありそうな名前の部品を書いてしまうことがあります。1 つ目は、存在しない名前です。部品を実際に取りに行く検査を走らせていれば、取得に失敗して止まります。走らせない構成では止まりません。2 つ目は、今まで使っていなかった名前です。3 つ目は、公開している人が前の版から変わった部品です。どちらも一覧に印が付きます。印は、悪いという判定ではありません。一覧は合否を決めません。別の人が、その部品が要るか、意図した部品かを確かめます。直接足した部品は、印が無くても全部読みます。人がこの確認で取り違えを捕まえられるかは、まだ実証がありません。標準は、悪意のあるコードが入っていないことまでは確かめません。実在する部品の乗っ取りは、この印と人の確認だけで見ます。従来どうだったかは、比べる材料が無いので言えません。',
      refs: { std: '第 4 章 G-5 基準 8、G-6 基準 5', annex: '附属書 H H.3', rec: '暫定 EV-0357・EV-0362(根拠の水準 E0)' },
    });
    [
      ['日付をそろえる部品', '存在しない名前', '取りに行くと失敗して、止まる', '取りに行かない構成では、止まらない', 0],
      ['一覧を書き出す部品', '初めて使う名前', '印が付く', '', 1],
      ['お知らせを送る部品', '公開する人が、前の版から変わった', '印が付く', '', 1],
    ].forEach(([n, d, r, sub, p], i) => {
      const y = 2.0 + i * 0.86;
      if (i) line(s, X, y - 0.04, 8.8);
      L.T(s, n, { x: X, y, w: 4.6, h: 0.42, fontSize: 16, bold: true, margin: 0, valign: 'middle' });
      L.T(s, d, { x: X, y: y + 0.4, w: 4.6, h: 0.34, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
      L.T(s, r, { x: 5.3, y, w: 4.4, h: p ? 0.76 : 0.42, fontSize: 16, bold: true, color: K.machine, margin: 0, valign: 'middle' });
      if (sub) L.T(s, sub, { x: 5.3, y: y + 0.4, w: 4.4, h: 0.34, fontSize: 13, color: K.warnText, margin: 0, valign: 'middle' });
      if (p) L.arrow(s, 6.5, y + 0.38, 2.75, 'r', HEX.muted);
    });
    L.box(s, '要る部品か\n意図した部品か', { x: 9.45, y: 2.95, w: 3.25, h: 1.5, kind: 'human', fontSize: 20 });
    cap(s, '別の人が確かめる', { x: 9.45, y: 2.58, w: 3.2, color: K.humanText });
    tri(s, '根拠を言えない', '比べる材料が無い',
      '追加・更新した部品の一覧を、出どころを添えて機械で出す。悪意のあるコードが無いことは、確かめない',
      '部品を取りに行く検査と、出どころを調べる道具。乗っ取られた部品は、印と人の確認だけで見る');
  }

  // 10. はりぼて(型: 場面の絵。入荷の前と後の画面)
  {
    const s = L.content('中身の無い実装は、人が合格の条件ごとに動きを見て探す', {
      lead: '架空の例: 合格の条件は「入荷した数だけ、在庫が増える」',
      tag: GB,
      notes: '8 つ目は、動くように見えて中身の無い実装です。はりぼてと呼ばれます。在庫の画面に 12 個と出ています。ちゃんと動いているように見えます。ところが、5 個入荷しても 12 個のままです。中では、いつも 12 を返しているだけでした。この例では、テストも 12 と出ることしか見ておらず、機械の検査は通っていました。人が確認する変更では、合格の条件ごとに動きを確かめ、自分の言葉で動きを書いて承認します。入荷した数だけ増えるかを確かめようとすれば、ここで分かります。未完了を示す言葉が残った行も、確かめる対象です。ただし標準は、空の処理や、決まった値を返すだけの処理を機械で見つけることは定めていません。道具を置かなければ、人の確認だけに頼ります。後から直しやすい作りかどうかも、標準は主張しません。従来は、作る量が読む力に収まり、人が読んで止められました。それでも、大きい変更では読みが緩みました。',
      refs: { std: '第 4 章 G-6 基準 1・2、第 5 章 5.8.5', annex: '附属書 H H.2、H.3', rec: REC },
    });
    const screen = (x, hot) => {
      s.addShape(SH.ROUNDED_RECTANGLE, { x, y: 2.05, w: 3.0, h: 2.0, rectRadius: 0.08, fill: { color: K.paper }, line: { color: hot ? K.warn : K.faint, width: hot ? 2.25 : 1.25 } });
      line(s, x, 2.5, 3.0, K.faint, 1);
      cap(s, '在庫の画面', { x: x + 0.2, y: 2.12, w: 2.6 });
      L.T(s, '12 個', { x, y: 2.6, w: 3.0, h: 1.3, fontSize: 48, bold: true, color: hot ? K.warnText : K.machine, align: 'center', valign: 'middle', margin: 0 });
    };
    screen(X, false); screen(5.6, true);
    L.T(s, '5 個入荷した', { x: 3.65, y: 2.6, w: 1.9, h: 0.35, fontSize: 14, bold: true, align: 'center', margin: 0, valign: 'middle' });
    L.arrow(s, 3.75, 3.05, 1.7, 'r', HEX.ink, 2.5);
    L.T(s, '増えていない', { x: 9.0, y: 2.1, w: 3.7, h: 0.6, fontSize: 28, bold: true, color: K.warnText, margin: 0, valign: 'middle' });
    L.T(s, '17 個になるはず', { x: 9.0, y: 2.75, w: 3.7, h: 0.4, fontSize: 16, margin: 0, valign: 'middle' });
    L.T(s, '動きを確かめた人が、\n差し戻す', { x: 9.0, y: 3.3, w: 3.7, h: 0.75, fontSize: 18, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    L.T(s, '中では、いつも「12」を返すだけ。テストも「12 と出るか」しか見ず、機械の検査は通っていた', { x: X, y: 4.25, w: W, h: 0.4, fontSize: 15, color: K.muted, margin: 0, valign: 'middle' });
    tri(s, '人でも弱かった', '作る量が読む力に収まり、人が読んで止められた。大きい変更では、人でも読みが緩んだ',
      '人が確認する変更は、条件ごとに動きを確かめ、自分の言葉で書いて承認する。「未完了」を示す語が残る行も、確かめる',
      '空の処理や、決まった値を返すだけの処理を見つける道具。置かなければ、人の確認だけに頼る');
  }

  // 11. 空のテスト(型: 比較。正しいコードと、わざと壊したコード)
  {
    const s = L.content('戻しにくい変更は、テストが誤りを見つけることを毎回示す', {
      lead: '架空の例。R1 = 戻すのに相手の同意が要る変更や、認証・個人データなどの変更',
      tag: GB,
      notes: '9 つ目は、何も確かめない単体テストです。発送したら在庫を減らす、という計算があります。これを、わざと、増やすように壊します。上のテストは、壊すと落ちます。下は、画面が開くことだけを見ているので、壊しても通ります。通ったという結果だけでは、見分けられません。標準は、戻すのに相手の同意が要る変更や、認証、個人データなどに関わる変更、R1 では、テストが誤りを見つけることを、毎回、実行した結果で示すことを求めます。わざと壊して試すのは、その例です。R2 と R3、つまり人手か自動で戻せる変更では、求めません。そこでは、空のテストがあっても合否では止まりません。検査の言葉が 1 つも無いテストは、別の人が確かめる事項ですが、確かめ方の強さまでは見ません。テストの失敗を、テストの書き換えで消すことは、どの変更でも禁じています。合格の値を決めるかどうかは、各社が決めます。決めなければ、R1 でも、試した結果が悪いことでは止まりません。',
      refs: { std: '第 5 章 5.8.4・5.8.5、第 4 章 G-5', annex: '附属書 H H.1「切り離された検証」の表、H.3', rec: REC },
    });
    const cx = [5.0, 8.95], cw = 3.75;
    cap(s, '正しいコード', { x: cx[0], y: 1.95, w: cw, align: 'center' });
    cap(s, 'わざと壊したコード', { x: cx[1], y: 1.95, w: cw, align: 'center', color: K.warnText });
    L.T(s, '発送したら、在庫を減らす', { x: cx[0], y: 2.24, w: cw, h: 0.38, fontSize: 15, align: 'center', margin: 0, valign: 'middle' });
    L.T(s, '発送したら、在庫を増やす', { x: cx[1], y: 2.24, w: cw, h: 0.38, fontSize: 15, bold: true, color: K.warnText, align: 'center', margin: 0, valign: 'middle' });
    line(s, X, 2.7, W, K.faint, 1);
    L.T(s, '残りの数を比べるテスト', { x: X, y: 2.8, w: 4.2, h: 0.8, fontSize: 17, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '画面が開くかだけのテスト', { x: X, y: 3.75, w: 4.2, h: 0.8, fontSize: 17, bold: true, margin: 0, valign: 'middle' });
    line(s, X, 3.67, W);
    L.T(s, '通る', { x: cx[0], y: 2.8, w: cw, h: 0.8, fontSize: 18, color: K.muted, align: 'center', margin: 0, valign: 'middle' });
    L.T(s, '通る', { x: cx[0], y: 3.75, w: cw, h: 0.8, fontSize: 18, color: K.muted, align: 'center', margin: 0, valign: 'middle' });
    L.T(s, '落ちる。気づける', { x: cx[1], y: 2.8, w: cw, h: 0.8, fontSize: 20, bold: true, color: K.machine, align: 'center', margin: 0, valign: 'middle' });
    s.addShape(SH.RECTANGLE, { x: cx[1], y: 3.78, w: cw, h: 0.78, fill: { color: K.card }, line: { color: K.warn, width: 2 } });
    L.T(s, '通ってしまう', { x: cx[1], y: 3.78, w: cw, h: 0.78, fontSize: 24, bold: true, color: K.warnText, align: 'center', margin: 0, valign: 'middle' });
    tri(s, '人でも弱かった', 'テストも人が読んで確かめた。量が増えると、読みが緩んだ',
      'R1 は、動かした結果で毎回示す(壊して試すのは例)。失敗をテストの書き換えで消さない。実装を書いた続きで、AI にテストを書かせない',
      '見つける道具と、合格の値。空のテストは、人手か自動で戻せる変更(R2・R3)と、値を決めない会社では、合否で止まらない');
  }

  // 12. 何をしたか(型: 時間の線を逆にたどる)
  {
    const s = L.content('どう確かめたかの記録が無い変更は、差し戻す', {
      lead: '架空の例: 取り込んで 3 か月後に、在庫の数が合わなくなった',
      tag: GC,
      notes: 'ここからは、後から聞かれたときの話です。10 個目は、AI が何をしたのかが分からなくなる場合です。3 か月後に在庫の数が合わなくなり、ある変更が疑われました。人が作っていれば、本人に聞けます。AI では、作業が終わると、説明する本人が残りません。だから、取り込むときに記録を残します。どう確かめて、何を観測したか。この記録が無い変更は、確認する人が差し戻します。ほかに、計画と実際に変えた場所の差、AI が拒まれた操作、AI への指示ファイルの版が残ります。いつ、どの AI を使うと決めていたかは、体制の記録から引きます。右下は、標準が残すことを求めないものです。読んだ資料、作業ごとの指示、実行の記録です。AI は同じ指示でも同じ物を作らないので、指示を残しても正しさは示せません。正しさは、確かめた記録で示します。残してはいけないのではなく、監査や法令で要る会社は残します。指示の版は、問題が出たときに、調べる範囲を絞るために使います。記録を 1 本で辿れるかは、機械では確かめません。途中の段階をまとめて 1 つにして取り込むと、途中の指示の版が残らないと読めますが、これは観測できていません。',
      refs: { std: '第 5 章 5.5.1・5.8.2・5.8.6、第 4 章 G-6', annex: '附属書 H H.3', rec: '暫定 EV-0357・EV-0367(根拠の水準 E0)' },
    });
    cap(s, '取り込んだ日に残る記録', { x: X, y: 1.98, w: 5, color: K.machine });
    s.addShape(SH.RECTANGLE, { x: X, y: 2.32, w: 5.6, h: 2.3, fill: { color: K.card }, line: { color: K.machine, width: 1.75 } });
    L.T(s, 'どう確かめ、何を観測したか', { x: X + 0.25, y: 2.42, w: 5.2, h: 0.62, fontSize: 20, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    ['計画と、実際に変えた場所の差', 'AI が拒まれた操作', 'AI への指示ファイルの版'].forEach((t, i) =>
      L.T(s, t, { x: X + 0.25, y: 3.1 + i * 0.47, w: 5.2, h: 0.42, fontSize: 15, margin: 0, valign: 'middle' }));
    L.T(s, '記録を引く', { x: 6.45, y: 2.42, w: 2.2, h: 0.32, fontSize: 13, bold: true, color: K.muted, align: 'center', margin: 0, valign: 'middle' });
    L.arrow(s, 8.65, 2.88, 2.25, 'l', HEX.machine, 2.5);
    cap(s, '3 か月後', { x: 8.9, y: 1.98, w: 3.5 });
    L.T(s, '在庫の数が合わない。\nこの変更は、何をした?', { x: 8.9, y: 2.32, w: 3.8, h: 0.95, fontSize: 18, bold: true, margin: 0, valign: 'middle' });
    frame(s, 8.9, 3.5, 3.8, 1.12, K.faint, { dash: true });
    cap(s, '標準が、残すことを求めないもの', { x: 9.05, y: 3.56, w: 3.5 });
    L.T(s, '作業ごとの指示、実行の記録など。\n正しさは、確かめた記録で示すため', { x: 9.05, y: 3.88, w: 3.6, h: 0.65, fontSize: 14, color: K.muted, margin: 0, valign: 'middle' });
    tri(s, 'AI では崩れた', '作り手本人が、後から自分の作業を説明できた。AI では、説明する本人が残らない',
      '確かめ方と結果の記録が無い変更は、確認する人が差し戻す。AI の履歴と指示の版は、調べる範囲を絞る手がかりで、正しさの証拠ではない',
      '記録を 1 本で辿れる状態に保つ。辿れるかは、機械で確かめない');
  }

  // 13. なぜそう作ったか(型: 分かれ道と、その場で残す札)
  {
    const s = L.content('ほかの案を退けた理由は、決めたそのときに書いて残す', {
      lead: '架空の例: 在庫を減らす処理が、途中で止まったときの扱い',
      tag: GC,
      notes: '11 個目は、なぜそう作ったのかが分からなくなる場合です。在庫を減らす処理が途中で止まったらどうするかを、AI が合格の条件の中で選びました。全部を元に戻す案と、続きから再開する案があり、元に戻すほうを採りました。半年後に、なぜ続きから再開しないのかと誰かが思い、理由を知らずに変えると、在庫を二重に減らすかもしれません。人なら本人に聞けますが、AI ではその本人が残りません。だから、退けた案がある選択と、外の制約に従った選択では、理由をそのときに書きます。人は、変更を確定するときにこれを読みます。登録した種類の変更では、後の抜き取りで読みます。設計の選択は、別に判断の記録に残し、コア機能などでは、別の人が記録があることを確かめます。1 つの記録で兼ねても構いません。理由は作った側の言い分なので、正しさの根拠には数えません。AI が書き漏らした案や、読まずに書いた理由は、見分けられません。読む対象から外す変更を会社が決めることもできますが、その変更では、選択の誤りがこの場では見つかりません。外した件数は、出荷のたびに出る 1 枚に載ります。',
      refs: { std: '第 5 章 5.5.1、第 2 章 2.6、第 4 章 G-6', annex: '附属書 H H.3', rec: '暫定 EV-0357・EV-0358(根拠の水準 E0)' },
    });
    L.box(s, '途中で\n止まったら?', { x: X, y: 2.75, w: 1.95, h: 0.9, kind: 'soft', fontSize: 16 });
    s.addShape(SH.LINE, { x: 2.65, y: 2.5, w: 0.65, h: 0.6, flipV: true, line: { color: K.machine, width: 2.5, endArrowType: 'triangle' } });
    s.addShape(SH.LINE, { x: 2.65, y: 3.3, w: 0.65, h: 0.6, line: { color: K.faint, width: 1.5, dashType: 'dash', endArrowType: 'triangle' } });
    L.box(s, '全部を元に戻す', { x: 3.45, y: 2.1, w: 2.4, h: 0.8, fontSize: 17 });
    frame(s, 3.45, 3.5, 2.4, 0.8, K.faint, { dash: true });
    L.T(s, '続きから再開', { x: 3.45, y: 3.5, w: 2.4, h: 0.8, fontSize: 16, color: K.muted, align: 'center', valign: 'middle', margin: 0 });
    cap(s, '退けた案', { x: 3.45, y: 4.32, w: 2.4, align: 'center' });
    L.arrow(s, 6.0, 3.2, 0.5, 'r', HEX.muted);
    cap(s, 'そのときに書く理由', { x: 6.65, y: 1.98, w: 4, color: K.machine });
    s.addShape(SH.RECTANGLE, { x: 6.65, y: 2.32, w: 6.05, h: 1.3, fill: { color: K.card }, line: { color: K.machine, width: 1.75 } });
    L.T(s, '全部を元に戻す。続きから再開する案は、\n在庫を二重に減らす恐れがあり退けた', { x: 6.9, y: 2.32, w: 5.7, h: 1.3, fontSize: 18, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    L.T(s, '変更を確定するときに、人が読む', { x: 6.65, y: 3.72, w: 6.05, h: 0.42, fontSize: 16, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    L.T(s, 'ただし、作った側の言い分。正しさの根拠には数えない', { x: 6.65, y: 4.14, w: 6.05, h: 0.36, fontSize: 14, margin: 0, valign: 'middle' });
    tri(s, 'AI では崩れた', '作り手本人が「そのときこう考えた」と説明できた。AI では、その本人が残らない',
      '退けた案がある選択と、外の制約に従った選択は、理由をそのときに記録する。設計の選択は、別に判断の記録を残す',
      '記録の置き場と、読まない変更の決め方。AI の書き漏らしや、読まずに書いた理由は、確かめられない');
  }

  // 14. 作業量(型: 流れと待ち行列。決めた数で、依頼を積むのを止める)
  {
    const s = L.content('確認が追い付かない間は、新しい確認の依頼を積まない', {
      lead: '架空の例: 確認者 2 名の週。1 人が持つ依頼は 4 件までと、会社が決めた',
      tag: GD,
      notes: '12 個目からは、確かめる側の話です。AI の作業量を、人が確かめきれない場合です。例では、確認者が 2 名いて、1 人が同時に持つ依頼は 4 件までと、会社が決めました。8 件が埋まっている間は、9 件目の依頼を積みません。止めるのは、依頼を積むことだけです。作る手は止めません。仕様やテストなどに回ります(手引きの例です)。何件で追い付いていないと見るかは、標準に既定の値が無く、会社が決めます。決めるまでは、追い付いていないという知らせが出ず、働いていない見張りとして、出荷のたびに出る 1 枚に載ります。先に読む変更は、確認者が空くまで取り込みません。後で読む変更は、先に取り込めます。その確認の依頼をいつ出し、同じ 4 件に数えるかは、標準がはっきり決めていないので、始める前に決めます。忙しいことを理由に、別の人の確認を省くことはできません。AI の出来がよくなるほど、人の確認は形だけになりやすく、この傾向は消えません。',
      refs: { std: '第 4 章「流入を絞る」、G-5、G-6 基準 1・2', annex: '附属書 H H.2、H.3、H.11「人の慣れ」', rec: '暫定 EV-0357・EV-0011(根拠の水準 E0)' },
    });
    L.box(s, 'AI と人が作る', { x: X, y: 2.35, w: 2.2, h: 1.0, fontSize: 16 });
    L.arrow(s, 2.88, 2.85, 0.4, 'r', HEX.muted);
    frame(s, 3.4, 2.55, 0.6, 0.6, K.warn, { dash: true, width: 1.75 });
    L.T(s, '9', { x: 3.4, y: 2.55, w: 0.6, h: 0.6, fontSize: 18, bold: true, color: K.warnText, align: 'center', valign: 'middle', margin: 0 });
    wall(s, 4.28, 2.2, 1.3, K.machine, 0.14);
    cap(s, '会社が決めた数で、積むのを止める', { x: 2.9, y: 1.85, w: 4.2, color: K.machine });
    for (let i = 0; i < 8; i++) {
      const x = 4.7 + i * 0.62;
      s.addShape(SH.RECTANGLE, { x, y: 2.6, w: 0.5, h: 0.5, fill: { color: K.card }, line: { color: K.machine, width: 1.25 } });
      L.T(s, String(8 - i), { x, y: 2.6, w: 0.5, h: 0.5, fontSize: 14, bold: true, color: K.machine, align: 'center', valign: 'middle', margin: 0 });
    }
    L.T(s, '確認を待つ変更 8 件', { x: 4.7, y: 3.15, w: 4.84, h: 0.35, fontSize: 14, align: 'center', margin: 0, valign: 'middle' });
    L.arrow(s, 9.72, 2.85, 0.4, 'r', HEX.muted);
    L.box(s, '別の人が\n確かめる', { x: 10.25, y: 2.25, w: 2.45, h: 1.2, kind: 'human', fontSize: 20 });
    L.arrow(s, 1.7, 3.45, 0.4, 'd', HEX.muted);
    L.T(s, '作る手は止めない。仕様やテスト、手直しへ回る(手引きの例)', { x: X, y: 3.88, w: W, h: 0.42, fontSize: 18, bold: true, margin: 0, valign: 'middle' });
    L.T(s, '先に読む変更は、確認者が空くまで取り込まない', { x: X, y: 4.32, w: W, h: 0.36, fontSize: 15, margin: 0, valign: 'middle' });
    tri(s, '人でも弱かった', '作る量が読む力に収まり、人が読んで止められた。大きい変更と繰り返しの承認では、緩んだ',
      '取り込む前に全件を機械で検査し、追い付かない間は依頼を積まない。人が確認する変更は、条件ごとに動きを確かめ、自分の言葉で書く',
      '検査の道具と、追い付いていないと見る値。AI の出来がよくなるほど、人の確認は形だけになりやすい');
  }

  // 15. 過信(型: 重なり。2 つの見落としの重なりと、人の確認 0 件)
  {
    const s = L.content('作る AI と確かめる AI は、同じ思い込みで見落としうる', {
      lead: '架空の例: 月ごとの受注の集計。どちらの AI も「問題なし」と答えた',
      tag: GD,
      notes: '13 個目は、AI の確認を過信する場合です。月ごとの受注を集計する機能で、作った AI は、月末を 30 日だと思い込んでいます。確かめる AI も同じ思い込みをしているので、問題なしと答えます。8 月 31 日の受注は、集計から落ちたままです。AI どうしは、同じ所で誤りやすいという測定があります。だから、問題なしが 2 つそろっても、人の確認は 0 件と数えます。AI の提供元や系統を替えただけでも、独立した確認には数えません。ただし、チームが先に書いた範囲では、人が 1 件ずつ読む代わりに、AI のレビューと、取り込んだ後の別の人の抜き取りに置き換えてよいことになっています。その場合も、承認には数えません。AI のレビューがどれだけ当たるかは、会社が見逃しを確かめて示します。確かめていなければ未測定と、その続いた長さが、出荷のたびに出る 1 枚に載ります。この行は、従来の考え方がいまも効く所です。作り手本人の確認は数えず、別の人が見ます。',
      refs: { std: '第 5 章 5.6.2「見逃しの確かめ」、第 8 章', annex: '附属書 H H.3、H.4、H.11「誤りの相関」', rec: REC },
    });
    const oval = (x, c) => s.addShape(SH.OVAL, { x, y: 2.05, w: 3.9, h: 2.5, fill: { color: K.card, transparency: 45 }, line: { color: c, width: 2 } });
    oval(X, K.machine); oval(2.75, K.machineMid);
    L.T(s, '作る AI の\n見落とし', { x: 0.85, y: 2.85, w: 1.75, h: 0.8, fontSize: 15, bold: true, color: K.machine, align: 'center', margin: 0, valign: 'middle' });
    L.T(s, '確かめる AI の\n見落とし', { x: 4.7, y: 2.85, w: 1.75, h: 0.8, fontSize: 15, bold: true, color: K.machine, align: 'center', margin: 0, valign: 'middle' });
    L.T(s, '「月末は\n30 日」', { x: 2.8, y: 2.75, w: 1.65, h: 1.0, fontSize: 18, bold: true, color: K.warnText, align: 'center', margin: 0, valign: 'middle' });
    L.arrow(s, 6.8, 3.3, 0.6, 'r', HEX.warn, 2.5);
    L.T(s, '8 月 31 日の受注が、\n集計から落ちる', { x: 7.55, y: 2.45, w: 5.1, h: 1.1, fontSize: 26, bold: true, color: K.warnText, margin: 0, valign: 'middle' });
    L.T(s, '「問題なし」が 2 つでも、人の確認は 0 件', { x: 7.55, y: 3.7, w: 5.1, h: 0.4, fontSize: 16, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
    L.T(s, 'AI の提供元を替えても、同じ数え方', { x: 7.55, y: 4.1, w: 5.1, h: 0.36, fontSize: 14, color: K.muted, margin: 0, valign: 'middle' });
    tri(s, 'いまも効く', '作り手本人の確認は数えず、別の人が見る。AI が別の人に当たるかは、分かっていない',
      'AI の確認を、人の確認に数えない。見逃しを確かめ、していなければ「未測定」と示す。先に書いた範囲は、AI のレビューと抜き取りに替えてよい',
      '確かめる側の AI の選び方と、見逃しの確かめの用意。同じ系統の AI だけでは、共通の誤りは残る');
  }

  // 16. 根拠の断り(型: 部分と全体。13 個の出どころと、表の外)
  {
    const s = L.content('13 個は出発点。品質保証部の問いで足していく', {
      lead: '頻度や損害が大きい、本質的な 13 個だという根拠は、まだ無い',
      tag: '13 個の根拠',
      notes: '13 個の選び方について、正直にお話しします。13 個のうち 6 個は、標準の持ち主が、資料のレビューの途中で例として挙げた困りごとに当たります。2 個は、外部の調査で、実際に起きたという報告があったものです。残りの 5 個は、標準を書いた作成者、つまり AI が足しました。どれも、頻度や損害が大きい、本質的な困りごとだという根拠にはなりません。実在の品質保証部門の問いから取ったものは、まだ 1 つもありません。破線の外は、表に無い困りごとの例です。並行して動く AI どうしが邪魔をし合うこと、利用者の発言をでっち上げて承認を通すこと、攻撃する人を起点にした脅威などです。標準は、表に無い困りごとを止めるとは言いません。攻撃する人を起点にした危険の洗い出しは、別の章の様式で扱います。標準は、実在の品質保証部門や顧客の監査から、困りごとについて聞かれた記録が 3 件集まったら見直すことにしています。表に無い困りごとが 1 件でも出れば、行を足します。皆さんの困りごとが、その材料になります。',
      refs: { annex: '附属書 H H.3(表の後の文)、H.9 問 25', rec: '暫定 EV-0357(根拠の水準 E0)、EV-0397(同 E1。従来の列)' },
    });
    frame(s, X, 1.98, W, 3.05, K.warn, { dash: true, width: 1.5 });
    s.addShape(SH.RECTANGLE, { x: X + 0.18, y: 2.14, w: 8.2, h: 2.7, fill: { color: K.card }, line: { color: K.machine, width: 1.5 } });
    const U = 0.6, bx = 1.0, by = 2.65;
    let k = 0;
    [[6, K.machine, '標準の持ち主の例', K.machine], [2, K.machineMid, '外部の調査に報告', K.machineMid], [5, K.faint, '作成者(AI)が足した', K.muted]].forEach(([n, c, t, tc]) => {
      const x = bx + k * U;
      for (let i = 0; i < n; i++) s.addShape(SH.RECTANGLE, { x: x + i * U, y: by, w: U - 0.08, h: 0.8, fill: { color: c }, line: { color: c, width: 0 } });
      L.T(s, `${n} 個`, { x, y: by + 0.88, w: Math.max(n * U, 1.2), h: 0.45, fontSize: 20, bold: true, color: tc, margin: 0, valign: 'middle' });
      L.T(s, n === 2 ? '外部の\n調査から' : t, { x, y: by + 1.32, w: n === 2 ? 1.2 : n * U, h: n === 2 ? 0.6 : 0.34, fontSize: 13, margin: 0, valign: 'top' });
      k += n;
    });
    cap(s, '表にある 13 個', { x: bx, y: 2.24, w: 4, color: K.machine });
    cap(s, '表に無いもの。止めるとは言わない', { x: 9.25, y: 2.24, w: 3.4, color: K.warnText });
    ['並行する AI の作業の干渉', '発言のでっち上げで通す承認', '攻撃する人を起点にした脅威', 'まだ知らない困りごと'].forEach((t, i) =>
      L.T(s, t, { x: 9.25, y: 2.68 + i * 0.52, w: 3.4, h: 0.45, fontSize: 15, margin: 0, valign: 'middle' }));
    L.T(s, '表に無い困りごとが 1 件でも出れば、標準の表に足す', { x: X, y: 5.3, w: W, h: 0.5, fontSize: 22, bold: true, color: K.machine, margin: 0, valign: 'middle' });
    L.T(s, '品質保証部の問いから取ったものは、まだ無い。問いの記録が 3 件集まれば、表を見直す', { x: X, y: 5.82, w: W, h: 0.42, fontSize: 15, margin: 0, valign: 'middle' });
  }

  // 17. まとめ(型: 対応。見え方ごとに、品質保証部の手)
  {
    const s = L.content('止まらないものは 3 通り。品質保証部の手は、見え方で違う', {
      lead: '13 個のどれにも、すり抜ける分がある。見え方で、できることが決まる',
      tag: 'まとめ',
      notes: 'この Part の答えです。止まらないものは、品質保証部からの見え方で 3 つに分かれます。この分け方は、この資料の整理です。1 つ目は、出荷のたびに出る 1 枚に載るものです。読んだ記録も、AI のレビューで取り込んだ記録も、例外承認も無い変更は、条件に書いていなくても差し戻します。AI のレビューで取り込み、人が見ていない変更と、動かしていない検査、見逃しの未測定は、会社の受け入れない条件に当たれば差し戻し、当たらなければ異議を書けます。2 つ目は、1 枚では詳しく分からず、開発の記録を見るものです。拒んだ操作の記録、計画と実際の差、部品の一覧があります。拒んだ操作が 0 件でも、おかしな操作が無かった証拠にはなりません。仕組みを置いているかを開発の側に聞くことをお勧めします。これは提案で、標準が品質保証部に求めている仕事ではありません。3 つ目は、どの記録にも出ないものです。仕様の誤り、AI が書き漏らした理由、検査が知らない形の秘密です。出ないからといって、無いとは言いません。異常に気づいたら、誰でも停止を申し立てられます。仕様については、利用者に確かめたかを聞くのが、いちばんの手がかりです。これも提案です。',
      refs: { std: '第 4 章 G-7・G-8、第 7 章 7.11', annex: '附属書 H H.3、H.9 問 25', rec: REC },
    });
    cap(s, '見え方', { x: X + 0.25, y: 1.95, w: 3.6 });
    cap(s, '例', { x: 4.4, y: 1.95, w: 3.6 });
    cap(s, '品質保証部がすること', { x: 8.35, y: 1.95, w: 4.3, color: K.humanText });
    line(s, X, 2.3, W, K.faint, 1);
    [
      ['1 枚に載る', '出荷のたびに出る 1 枚', '確認も、代わりの記録も無い変更\nAI で取り込み、人が見ていない変更\n動かしていない検査、「未測定」', '差し戻すか、異議を書く', '要る記録が欠けていれば、差し戻す。ほかは、\n「受け入れない条件」に当たれば差し戻し、\n当たらなければ異議'],
      ['開発の記録にある', '1 枚だけでは分からない', '拒んだ操作の記録\n計画と実際の差\n足した部品の一覧', '仕組みがあるかを聞く', '提案(標準の要求ではない)。拒んだ操作が\n0 件でも、問題が無い証拠にならない'],
      ['どこにも出ない', '記録からは分からない', '仕様の誤り\nAI が書き漏らした理由\n検査が知らない形の秘密', '「無い」と言わない', '異常に気づいたら、停止を申し立てる。\n利用者に確かめたかを聞く(提案)'],
    ].forEach(([a, as, b, c, cs], i) => {
      const y = 2.4 + i * 1.35, h = 1.25, hot = i === 2;
      if (hot) s.addShape(SH.RECTANGLE, { x: X, y, w: W, h: h + 0.03, fill: { color: K.card }, line: { color: K.warn, width: 1.75 } });
      else line(s, X, y + h + 0.05, W);
      L.T(s, a, { x: X + 0.25, y: y + 0.2, w: 3.7, h: 0.5, fontSize: 20, bold: true, color: hot ? K.warnText : K.ink, margin: 0, valign: 'middle' });
      L.T(s, as, { x: X + 0.25, y: y + 0.7, w: 3.7, h: 0.34, fontSize: 13, color: K.muted, margin: 0, valign: 'middle' });
      L.T(s, b, { x: 4.4, y, w: 3.75, h, fontSize: 14, margin: 0, valign: 'middle' });
      L.T(s, c, { x: 8.35, y: y + 0.04, w: 4.3, h: 0.4, fontSize: 18, bold: true, color: K.humanText, margin: 0, valign: 'middle' });
      L.T(s, cs, { x: 8.35, y: y + 0.46, w: 4.3, h: 0.76, fontSize: 13, margin: 0, valign: 'middle' });
    });
  }
};
