// Part 3(探す)。会話記録の索引、詰まりやすい所、ルール、qmd の見返りと費用、qmd の入れ方、最終ページ。
// 読み手: persona-multi-agent-operator。元の文書は記事の「会話記録の索引を作る」「使い分けをルールに書く」「qmd で文書の索引を作る」。
export default (L) => {
  const { x: X, w: W } = L.LAYOUT;

  L.section(`Part ${L.no()} 探す`);

  // 1. 会話記録の索引(型: 手順とコード)
  {
    const s = L.content('会話記録は、検索のスクリプトで索引に入れて探す', {
      lead: '検索のたびに、新しい発言だけを索引に足す。作り直す手間は要らない',
      notes: '会話記録の探し方です。道具は sqlite-utils です。会話記録を SQLite の全文検索に入れる道具で、版を固定して入れます。次に、会話記録から発言を取り出すスクリプトと、検索のスクリプト chatsearch.sh を、リポジトリの scripts/ に置きます。chatsearch.sh の中の、会話記録のフォルダの場所を、自分のものに書き換えます。フォルダの名前は、ls で確かめられます。あとは、探す語を渡して実行するだけです。一致した所の前後だけが、CSV で返ります。下の出力は、作り物の会話記録で実行した結果です。chatsearch.sh は、検索のたびに、新しい発言だけを索引に足します。索引を作り直す手間は要りません。',
      refs: { art: '「会話記録の索引を作る」の手順 1〜4 と、その後の段落' },
    });
    L.flow(s, [
      { t: '1 入れる', d: 'uv tool install\nsqlite-utils==4.4' },
      { t: '2 置く', d: 'chat_to_ndjson.py と\nchatsearch.sh を scripts/ に' },
      { t: '3 書き換える', d: 'chatsearch.sh の SRC を\n会話記録のフォルダに' },
      { t: '4 探す', d: '探す語を渡して\n実行する' },
    ], { x: X, y: 2.05, w: W, h: 1.5, tSize: 17, dSize: 13 });
    L.code(s, '$ bash scripts/chatsearch.sh "フック"\ntimestamp,role,session,snippet\n2026-12-26T01:00:00Z,user,a,検索の道具を選び直したい。【フック】の設定を見せて\n2026-12-26T01:00:05Z,assistant,a,【フック】は PreToolUse に登録します。索引は …', { x: X, y: 3.9, w: W, h: 1.45, fontSize: 13 });
    L.note(s, 'key', '出力は、作り物の会話記録で実行した結果。一致した所の前後だけが返る', { x: X, y: 5.6, w: W, h: 0.7, size: 14 });
  }

  // 2. 詰まりやすい所(型: 表)
  {
    const s = L.content('会話記録の検索で詰まりやすい所は、2 つ', {
      lead: 'フォルダの場所の誤りと、索引に入っていない文',
      notes: '会話記録の検索で、詰まりやすい所です。1 つ目は、no such table: msgs という誤りで止まる場合です。chatsearch.sh に書いた会話記録のフォルダの場所が、会話記録の無いフォルダを指しています。場所を直します。2 つ目は、コマンドの出力やエラーの文が見つからない場合です。索引に入れているのは、ユーザーとアシスタントの発言の本文だけです。ツールの呼び出しと結果は入れていません。発言の本文にある語で探します。',
      refs: { art: '「会話記録の索引を作る」の、詰まりやすい所の表、スクリプト chat_to_ndjson.py' },
    });
    L.note(s, 'key', '索引に入れるのは、ユーザーとアシスタントの発言の本文だけ。ツールの呼び出しと結果は入れない', { x: X, y: 5.2, w: W, h: 0.85, size: 14 });
    L.table(s, [
      ['起きること', '原因', '直し方'],
      ['Error: no such table: msgs で止まる', 'chatsearch.sh の SRC が、会話記録の無いフォルダを指している', 'SRC を直す'],
      ['コマンドの出力やエラーの文が見つからない', 'ツールの呼び出しと結果は、索引に入れていない', '発言の本文にある語で探す'],
    ], { x: X, y: 2.2, w: W, colW: [4.2, 5.0, 2.9], fontSize: 15, rowH: 0.9 });
  }

  // 3. ルール(型: コード)
  {
    const s = L.content('ルール(CLAUDE.md など)に、代わりの手順と理由を書く', {
      lead: 'フックは止めるだけ。何を使うかと、なぜかは、ルールが伝える',
      notes: 'エージェントへのルールです。フックは止めるだけなので、代わりの手順と理由を、ルールに書きます。Claude Code なら CLAUDE.md です。書くのは、使い分けの 3 行と、フックが止めること、そして理由です。語が分かっているときは Grep ツールで、リポジトリの中だけ、出力は絞る。語で当たらないときは qmd。会話記録は、検索のスクリプトだけ。理由は、96MB の jsonl に長い一致の指定をかけて、メモリを使い切った、という事実です。qmd の行は、qmd を入れてから足します。',
      refs: { art: '「使い分けをルールに書く」' },
    });
    L.code(s, '## 検索の使い分け\n- 語が分かっている: Grep ツール（リポジトリの中だけ。出力は files_with_matches か count に絞る）\n- 語で当たらない、言い回しが曖昧: qmd query（1 回に 20〜30 秒）\n- 会話記録: scripts/chatsearch.sh "語" だけ。grep を使わない\n- シェルの grep コマンドは、フックが止める\n- 理由: 96MB の jsonl に長い一致の指定をかけて、メモリを使い切った', { x: X, y: 2.1, w: W, h: 2.45, fontSize: 14 });
    L.note(s, 'key', 'qmd の行は、qmd を入れてから足す', { x: X, y: 4.95, w: W, h: 0.75, size: 14 });
  }

  // 4. qmd の見返りと費用(型: 対比)
  {
    const s = L.content('qmd は、言い回しが違う質問でも、近い文書に届くことがある', {
      lead: 'ハイブリッド検索は、キーワードと、意味の近さを組み合わせて探す',
      notes: 'qmd を入れると何が得られるか、です。ハイブリッド検索は、キーワードでの検索と、意味の近さでの検索を組み合わせたものです。文書と言い回しが一致しない質問を、3 つ試しました。キーワードでの検索は、3 つとも 0 件でした。ハイブリッド検索は、2 つで関連する文書が上位に来ました。残りの 1 つは、目当ての文書が 2 位で、1 位は無関係な文書でした。質問は 3 つだけなので、精度の数字としては言えません。要るものは 2 つです。モデルのファイルが、合わせて約 2.6GB。検索の時間は、262 文書のコレクションで、GPU を使って 1 回 19.5 秒でした。1 回の測定です。',
      refs: { art: '「qmd で文書の索引を作る」の最初の 2 段落、測定の記録' },
    });
    L.T(s, 'qmd の\nキーワードでの検索', { x: X, y: 2.25, w: 3.0, h: 0.9, fontSize: 15, margin: 0, valign: 'middle' });
    L.T(s, 'qmd の\nハイブリッド検索', { x: X, y: 3.35, w: 3.0, h: 0.9, fontSize: 15, margin: 0, valign: 'middle' });
    ['3 つの質問のうち 2 つ', '残りの 1 つ'].forEach((q, i) => L.T(s, q, { x: X + 3.1 + i * 4.5, y: 1.85, w: 4.3, h: 0.35, fontSize: 12, color: L.K.muted, margin: 0, align: 'center' }));
    ['0 件', '0 件'].forEach((t, i) => L.box(s, t, { x: X + 3.1 + i * 4.5, y: 2.25, w: 4.3, h: 0.9, kind: 'outline', fontSize: 16 }));
    ['関連する文書が上位', '目当ての文書が 2 位。1 位は無関係な文書'].forEach((t, i) => L.box(s, t, { x: X + 3.1 + i * 4.5, y: 3.35, w: 4.3, h: 0.9, kind: i < 1 ? 'machine' : 'soft', fontSize: 14 }));
    L.note(s, 'warn', '質問は 3 つだけ。精度の数字としては言えない', { x: X, y: 4.45, w: 5.9, h: 0.85, size: 14, label: '確かめた範囲' });
    L.note(s, 'key', '容量と時間: モデルのファイル約 2.6GB。262 文書で、GPU(RTX 4060、Vulkan)を使って 19.5 秒(1 回の測定)', { x: X + 6.2, y: 4.45, w: W - 6.2, h: 0.85, size: 14 });
  }

  // 5. qmd を入れる(型: 手順とコード)
  {
    const s = L.content('qmd は、版を固定して入れ、署名を確かめる', {
      lead: 'npm 11 は install script を実行するので、止めて入れる',
      notes: 'qmd の入れ方の 1 つ目です。qmd は、文書を PC の中だけで検索する CLI で、npm で入れます。入れ方は 5 つの手順で、この枚はその 1 つ目です。版を固定し、install script を止めて入れ、配布物の署名を確かめます。npm 11 は、確認していない install script も、警告を出すだけで実行します。止めて入れた qmd は、Windows 11 で文書を 1〜2 つ入れて試すと、検索が動きました。署名を確かめるコマンドは、入れたフォルダの中で実行します。署名が確かめられると、確かめたパッケージの数が出ます。下の数は、qmd 2.9.0 を入れたときのものです。',
      refs: { art: '「qmd で文書の索引を作る」の手順 1' },
    });
    L.flow(s, [
      { t: '1 入れる', d: '版を固定し、install script を止めて入れ、\n入れたフォルダの中で署名を確かめる' },
    ], { x: X, y: 2.05, w: W, h: 1.25, tSize: 17, dSize: 13 });
    L.code(s, '# Git Bash で\nnpm install -g --ignore-scripts @tobilu/qmd@2.9.0\ncd "$(npm root -g)/@tobilu/qmd" && npm audit signatures\n\n157 packages have verified registry signatures\n35 packages have verified attestations', { x: X, y: 3.55, w: W, h: 1.9, fontSize: 13 });
  }

  // 6. 設定を書く(型: コード)
  {
    const s = L.content('設定に、対象のフォルダと、多言語のモデルを書く', {
      lead: 'README に、初期設定のモデルは日本語などでの対応が限られる、とある',
      notes: 'qmd の入れ方の 2 つ目と 3 つ目です。2 つ目に、設定のファイルに、検索の対象にするフォルダとファイルの型を、コレクションとして書きます。my-repo は、コレクションに付けた名前です。3 つ目に、同じファイルで、embed、つまり文書を意味で比べるためのモデルを、多言語のものに替えます。初期設定のモデルは、日本語などでの対応が限られる、と qmd の README にあります。generate と rerank は、筆者の設定の値です。',
      refs: { art: '「qmd で文書の索引を作る」の手順 2〜3' },
    });
    L.code(s, '# ~/.config/qmd/index.yml（Windows でも同じ場所）\ncollections:\n  my-repo:\n    path: <リポジトリの場所>\n    pattern: "**/*.{md,yml,yaml,py}"\nmodels:\n  embed: hf:Qwen/Qwen3-Embedding-0.6B-GGUF/Qwen3-Embedding-0.6B-Q8_0.gguf\n  generate: hf:tobil/qmd-query-expansion-1.7B-gguf/qmd-query-expansion-1.7B-q4_k_m.gguf\n  rerank: hf:ggml-org/Qwen3-Reranker-0.6B-Q8_0-GGUF/qwen3-reranker-0.6b-q8_0.gguf', { x: X, y: 2.1, w: W, h: 2.9, fontSize: 12 });
  }

  // 7. 索引を作って検索する(型: 手順とコード)
  {
    const s = L.content('索引を作り、Windows の GPU は Vulkan で使う', {
      lead: 'GPU を使わないときは、GPU を切る指定と、並べ直しを省く指定を付ける',
      notes: 'qmd の入れ方の後半です。4 つ目に、索引を作ります。qmd update が、変わったファイルを索引に入れます。qmd embed が、意味で探すための埋め込みを作ります。5 つ目が検索です。Windows で GPU を使うときは、環境変数で Vulkan に切り替えます。切り替えないと CUDA が使われ、筆者の環境では、検索の途中でプロセスが落ちました。GPU を使わないときは、GPU を切る指定と、候補を並べ直す段を省く指定の no-rerank を付けます。--files は、当たった文書の一覧だけを返す指定です。',
      refs: { art: '「qmd で文書の索引を作る」の手順 4〜5', ext: 'qmd の Issue #1149(Windows の CUDA で落ちる症状)' },
    });
    L.flow(s, [
      { t: '4 索引を作る', d: '変わったファイルを入れ、\n埋め込みを作る' },
      { t: '5 検索する', d: '当たった文書の一覧だけを\n返させる' },
    ], { x: X, y: 2.05, w: W, h: 1.25, tSize: 17, dSize: 13 });
    L.code(s, '# Git Bash で\nqmd update\nqmd embed\nQMD_LLAMA_GPU=vulkan qmd query "質問" -c my-repo --files -n 10           # Windows で GPU を使う\nQMD_FORCE_CPU=1 qmd query "質問" -c my-repo --files -n 10 --no-rerank   # GPU を使わない\nqmd get <検索結果に出た文書の ID>                                      # 読むと決めた 1 件を読む', { x: X, y: 3.55, w: W, h: 1.7, fontSize: 12 });
    L.note(s, 'warn', '切り替えないと CUDA が使われ、筆者の環境では、検索の途中でプロセスが落ちた', { x: X, y: 5.45, w: W, h: 0.75, size: 14, label: 'Vulkan に切り替える理由' });
  }

  L.section('おわりに');

  L.closing({
    title: 'grep は残し、索引を足し、会話記録への grep を止める',
    lines: [
      '語が分かっていれば Grep ツール。言い回しが曖昧なら qmd。会話記録は SQLite の索引だけ',
      'シェルで名前を直に書く grep コマンドは、フックで止める。代わりの手順と理由は、ルールに書く',
      '入れる順は、フック、会話記録の索引、ルール、qmd',
    ],
    links: [
      { label: '記事', url: 'https://zenn.dev/takenori_kusaka/articles/grep-oom-search-tool-vetting' },
      { label: 'スクリプト', url: 'https://github.com/Takenori-Kusaka/publishing-hub/tree/main/slides/text-search-tool-vetting/research/scripts' },
      { label: 'qmd', url: 'https://github.com/tobi/qmd' },
    ],
    license: L.fill('この資料のもとは、同じ筆者の{canon.name}です。フックのスクリプトは、Claude Code が渡すのと同じ形の入力を渡して確かめました。Claude Code のセッションの中で止まる所は、通していません。会話記録の検索は、作り物の会話記録で実行しました。どちらも Windows 11 と Git Bash です。'),
    notes: 'まとめです。grep を捨てる話ではありません。grep は残し、索引を足し、会話記録への grep を止めます。語が分かっていれば Grep ツール、言い回しが曖昧なら qmd、会話記録は SQLite の索引だけです。シェルの grep コマンドは、フックで止めます。フックは止めるだけなので、代わりの手順と理由は、ルールに書きます。入れる順は、フック、会話記録の索引、ルール、qmd です。設定とコマンドの全部は、記事にあります。',
  });
};
