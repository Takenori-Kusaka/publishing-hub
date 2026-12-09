// 最終ページ(全体の末尾)。正本の版、根拠の水準の読み方、リンク、ライセンス。
export default (L) => {
  L.section('おわりに');

  L.closing({
    title: '1 つの案件で、2〜3 か月。小さく試して、記録で決める',
    lines: [
      '規定の文は、正本で確かめてください。この資料は提案のための派生物です',
      '正本: Process Compass の標準本文(作業中の版・未発行、2026-12-09 時点)',
      '根拠の行の「暫定」の水準: E0 = 裏づけが無い / E1 = 間接の裏づけ / E2 = 事例が 1 つ',
    ],
    links: [
      { label: '公開サイト', url: 'https://takenori-kusaka.github.io/process-compass/' },
      { label: 'リポジトリ', url: 'https://github.com/Takenori-Kusaka/process-compass' },
      { label: 'Zenn', url: 'https://zenn.dev/takenori_kusaka' },
    ],
    license: '出典: Process Compass「AI協調型ソフトウェア開発プロセス標準」(日下 武紀)。https://takenori-kusaka.github.io/process-compass/ 。ライセンスは CC BY 4.0(https://creativecommons.org/licenses/by/4.0/)。この資料は、標準本文を要約し、提案の形に組み直したものです(改変あり)。',
    notes: 'お願いは、1 つの案件で、2 か月から 3 か月の試行です。小さく試し、記録を見て、次を決めます。この資料は、提案のために標準の本文を要約し、図と表に組み直した派生物です。規定の文そのものは、正本で確かめてください。根拠の行にある暫定の水準は、その決まりの裏づけの強さです。E0 は裏づけが無いもの、E1 は隣の領域の研究や報告による間接の裏づけ、E2 は事例が 1 つのものです。根拠にした版は作業中の版で、公開サイトの内容とは違うことがあります。ご清聴ありがとうございました。',
  });
};
