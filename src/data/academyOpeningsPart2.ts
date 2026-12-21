import type { DemoPiece, FullAcademyItem } from './academyFullTypes';

function buildShogiStart(): DemoPiece[] {
  const back = ['香', '桂', '銀', '金', '玉', '金', '銀', '桂', '香'];
  const pieces: DemoPiece[] = [];
  back.forEach((label, c) => {
    pieces.push({ id: `sb0-${c}`, r: 0, c, label: label === '玉' ? '王' : label, side: 'black' });
    pieces.push({ id: `sr8-${c}`, r: 8, c, label, side: 'red' });
  });
  pieces.push({ id: 'sb-r', r: 1, c: 1, label: '飛', side: 'black' });
  pieces.push({ id: 'sb-b', r: 1, c: 7, label: '角', side: 'black' });
  pieces.push({ id: 'sr-b', r: 7, c: 1, label: '角', side: 'red' });
  pieces.push({ id: 'sr-r', r: 7, c: 7, label: '飛', side: 'red' });
  for (let c = 0; c < 9; c++) {
    pieces.push({ id: `sb2-${c}`, r: 2, c, label: '歩', side: 'black' });
    pieces.push({ id: `sr6-${c}`, r: 6, c, label: '歩', side: 'red' });
  }
  return pieces;
}

function buildCheckersStart(): DemoPiece[] {
  const pieces: DemoPiece[] = [];
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 !== 1) continue;
      if (r <= 2) {
        pieces.push({ id: `ck-b-${r}-${c}`, r, c, label: '', side: 'black' });
      } else if (r >= 5) {
        pieces.push({ id: `ck-w-${r}-${c}`, r, c, label: '', side: 'white' });
      }
    }
  }
  return pieces;
}

function buildOthelloStart(): DemoPiece[] {
  return [
    { id: 'ot-33', r: 3, c: 3, label: '', side: 'white' },
    { id: 'ot-34', r: 3, c: 4, label: '', side: 'black' },
    { id: 'ot-43', r: 4, c: 3, label: '', side: 'black' },
    { id: 'ot-44', r: 4, c: 4, label: '', side: 'white' },
  ];
}

const SHOGI_START = buildShogiStart();
const CHECKERS_START = buildCheckersStart();
const OTHELLO_START = buildOthelloStart();

export const OPENINGS_PART_2: {
  shogi: FullAcademyItem[];
  checkers: FullAcademyItem[];
  othello: FullAcademyItem[];
  gomoku: FullAcademyItem[];
} = {
  shogi: [
    {
      id: 'sh-op-ibisha',
      category: 'openings',
      badge: '經典開局 01',
      title: '居飛車開局：先推飛車步、再通角道與護衛',
      summary:
        '將棋兩大流派之一的「居飛車」，就是讓威力最強的「飛車」待在原位直接往前開火！開局先連推飛車正前方的步打開通道，再推開左側角行前的步，同時把金將移上來守護側翼。',
      keyTakeaway: '居飛車開局三步曲：①推進飛車前的步打開直線 ②推開角行前的步打通斜線 ③提早調動金將護住角行頭頂！',
      initialPieces: SHOGI_START,
      initialCaption: '將棋初期所有大子都被前排「歩」擋住，開局第一件大事就是替「飛車」與「角行」開門！',
      steps: [
        {
          kind: 'move',
          from: { r: 6, c: 7 },
          to: { r: 5, c: 7 },
          caption: '第 1 手（▲2六歩）：先把右側飛車正前方的步往前推，替全盤火力最強的「飛車」打開前進跑道！',
          highlights: [{ r: 4, c: 7, tone: 'legal', label: '飛車跑道' }],
        },
        {
          kind: 'move',
          from: { r: 2, c: 1 },
          to: { r: 3, c: 1 },
          caption: '第 2 手（△8四歩）：對手同樣推進自家飛車正前方的步。',
        },
        {
          kind: 'move',
          from: { r: 5, c: 7 },
          to: { r: 4, c: 7 },
          caption: '第 3 手（▲2五歩）：繼續向前壓進！搶先抵達中線，準備隨時交換並讓飛車衝進敵陣升變成「龍王」！',
          seal: { title: '居飛車', subtitle: '直線搶攻', tone: 'royal' },
        },
        {
          kind: 'move',
          from: { r: 3, c: 1 },
          to: { r: 4, c: 1 },
          caption: '第 4 手（△8五歩）：對手也推到中線，雙方展開正面對決。',
        },
        {
          kind: 'move',
          from: { r: 6, c: 2 },
          to: { r: 5, c: 2 },
          caption: '第 5 手（▲7六歩）：把左側角行斜前方的步也推開！現在兩大遠程主力（飛車＋角行）全部暢通無阻。',
          threatLines: [{ from: { r: 7, c: 1 }, to: { r: 1, c: 7 } }],
        },
        {
          kind: 'move',
          from: { r: 8, c: 3 },
          to: { r: 7, c: 2 },
          caption: '第 6 手（▲7八金）：關鍵防守！提早把左邊金將移到角行旁邊保護，避免對手飛車衝下來偷襲左側。',
          highlights: [{ r: 7, c: 2, tone: 'zone', label: '固守左翼' }],
        },
      ],
      practice: {
        mode: 'move',
        prompt: '輪到你演練：走出「居飛車」開局第一步——把右側飛車正前方的「歩」往前推一格！',
        hint: '找到右下角「飛」字正上方那一顆「歩」（右數第 2 排），往前推一格。',
        wrongHint: '再看一次飛車的位置喔！把「飛」字正前方那一顆「歩」往前推一格就能打開飛車跑道。',
        successText: '標準開局！飛車通道打開後，整盤棋的進攻節奏就掌握在你手裡！',
        pieces: SHOGI_START,
        expectedFrom: { r: 6, c: 7 },
        expectedTo: { r: 5, c: 7 },
      },
    },
    {
      id: 'sh-op-nakabisha',
      category: 'openings',
      badge: '經典開局 02',
      title: '中飛車與玉將入城：攻中路＋藏好國王',
      summary:
        '將棋另一大招牌流派「振飛車」裡最好上手的「中飛車」！把飛車橫移到棋盤正中央直接瞄準對手國王，同時趕緊把自己的「玉將」往空出來的右側安全區移動躲藏，攻守完美分家。',
      keyTakeaway: '將棋鐵則「玉飛不接近」：把飛車調去進攻中路，再把玉將搬去沒有飛車的那一側用金銀保護！',
      initialPieces: SHOGI_START,
      initialCaption: '這次學「中飛車」：不把國王和飛車擠在一起，讓飛車打中路、國王躲右邊！',
      steps: [
        {
          kind: 'move',
          from: { r: 6, c: 2 },
          to: { r: 5, c: 2 },
          caption: '第 1 手（▲7六歩）：先推開角道，讓盤面寬廣起來。',
        },
        {
          kind: 'move',
          from: { r: 2, c: 6 },
          to: { r: 3, c: 6 },
          caption: '第 2 手（△3四歩）：對手同樣推開角道。',
        },
        {
          kind: 'move',
          from: { r: 6, c: 4 },
          to: { r: 5, c: 4 },
          caption: '第 3 手（▲5六歩）：推出正中央的步，預告飛車即將調往中路發動中央突破！',
          highlights: [{ r: 4, c: 4, tone: 'legal', label: '中央突破口' }],
        },
        {
          kind: 'move',
          from: { r: 2, c: 1 },
          to: { r: 3, c: 1 },
          caption: '第 4 手（△8四歩）：對手推進飛車步準備進攻。',
        },
        {
          kind: 'move',
          from: { r: 7, c: 7 },
          to: { r: 7, c: 4 },
          caption: '第 5 手（▲5八飛）：「中飛車」完成！把飛車橫移到正中央，直接對準敵王中軸線施壓！',
          threatLines: [{ from: { r: 7, c: 4 }, to: { r: 0, c: 4 } }],
          seal: { title: '中飛車', subtitle: '直指敵王正面', tone: 'royal' },
        },
        {
          kind: 'move',
          from: { r: 8, c: 4 },
          to: { r: 7, c: 5 },
          caption: '第 6 手（▲4八玉）：飛車走開後右側變得很安全，立刻把「玉將」往右移，遠離中路戰火準備築城！',
          highlights: [
            { r: 7, c: 5, tone: 'win', label: '玉將撤向安全側' },
            { r: 8, c: 5, tone: 'zone' },
            { r: 8, c: 6, tone: 'zone' },
          ],
        },
      ],
      practice: {
        mode: 'move',
        prompt: '輪到你演練：中路已經打開了！請把右側的「飛車」橫移到正中央 (7,4)，完成「中飛車」佈局！',
        hint: '點選右邊那顆「飛」，往左橫移 3 格到玉將正上方的位置。',
        wrongHint: '還沒把飛車移到正中央喔！請點選「飛」字，橫移到正中央（第 8 排最中間那一格）。',
        successText: '中飛車完成！接下來把底線的玉將往右邊安全區移動，就是標準的攻守兼備陣型！',
        pieces: SHOGI_START.map((p) => {
          if (p.r === 6 && p.c === 2) return { ...p, r: 5, c: 2 };
          if (p.r === 2 && p.c === 6) return { ...p, r: 3, c: 6 };
          if (p.r === 6 && p.c === 4) return { ...p, r: 5, c: 4 };
          return { ...p };
        }),
        setupMove: {
          kind: 'move',
          from: { r: 2, c: 1 },
          to: { r: 3, c: 1 },
          caption: '對手推進飛車步（△8四歩）',
        },
        expectedFrom: { r: 7, c: 7 },
        expectedTo: { r: 7, c: 4 },
      },
    },
  ],

  checkers: [
    {
      id: 'ck-op-center-control',
      category: 'openings',
      badge: '經典開局 01',
      title: '搶佔中央要道與補位推進：不留跳吃破綻',
      summary:
        '西洋跳棋裡，靠在邊線的棋子只能往單邊走、機動性砍半；反之佔住棋盤中央的棋子左右逢源！開局要搶先推子進中央，並且立刻用後排棋子緊貼補位，不給對手任何「跳吃」的空位。',
      keyTakeaway: '開局原則「優先搶中央、後排緊跟補位」：只要棋子背後貼著自己人，對手就永遠跳不過去！',
      initialPieces: CHECKERS_START,
      initialCaption: '雙方各 12 顆棋子全在深色格上。開局第一步要搶哪裡？答案是——棋盤正中央！',
      steps: [
        {
          kind: 'highlight',
          caption: '看到標示出的中央 4 格嗎？誰先穩穩控制這裡，就能把對手的陣型切成兩半！',
          highlights: [
            { r: 3, c: 2, tone: 'zone', label: '中央' },
            { r: 3, c: 4, tone: 'zone', label: '中央' },
            { r: 4, c: 3, tone: 'legal', label: '核心格' },
            { r: 4, c: 5, tone: 'legal', label: '核心格' },
          ],
        },
        {
          kind: 'move',
          from: { r: 5, c: 2 },
          to: { r: 4, c: 3 },
          caption: '第 1 步：白棋先把前排偏中左的棋子推進中央核心格！這步棋左右兩側都可支援，是最強開局之一。',
          seal: { title: '先佔中央', subtitle: '掌控雙斜線', tone: 'jade' },
        },
        {
          kind: 'move',
          from: { r: 2, c: 3 },
          to: { r: 3, c: 4 },
          caption: '第 2 步：黑棋同樣往中央靠攏，直接貼上白棋爭奪主動權。',
        },
        {
          kind: 'move',
          from: { r: 5, c: 4 },
          to: { r: 4, c: 5 },
          caption: '第 3 步：白棋把另一顆前排子也推上中線，兩顆白棋並肩站穩中心，形成厚實前鋒！',
        },
        {
          kind: 'move',
          from: { r: 2, c: 5 },
          to: { r: 3, c: 6 },
          caption: '第 4 步：黑棋向右展開試圖包夾。',
        },
        {
          kind: 'move',
          from: { r: 6, c: 3 },
          to: { r: 5, c: 2 },
          caption: '第 5 步：超重要觀念——馬上把後排的棋子補到剛剛留下的空位！這樣前排白棋背後有靠山，對手完全無法跳吃！',
          highlights: [{ r: 5, c: 2, tone: 'win', label: '補位護背' }],
        },
      ],
      practice: {
        mode: 'move',
        prompt: '輪到你演練：走出西洋跳棋最強開局第一步——把前排 (5,2) 的白棋斜進到正中央 (4,3)！',
        hint: '點選白方最前排左數第 2 顆白棋，往右前方斜走一格進入中央。',
        wrongHint: '別往邊線擠喔！試著把白方前排左數第 2 顆白棋往「右前方」推進棋盤中央。',
        successText: '太棒了！第一步穩穩佔住正中央，接下來記得隨時從後排補位撐住前鋒！',
        pieces: CHECKERS_START,
        expectedFrom: { r: 5, c: 2 },
        expectedTo: { r: 4, c: 3 },
      },
    },
    {
      id: 'ck-op-back-row-guard',
      category: 'openings',
      badge: '經典開局 02',
      title: '死守底線防王城牆：絕不輕易放對手升王',
      summary:
        '西洋跳棋裡只要有一顆黑棋衝到你最底線，就會立刻「升變成王」，往前後左右都能滿場飛！因此開局到中盤有一個黃金守則：儘量不動最後一排的 4 顆守衛棋。',
      keyTakeaway: '最後一排叫做「王線城牆」，開局先調動前兩排的 8 顆棋作戰，守住底線就能封死對手升王的夢想！',
      initialPieces: CHECKERS_START,
      initialCaption: '注意白方最底部最後一排的 4 顆白棋——它們是守護家園不被對手升王的最後防線。',
      steps: [
        {
          kind: 'highlight',
          caption: '綠框標示的就是「底線王牆」！只要這 4 顆棋子穩穩站著，黑棋就算衝過來也找不到空格落腳升王！',
          highlights: [
            { r: 7, c: 0, tone: 'zone', label: '守衛' },
            { r: 7, c: 2, tone: 'zone', label: '守衛' },
            { r: 7, c: 4, tone: 'zone', label: '守衛' },
            { r: 7, c: 6, tone: 'zone', label: '守衛' },
          ],
        },
        {
          kind: 'move',
          from: { r: 5, c: 6 },
          to: { r: 4, c: 5 },
          caption: '第 1 步：動用前排棋子向中央推進，完全不去破壞底線城牆。',
        },
        {
          kind: 'move',
          from: { r: 2, c: 1 },
          to: { r: 3, c: 2 },
          caption: '第 2 步：黑棋從左側壓進。',
        },
        {
          kind: 'move',
          from: { r: 5, c: 0 },
          to: { r: 4, c: 1 },
          caption: '第 3 步：白棋用前排左側子頂住對手，準備跟進中排支援。',
        },
        {
          kind: 'move',
          from: { r: 2, c: 5 },
          to: { r: 3, c: 4 },
          caption: '第 4 步：黑棋推進中央準備施壓。',
        },
        {
          kind: 'move',
          from: { r: 6, c: 1 },
          to: { r: 5, c: 0 },
          caption: '第 5 步：只動「倒數第二排」上來補住空位！底線 4 顆城牆依舊紋絲不動，陣型無懈可擊！',
          seal: { title: '鐵壁底線', subtitle: '封死升王路', tone: 'jade' },
        },
      ],
      practice: {
        mode: 'move',
        prompt: '輪到你演練：前排白棋已推進，現在需要從「倒數第二排」補位上去，千萬別動最後一排！請將 (6,1) 移至 (5,0)。',
        hint: '點選倒數第二排最左邊的白棋 (6,1)，往左前方補到空出的 (5,0) 格。',
        wrongHint: '小心別破壞最後一排的城牆喔！改用倒數第二排最左邊的白棋往左上方補位。',
        successText: '觀念滿分！保護好最後一排防王城牆，你在實戰中對抗機器人會穩健非常多！',
        pieces: CHECKERS_START.map((p) => {
          if (p.r === 5 && p.c === 6) return { ...p, r: 4, c: 5 };
          if (p.r === 2 && p.c === 1) return { ...p, r: 3, c: 2 };
          if (p.r === 5 && p.c === 0) return { ...p, r: 4, c: 1 };
          return { ...p };
        }),
        setupMove: {
          kind: 'move',
          from: { r: 2, c: 5 },
          to: { r: 3, c: 4 },
          caption: '黑棋推進中央施壓',
        },
        expectedFrom: { r: 6, c: 1 },
        expectedTo: { r: 5, c: 0 },
      },
    },
  ],

  othello: [
    {
      id: 'ot-op-quiet-center',
      category: 'openings',
      badge: '經典開局 01',
      title: '開局少吃策略：守住中央內圈、搶佔行動力',
      summary:
        '黑白棋最違反直覺也最重要的開局觀念——前期「不要急著吃很多子」！子吃得越多，暴露在外圍的邊界就越大，反而會讓對手多出好幾倍的落子選擇。開局盡量只翻 1～2 顆、留在中央小方塊裡！',
      keyTakeaway: '開局口訣「寧可少翻、留在中央」：把棋凝聚在中央 4×4 內圈，就能讓對手無處可走、被迫送你角落！',
      initialPieces: OTHELLO_START,
      initialCaption: '黑白棋開局四子在正中央。記住：前期棋子多不代表贏，讓對手「沒好地方走」才是真正優勢！',
      steps: [
        {
          kind: 'highlight',
          caption: '綠色區域就是開局黃金區（中央 4×4 內圈）。前十幾步盡量把棋落在這裡面，別太早衝到邊線外圍！',
          highlights: [
            { r: 2, c: 2, tone: 'zone' },
            { r: 2, c: 3, tone: 'legal', label: '標準起手' },
            { r: 2, c: 4, tone: 'zone' },
            { r: 2, c: 5, tone: 'zone' },
            { r: 5, c: 2, tone: 'zone' },
            { r: 5, c: 5, tone: 'zone' },
          ],
        },
        {
          kind: 'place',
          placePiece: { id: 'ot1-1', r: 2, c: 3, label: '', side: 'black' },
          flipToSide: [{ r: 3, c: 3, side: 'black' }],
          caption: '第 1 手：黑棋落在 (2,3)，只翻轉中央 1 顆白子，隊形緊湊。',
        },
        {
          kind: 'place',
          placePiece: { id: 'ot1-2', r: 2, c: 2, label: '', side: 'white' },
          flipToSide: [{ r: 3, c: 3, side: 'white' }],
          caption: '第 2 手：白棋斜向跟進在 (2,2)，稱為「斜線開局」，只翻 1 顆，是最受高手喜愛的緊湊回應！',
        },
        {
          kind: 'place',
          placePiece: { id: 'ot1-3', r: 3, c: 2, label: '', side: 'black' },
          flipToSide: [{ r: 3, c: 3, side: 'black' }],
          caption: '第 3 手：黑棋穩穩落在 (3,2)，依然只翻 1 顆且完全沒有衝出中央 4×4 內圈！',
          seal: { title: '緊湊內圈', subtitle: '控制行動力', tone: 'jade' },
        },
        {
          kind: 'place',
          placePiece: { id: 'ot1-4', r: 4, c: 2, label: '', side: 'white' },
          flipToSide: [
            { r: 3, c: 2, side: 'white' },
            { r: 4, c: 3, side: 'white' },
          ],
          caption: '第 4 手：白棋往左下翻兩顆，開始把外圍暴露出來。',
        },
        {
          kind: 'place',
          placePiece: { id: 'ot1-5', r: 5, c: 3, label: '', side: 'black' },
          flipToSide: [{ r: 4, c: 3, side: 'black' }],
          caption: '第 5 手：黑棋落在 (5,3) 只輕輕翻 1 顆！把白棋包在外層，接下來黑棋處處都是好手！',
        },
      ],
      practice: {
        mode: 'place',
        prompt: '輪到你演練：從標準開局起步，請把黑子下在白子正上方的 (2,3)，翻轉 (3,3) 展開緊湊的內圈佈局！',
        hint: '點選左上角那顆白子正上方相鄰的那一格（第 3 排左數第 4 格）。',
        wrongHint: '這格無法夾住白子或不是標準位置喔！試著點選左上那顆白子正上方的空格。',
        successText: '標準開局起手！記住前期別貪心多翻，保持隊形緊湊就能把機器人逼進死角！',
        pieces: OTHELLO_START,
        expectedTo: { r: 2, c: 3 },
        placePiece: { label: '', side: 'black' },
        flipOnSuccess: [{ r: 3, c: 3 }],
      },
    },
    {
      id: 'ot-op-corner-trap',
      category: 'openings',
      badge: '經典開局 02',
      title: '避開星位送角陷阱，搶佔四個無敵角落',
      summary:
        '黑白棋四個角落永遠不可能被翻轉，是全場最值錢的鐵壁堡壘！而緊貼在角落斜對角那一格（叫做「X 位」）是致命陷阱——誰先踩上去，往往下一秒就把角落白送給對手！',
      keyTakeaway: '絕不輕易踩在角落斜對面的 4 個「X 位」；一旦對手踩上去露出破綻，立刻衝進角落永久鎖死整條邊！',
      initialPieces: [
        { id: 'ot2-1', r: 2, c: 2, label: '', side: 'white' },
        { id: 'ot2-2', r: 3, c: 3, label: '', side: 'black' },
        { id: 'ot2-3', r: 1, c: 2, label: '', side: 'black' },
        { id: 'ot2-4', r: 1, c: 3, label: '', side: 'white' },
        { id: 'ot2-5', r: 2, c: 3, label: '', side: 'black' },
        { id: 'ot2-6', r: 3, c: 2, label: '', side: 'white' },
        { id: 'ot2-7', r: 4, c: 3, label: '', side: 'black' },
        { id: 'ot2-8', r: 4, c: 4, label: '', side: 'white' },
      ],
      initialCaption: '先認清黑白棋盤上最值錢的 4 個角落，以及最危險的 4 個「送角禁區（X 位）」！',
      steps: [
        {
          kind: 'highlight',
          caption: '金色是必搶的 4 個「無敵角落」；紅色叉叉就是緊貼角落斜內側的 4 個「送角陷阱（X 位）」，開局中盤千萬別亂踩！',
          highlights: [
            { r: 0, c: 0, tone: 'win', label: '無敵角' },
            { r: 0, c: 7, tone: 'win', label: '無敵角' },
            { r: 7, c: 0, tone: 'win', label: '無敵角' },
            { r: 7, c: 7, tone: 'win', label: '無敵角' },
            { r: 1, c: 1, tone: 'blocked', label: '禁區X位' },
            { r: 1, c: 6, tone: 'blocked', label: '禁區X位' },
            { r: 6, c: 1, tone: 'blocked', label: '禁區X位' },
            { r: 6, c: 6, tone: 'blocked', label: '禁區X位' },
          ],
        },
        {
          kind: 'place',
          placePiece: { id: 'ot2-w', r: 1, c: 1, label: '', side: 'white' },
          flipToSide: [{ r: 1, c: 2, side: 'white' }],
          caption: '看看反面教材：白棋貪圖多翻一顆子，不小心踩進了左上角的「X 位」禁區 (1,1)！',
          checkRings: [{ r: 1, c: 1, label: '失誤' }],
        },
        {
          kind: 'place',
          placePiece: { id: 'ot2-b', r: 0, c: 0, label: '', side: 'black' },
          flipToSide: [
            { r: 1, c: 1, side: 'black' },
            { r: 2, c: 2, side: 'black' },
          ],
          caption: '黑棋立刻抓住機會，直接落子搶佔左上角 (0,0)！整條斜線全翻成黑棋，而且左上角永遠不可能再被白棋翻回去！',
          seal: { title: '佔角鎖局', subtitle: '永不翻轉', tone: 'royal' },
          dramatic: true,
        },
      ],
      practice: {
        mode: 'place',
        prompt: '輪到你演練：白棋剛失誤踩進「X 位」(1,1) 送出大禮！請立刻落子搶佔「左上角 (0,0)」永久鎖死角落！',
        hint: '點選最左上角第一格 (0,0)，直接沿斜線翻掉白棋並佔領無敵角落！',
        wrongHint: '這麼大的禮物別客氣！直接點最左上角那一格，永久搶下無敵角落！',
        successText: '漂亮收割！拿下一角就能以此為支點擴張兩條邊線，這就是黑白棋致勝的核心秘訣！',
        pieces: [
          { id: 'otp-1', r: 2, c: 2, label: '', side: 'white' },
          { id: 'otp-2', r: 3, c: 3, label: '', side: 'black' },
          { id: 'otp-3', r: 1, c: 2, label: '', side: 'black' },
          { id: 'otp-4', r: 1, c: 3, label: '', side: 'white' },
          { id: 'otp-5', r: 2, c: 3, label: '', side: 'black' },
          { id: 'otp-6', r: 3, c: 2, label: '', side: 'white' },
          { id: 'otp-7', r: 4, c: 3, label: '', side: 'black' },
          { id: 'otp-8', r: 4, c: 4, label: '', side: 'white' },
        ],
        setupMove: {
          kind: 'place',
          placePiece: { id: 'otp-w', r: 1, c: 1, label: '', side: 'white' },
          flipToSide: [{ r: 1, c: 2, side: 'white' }],
          caption: '白棋失誤踩進 X 位 (1,1)',
        },
        expectedTo: { r: 0, c: 0 },
        placePiece: { label: '', side: 'black' },
        flipOnSuccess: [
          { r: 1, c: 1 },
          { r: 2, c: 2 },
        ],
        dramatic: true,
      },
    },
  ],

  gomoku: [
    {
      id: 'gm-op-kagetsu',
      category: 'openings',
      badge: '經典開局 01',
      title: '花月立體開局：別排死直線，走斜向三角形',
      summary:
        '五子棋新手最容易犯的錯，就是傻傻把棋子往單一方向排成一條直線，結果被對手一擋就沒戲唱。高手的開局會走斜向連結、形成立體「三角形」，讓每顆棋同時在橫、直、斜多方向連成攻勢！',
      keyTakeaway: '五子棋開局要「佔天元、走斜線、成三角」，讓自己同時有兩條以上發展路線，對手擋得了左邊就擋不了右邊！',
      initialPieces: [],
      initialCaption: '15×15 五子棋盤。正中央的小黑點叫做「天元」，是一切的起點！',
      steps: [
        {
          kind: 'place',
          placePiece: { id: 'gm1-1', r: 7, c: 7, label: '', side: 'black' },
          caption: '第 1 手：黑棋落子正中央「天元」，往上下左右與斜線全都有最寬廣的發展空間。',
        },
        {
          kind: 'place',
          placePiece: { id: 'gm1-2', r: 6, c: 7, label: '', side: 'white' },
          caption: '第 2 手：白棋緊貼正上方防守，準備阻止黑棋往上連成直線。',
        },
        {
          kind: 'place',
          placePiece: { id: 'gm1-3', r: 6, c: 8, label: '', side: 'black' },
          caption: '第 3 手：黑棋走斜上方！這就是著名的「花月」起手式，斜線連線讓白棋極難一次封鎖所有方向。',
          highlights: [{ r: 6, c: 8, tone: 'win', label: '花月斜指' }],
        },
        {
          kind: 'place',
          placePiece: { id: 'gm1-4', r: 8, c: 6, label: '', side: 'white' },
          caption: '第 4 手：白棋趕緊封住斜線另一端，不讓黑棋輕鬆連出斜向活三。',
        },
        {
          kind: 'place',
          placePiece: { id: 'gm1-5', r: 7, c: 8, label: '', side: 'black' },
          caption: '第 5 手：絕妙一子！黑棋落在右邊形成「直角三角形」——瞬間同時擁有橫線與直線兩條進攻路線，主動權完全到手！',
          highlights: [
            { r: 7, c: 7, tone: 'zone' },
            { r: 6, c: 8, tone: 'zone' },
            { r: 7, c: 8, tone: 'win', label: '雙向連攻' },
          ],
          seal: { title: '立體三角', subtitle: '雙線展開', tone: 'royal' },
        },
      ],
      practice: {
        mode: 'place',
        prompt: '輪到你演練：白棋剛堵住斜線左下角，請把黑子下在天元右邊一格 (7,8)，一舉形成橫直雙線的立體三角形！',
        hint: '找到正中央黑子 (7,7) 右邊緊鄰那一格（也在斜上方黑子的正下方），點下去即可！',
        wrongHint: '再找找能同時連起「橫線」與「直線」的交叉點！就在正中央黑子右邊緊貼那一格。',
        successText: '漂亮！這步棋讓白棋同時面臨橫、直兩條威脅，下一手就能輕鬆發動連續活三攻勢！',
        pieces: [
          { id: 'gmp1-1', r: 7, c: 7, label: '', side: 'black' },
          { id: 'gmp1-2', r: 6, c: 7, label: '', side: 'white' },
          { id: 'gmp1-3', r: 6, c: 8, label: '', side: 'black' },
        ],
        setupMove: {
          kind: 'place',
          placePiece: { id: 'gmp1-4', r: 8, c: 6, label: '', side: 'white' },
          caption: '白棋封鎖左下斜線',
        },
        expectedTo: { r: 7, c: 8 },
        placePiece: { label: '', side: 'black' },
      },
    },
    {
      id: 'gm-op-attack-defense',
      category: 'openings',
      badge: '經典開局 02',
      title: '攻守合一佈局：一步同時堵敵又幫自己連線',
      summary:
        '五子棋最怕陷入「對手下一手、你只能傻傻去堵」的被動輪迴！真正強的開局步法講究「攻守合一」：每一顆防守子都要盡量落在能跟自己棋子連成線的交叉點上，一舉反奪先手！',
      keyTakeaway: '下棋前先問自己：哪一個點既能「切斷對手的連線」，又能「幫自己連出新路線」？那就是全盤最佳好手！',
      initialPieces: [],
      initialCaption: '看看當對手主動斜靠過來佈陣時，黑棋如何用「攻守合一」奪回主導權！',
      steps: [
        {
          kind: 'place',
          placePiece: { id: 'gm2-1', r: 7, c: 7, label: '', side: 'black' },
          caption: '第 1 手：黑棋佔據正中央天元。',
        },
        {
          kind: 'place',
          placePiece: { id: 'gm2-2', r: 6, c: 8, label: '', side: 'white' },
          caption: '第 2 手：白棋改從斜上方逼近（叫做「斜止」），想反客為主。',
        },
        {
          kind: 'place',
          placePiece: { id: 'gm2-3', r: 8, c: 8, label: '', side: 'black' },
          caption: '第 3 手：黑棋落在右下方斜格，既和天元連成斜線，又擋住白棋往正下方發展的路線。',
        },
        {
          kind: 'place',
          placePiece: { id: 'gm2-4', r: 6, c: 6, label: '', side: 'white' },
          caption: '第 4 手：白棋落子左上角，想跟右邊那顆白棋形成「跳活二」，下一手如果下在中間就能連出三顆！',
          threatLines: [{ from: { r: 6, c: 6 }, to: { r: 6, c: 8 } }],
        },
        {
          kind: 'place',
          placePiece: { id: 'gm2-5', r: 6, c: 7, label: '', side: 'black' },
          caption: '第 5 手（攻守合一）：神之一手！黑棋插進兩顆白棋正中間——不但直接切斷白棋的橫線企圖，還幫自己和天元連出了直線！',
          seal: { title: '攻守合一', subtitle: '斷敵兼連己', tone: 'jade' },
        },
        {
          kind: 'place',
          placePiece: { id: 'gm2-6', r: 5, c: 7, label: '', side: 'white' },
          caption: '第 6 手：白棋反過來被迫先擋上方。',
        },
        {
          kind: 'place',
          placePiece: { id: 'gm2-7', r: 8, c: 7, label: '', side: 'black' },
          caption: '第 7 手：黑棋順勢往下方延伸，立刻連成三子中軸，同時和右下方黑子形成立體雙攻陣型！',
          highlights: [
            { r: 6, c: 7, tone: 'win' },
            { r: 7, c: 7, tone: 'win' },
            { r: 8, c: 7, tone: 'win', label: '先手三連' },
          ],
        },
      ],
      practice: {
        mode: 'place',
        prompt: '輪到你演練：白棋剛下在左上 (6,6) 準備跟 (6,8) 連成橫線！請找出一手「既切斷白棋、又和中央黑子連成直線」的攻守合一點！',
        hint: '直接下在兩顆白棋正中間那一格（也就是中央黑子的正上方）。',
        wrongHint: '再看仔細一點！兩顆白棋中間剛好空一格，下在那裡既能切斷白棋、又能連上自己正中央的黑子！',
        successText: '完美！這一子把對方的攻勢瞬間瓦解，還把進攻主動權直接搶回自己手裡！',
        pieces: [
          { id: 'gmp2-1', r: 7, c: 7, label: '', side: 'black' },
          { id: 'gmp2-2', r: 6, c: 8, label: '', side: 'white' },
          { id: 'gmp2-3', r: 8, c: 8, label: '', side: 'black' },
        ],
        setupMove: {
          kind: 'place',
          placePiece: { id: 'gmp2-4', r: 6, c: 6, label: '', side: 'white' },
          caption: '白棋落子左上角，企圖與右邊白子橫向連成三顆',
        },
        expectedTo: { r: 6, c: 7 },
        placePiece: { label: '', side: 'black' },
      },
    },
  ],
};
