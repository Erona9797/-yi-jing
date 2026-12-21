import type { DemoPiece, FullAcademyItem } from './academyFullTypes';

function buildXiangqiStart(): DemoPiece[] {
  const pieces: DemoPiece[] = [];
  const backBlack = ['車', '馬', '象', '士', '將', '士', '象', '馬', '車'];
  const backRed = ['車', '馬', '相', '仕', '帥', '仕', '相', '馬', '車'];
  backBlack.forEach((label, c) =>
    pieces.push({ id: `xb0-${c}`, r: 0, c, label, side: 'black' })
  );
  pieces.push({ id: 'xb-c1', r: 2, c: 1, label: '包', side: 'black' });
  pieces.push({ id: 'xb-c7', r: 2, c: 7, label: '包', side: 'black' });
  [0, 2, 4, 6, 8].forEach((c) =>
    pieces.push({ id: `xb-p${c}`, r: 3, c, label: '卒', side: 'black' })
  );

  backRed.forEach((label, c) =>
    pieces.push({ id: `xr9-${c}`, r: 9, c, label, side: 'red' })
  );
  pieces.push({ id: 'xr-c1', r: 7, c: 1, label: '炮', side: 'red' });
  pieces.push({ id: 'xr-c7', r: 7, c: 7, label: '炮', side: 'red' });
  [0, 2, 4, 6, 8].forEach((c) =>
    pieces.push({ id: `xr-p${c}`, r: 6, c, label: '兵', side: 'red' })
  );
  return pieces;
}

function buildDarkChessHiddenBoard(
  overrides: { r: number; c: number; label: string; side: 'red' | 'black'; hidden?: boolean }[] = [],
  empties: { r: number; c: number }[] = []
): DemoPiece[] {
  const emptySet = new Set(empties.map((e) => `${e.r}-${e.c}`));
  const overrideMap = new Map(overrides.map((o) => [`${o.r}-${o.c}`, o]));
  const list: DemoPiece[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 8; c++) {
      const key = `${r}-${c}`;
      if (emptySet.has(key)) continue;
      const ov = overrideMap.get(key);
      if (ov) {
        list.push({
          id: `dc-${r}-${c}`,
          r,
          c,
          label: ov.label,
          side: ov.side,
          hidden: ov.hidden ?? false,
        });
      } else {
        list.push({
          id: `dc-${r}-${c}`,
          r,
          c,
          label: '暗',
          side: 'black',
          hidden: true,
        });
      }
    }
  }
  return list;
}

function buildChessStart(): DemoPiece[] {
  const order: { t: DemoPiece['chessType']; w: string; b: string }[] = [
    { t: 'r', w: '♖', b: '♜' },
    { t: 'n', w: '♘', b: '♞' },
    { t: 'b', w: '♗', b: '♝' },
    { t: 'q', w: '♕', b: '♛' },
    { t: 'k', w: '♔', b: '♚' },
    { t: 'b', w: '♗', b: '♝' },
    { t: 'n', w: '♘', b: '♞' },
    { t: 'r', w: '♖', b: '♜' },
  ];
  const pieces: DemoPiece[] = [];
  order.forEach((p, c) => {
    pieces.push({ id: `cb0-${c}`, r: 0, c, label: p.b, side: 'black', chessType: p.t });
    pieces.push({ id: `cb1-${c}`, r: 1, c, label: '♟', side: 'black', chessType: 'p' });
    pieces.push({ id: `cw6-${c}`, r: 6, c, label: '♙', side: 'white', chessType: 'p' });
    pieces.push({ id: `cw7-${c}`, r: 7, c, label: p.w, side: 'white', chessType: p.t });
  });
  return pieces;
}

const XQ_START = buildXiangqiStart();
const CHESS_START = buildChessStart();

export const OPENINGS_PART_1: {
  xiangqi: FullAcademyItem[];
  'dark-chess': FullAcademyItem[];
  go: FullAcademyItem[];
  chess: FullAcademyItem[];
} = {
  xiangqi: [
    {
      id: 'xq-op-central-cannon',
      category: 'openings',
      badge: '經典開局 01',
      title: '當頭炮直車對屏風馬：搶先出大車的王道佈局',
      summary:
        '象棋最常見、威力最強的開局陣型：紅方先把炮架在正中央瞄準中路，馬上跳馬保護中兵並把威力最大的「車」開出要道；黑方則跳起雙馬聯防化解攻勢。',
      keyTakeaway: '開局口訣「先架中炮、再跳正馬、速出大車」，別只顧著走小兵而把大車悶在家裡！',
      initialPieces: XQ_START,
      initialCaption: '雙方全軍列陣。象棋開局的核心目標只有兩件事：搶佔中路主動權、最快把兩台「車」開出來參戰。',
      steps: [
        {
          kind: 'move',
          from: { r: 7, c: 7 },
          to: { r: 7, c: 4 },
          caption: '第 1 步（炮二平五）：把右邊的炮橫移到正中央，隔著中兵直接瞄準對方的中卒與將軍路線！',
          threatLines: [{ from: { r: 7, c: 4 }, to: { r: 3, c: 4 } }],
          seal: { title: '當頭炮', subtitle: '先手搶佔中路', tone: 'royal' },
        },
        {
          kind: 'move',
          from: { r: 0, c: 7 },
          to: { r: 2, c: 6 },
          caption: '第 2 步（黑馬８進７）：黑方馬上跳出馬來保護中卒，不讓紅炮白吃一子還將軍。',
          highlights: [{ r: 3, c: 4, tone: 'zone', label: '護卒' }],
        },
        {
          kind: 'move',
          from: { r: 9, c: 7 },
          to: { r: 7, c: 6 },
          caption: '第 3 步（紅馬二進三）：紅方跳出正馬，一來保護自家中兵，二來替右角落的大車騰出起跑空間！',
          highlights: [{ r: 9, c: 8, tone: 'legal', label: '開路' }],
        },
        {
          kind: 'move',
          from: { r: 3, c: 6 },
          to: { r: 4, c: 6 },
          caption: '第 4 步（黑卒７進１）：黑方推前一步小卒，讓自己的馬有更多前進路線，不會被卡腳。',
        },
        {
          kind: 'move',
          from: { r: 9, c: 8 },
          to: { r: 9, c: 7 },
          caption: '第 5 步（紅車一平二）：大車搶先開出直線要道！這叫「直車」，下一手隨時可以直殺過河壓制黑方。',
          highlights: [
            { r: 5, c: 7, tone: 'legal' },
            { r: 3, c: 7, tone: 'legal' },
          ],
          seal: { title: '直車出動', subtitle: '搶佔直線要道', tone: 'jade' },
        },
        {
          kind: 'move',
          from: { r: 0, c: 1 },
          to: { r: 2, c: 2 },
          caption: '第 6 步（黑馬２進３）：黑方跳起另一匹馬，雙馬像屏風一樣並肩守住中路，這就是最經典的「屏風馬」防線！',
          highlights: [
            { r: 2, c: 2, tone: 'zone', label: '屏風馬' },
            { r: 2, c: 6, tone: 'zone', label: '屏風馬' },
          ],
        },
      ],
      practice: {
        mode: 'move',
        prompt: '輪到你演練：黑方剛跳馬護卒，請跳出紅方右邊的「馬」到 (7,6)，一邊保護中兵、一邊替大車開路！',
        hint: '點選底線右邊的紅馬（第 9 排右數第 2 格），跳到正前方靠內一格（紅炮左上方）。',
        wrongHint: '這一步還沒替右邊大車開路喔！試著把底線右邊的「馬」往左上方跳出來。',
        successText: '漂亮！跳出正馬不但穩住中路，下一手就能馬上「車一平二」開出主力大車！',
        pieces: XQ_START.map((p) =>
          p.r === 7 && p.c === 7 ? { ...p, r: 7, c: 4 } : { ...p }
        ),
        setupMove: {
          kind: 'move',
          from: { r: 0, c: 7 },
          to: { r: 2, c: 6 },
          caption: '黑方跳馬保護中卒（馬８進７）',
        },
        expectedFrom: { r: 9, c: 7 },
        expectedTo: { r: 7, c: 6 },
      },
    },
    {
      id: 'xq-op-flying-elephant',
      category: 'openings',
      badge: '經典開局 02',
      title: '飛相局穩守反擊：以靜制動的厚實佈局',
      summary:
        '不喜歡一開局就硬碰硬？「飛相局」先把大相飛到正中央築起厚實防線，等對手主動亮出底牌後，再從容調動馬車反擊，進可攻、退可守。',
      keyTakeaway: '先把相飛向中路穩固自家大門，再出馬出車，就能大幅減少開局被對手偷襲中路的風險。',
      initialPieces: XQ_START,
      initialCaption: '面對喜歡強攻中路的對手，先固守中路往往能讓對方的猛攻打在棉花上。',
      steps: [
        {
          kind: 'move',
          from: { r: 9, c: 6 },
          to: { r: 7, c: 4 },
          caption: '第 1 步（相三進五）：把右邊的相走田字飛到正中央！直接鎖死中路防線，這就是「飛相局」。',
          highlights: [{ r: 7, c: 4, tone: 'zone', label: '穩守中路' }],
          seal: { title: '飛相局', subtitle: '穩健築城', tone: 'jade' },
        },
        {
          kind: 'move',
          from: { r: 2, c: 1 },
          to: { r: 2, c: 4 },
          caption: '第 2 步（黑包２平５）：黑方立刻架起中包，想強行突破紅方中路。',
          threatLines: [{ from: { r: 2, c: 4 }, to: { r: 6, c: 4 } }],
        },
        {
          kind: 'move',
          from: { r: 9, c: 7 },
          to: { r: 7, c: 6 },
          caption: '第 3 步（紅馬二進三）：紅方從容跳馬，同時保護中兵與正中央的飛相，中路變成銅牆鐵壁！',
          highlights: [{ r: 6, c: 4, tone: 'zone', label: '雙重保護' }],
        },
        {
          kind: 'move',
          from: { r: 0, c: 1 },
          to: { r: 2, c: 2 },
          caption: '第 4 步（黑馬２進３）：黑方見中路啃不動，只好先跳馬整理陣型。',
        },
        {
          kind: 'move',
          from: { r: 9, c: 8 },
          to: { r: 9, c: 7 },
          caption: '第 5 步（紅車一平二）：防線穩固後，馬上把右翼大車開出搶佔先機，轉守為攻！',
          seal: { title: '後發制人', subtitle: '穩中帶攻', tone: 'royal' },
        },
      ],
      practice: {
        mode: 'move',
        prompt: '輪到你演練：請走出「飛相局」的第一步，將右邊的「相」走田字飛到棋盤中路！',
        hint: '點選底線右邊的「相」（帥右邊兩格），斜飛兩格到正中央的交叉點。',
        wrongHint: '再試試看喔！把底線右邊的「相」飛到正中央，才能同時守住中兵與九宮大門。',
        successText: '完美起手！這步飛相讓中路堅如磐石，接下來就能安心跳馬、出車反擊對手！',
        pieces: XQ_START,
        expectedFrom: { r: 9, c: 6 },
        expectedTo: { r: 7, c: 4 },
      },
    },
  ],

  'dark-chess': [
    {
      id: 'dc-op-edge-flip',
      category: 'openings',
      badge: '經典開局 01',
      title: '邊角起手翻棋法：避免開局落入四面楚歌',
      summary:
        '暗棋開局最忌諱一上來就在正中央亂翻！正中央的棋子四面都有未知暗子，一旦翻出大子很容易被敵人四面包圍。先從角落與邊線翻起，能把風險降到最低。',
      keyTakeaway: '開局先翻邊線或角落（最多只有 2～3 個鄰居），確認顏色與炮位後再向中腹推進！',
      initialPieces: buildDarkChessHiddenBoard(),
      initialCaption: '32 顆棋子全數蓋牌。別急著點正中央！先看看角落與中腹的受威脅方向差多少。',
      steps: [
        {
          kind: 'highlight',
          caption: '比較一下：綠色標記的「邊角格」背後有牆壁保護；紅色標記的「正中央」四面八方都會被鄰居突襲！',
          highlights: [
            { r: 0, c: 0, tone: 'legal', label: '安全角' },
            { r: 0, c: 7, tone: 'legal', label: '安全角' },
            { r: 3, c: 0, tone: 'legal', label: '安全角' },
            { r: 3, c: 7, tone: 'legal', label: '安全角' },
            { r: 1, c: 3, tone: 'blocked', label: '四面受敵' },
            { r: 2, c: 4, tone: 'blocked', label: '四面受敵' },
          ],
        },
        {
          kind: 'flip',
          reveal: { r: 0, c: 1, label: '相', side: 'red' },
          caption: '第 1 手：靠上邊緣翻出紅方「相」！因為緊貼上邊牆，只需提防左右下三個方向，非常安全。',
          seal: { title: '邊線開局', subtitle: '背靠邊牆', tone: 'jade' },
        },
        {
          kind: 'flip',
          reveal: { r: 3, c: 6, label: '馬', side: 'black' },
          caption: '第 2 手：對手在右下邊緣翻出黑方「馬」，雙方暫時拉開安全距離。',
        },
        {
          kind: 'flip',
          reveal: { r: 0, c: 2, label: '炮', side: 'red' },
          caption: '第 3 手：紅方緊貼自家「相」旁邊再翻一顆，翻出「炮」！現在這顆相正好當起「炮架」，整條上路都在射程內！',
          highlights: [
            { r: 0, c: 1, tone: 'zone', label: '掩護' },
            { r: 0, c: 2, tone: 'win', label: '砲台成形' },
          ],
        },
      ],
      practice: {
        mode: 'flip',
        prompt: '輪到你演練：開局第一手要挑選「最安全、只有兩個相鄰格」的左上角落起手，請翻開左上角那顆暗棋！',
        hint: '點選最左上角第一排第一格的蓋牌棋子。',
        wrongHint: '這格周圍太多未知暗棋了！試著點選「最左上角」那個背靠兩面牆的角落格。',
        successText: '翻出紅「仕」！在角落起手完全不怕四面受敵，接下來可以穩穩沿著邊線建立陣地！',
        pieces: buildDarkChessHiddenBoard(),
        expectedTo: { r: 0, c: 0 },
        revealOnSuccess: { label: '仕', side: 'red' },
      },
    },
    {
      id: 'dc-op-cannon-battery',
      category: 'openings',
      badge: '經典開局 02',
      title: '搶佔炮架與遠程狙擊：開局建立壓制火力',
      summary:
        '暗棋裡「炮」不用靠等級就能隔一顆棋子直接吃掉任何大子（包含對方的將、士、象、車）。開局只要翻出炮，立刻幫它保留一顆中間墊子（「炮架」），就能讓對手大子不敢露頭！',
      keyTakeaway: '炮吃子必須「正好隔一顆棋子」（不管是明棋還是暗棋都算），開局保住炮架就能遠程收割敵方大子。',
      initialPieces: buildDarkChessHiddenBoard(
        [
          { r: 0, c: 0, label: '炮', side: 'red' },
          { r: 0, c: 4, label: '車', side: 'black' },
          { r: 2, c: 1, label: '仕', side: 'red' },
        ],
        [
          { r: 0, c: 1 },
          { r: 0, c: 3 },
          { r: 0, c: 5 },
        ]
      ),
      initialCaption: '左上角紅「炮」與黑「車」在同一排，中間剛好隔著一顆未翻開的暗棋當「炮架」！',
      steps: [
        {
          kind: 'highlight',
          caption: '仔細看第一排：紅炮與黑車之間只隔著「剛好一顆」棋子（暗棋也能當炮架！），這就是標準的遠程狙擊陣型。',
          highlights: [
            { r: 0, c: 0, tone: 'win', label: '紅炮' },
            { r: 0, c: 2, tone: 'zone', label: '唯一炮架' },
            { r: 0, c: 4, tone: 'capture', label: '目標黑車' },
          ],
          threatLines: [{ from: { r: 0, c: 0 }, to: { r: 0, c: 4 } }],
        },
        {
          kind: 'move',
          from: { r: 0, c: 0 },
          to: { r: 0, c: 4 },
          caption: '紅炮直接隔著暗棋發射，一砲打掉對方主力黑「車」！開局直接賺到一顆大子！',
          seal: { title: '隔山打牛', subtitle: '狙擊黑車', tone: 'capture' },
          dramatic: true,
        },
        {
          kind: 'flip',
          reveal: { r: 1, c: 4, label: '將', side: 'black' },
          caption: '黑方趕緊翻開正下方的暗棋，竟然是最大顆的黑「將」，直接貼臉威脅紅炮！',
          checkRings: [{ r: 0, c: 4, label: '危險' }],
        },
        {
          kind: 'move',
          from: { r: 0, c: 4 },
          to: { r: 0, c: 5 },
          caption: '紅炮雖然能隔子吃大子，但貼身打不過大子！馬上往右撤退一格脫離黑將追殺，保住寶貴砲台。',
          highlights: [{ r: 0, c: 5, tone: 'legal', label: '安全撤離' }],
        },
      ],
      practice: {
        mode: 'move',
        prompt: '輪到你演練：利用中間那顆暗棋當「炮架」，控制左上角紅「炮」直接遠程擊落黑「車」！',
        hint: '先點左上角的紅「炮」，再點同一排右側的黑「車」。',
        wrongHint: '別忘了炮可以隔著「一顆棋子」遠程吃子！點紅炮再直接點第一排的黑車試試看。',
        successText: '精準命中！開局能用炮白吃對手大車，整盤棋的勝率瞬間大增！',
        pieces: buildDarkChessHiddenBoard(
          [
            { r: 0, c: 0, label: '炮', side: 'red' },
            { r: 0, c: 4, label: '車', side: 'black' },
            { r: 2, c: 1, label: '仕', side: 'red' },
          ],
          [
            { r: 0, c: 1 },
            { r: 0, c: 3 },
            { r: 0, c: 5 },
          ]
        ),
        expectedFrom: { r: 0, c: 0 },
        expectedTo: { r: 0, c: 4 },
        dramatic: true,
      },
    },
  ],

  go: [
    {
      id: 'go-op-star-corners',
      category: 'openings',
      badge: '經典開局 01',
      title: '金角銀邊草肚皮：二連星搶佔四角與大邊',
      summary:
        '圍棋最核心的佈局原則是「先佔角、再搶邊、最後才碰中央」。因為角落有兩條天然邊界，用最少的棋子就能圍出大塊地盤！',
      keyTakeaway: '開局前四手優先搶佔四個角落的「星位」（有黑點的位置），再在自己兩顆角子中間下棋連成大邊！',
      initialPieces: [],
      initialCaption: '13×13 空白棋盤。記住一句百年口訣：「金角、銀邊、草肚皮」——角落最值錢，千萬別第一手就下在正中央！',
      steps: [
        {
          kind: 'highlight',
          caption: '先認出四個角上的小黑點（叫做「星位」）：佔住這裡，進可以往邊線擴張，退可以穩穩圍住整個角落！',
          highlights: [
            { r: 3, c: 3, tone: 'legal', label: '角星位' },
            { r: 3, c: 9, tone: 'legal', label: '角星位' },
            { r: 9, c: 3, tone: 'legal', label: '角星位' },
            { r: 9, c: 9, tone: 'legal', label: '角星位' },
          ],
        },
        {
          kind: 'place',
          placePiece: { id: 'go1-b1', r: 3, c: 9, label: '', side: 'black' },
          caption: '第 1 手：黑棋先手佔領右上角星位，輕鬆劃出第一塊基地。',
        },
        {
          kind: 'place',
          placePiece: { id: 'go1-w2', r: 9, c: 3, label: '', side: 'white' },
          caption: '第 2 手：白棋同樣遵循「先搶空角」原則，佔領左下角星位。',
        },
        {
          kind: 'place',
          placePiece: { id: 'go1-b3', r: 9, c: 9, label: '', side: 'black' },
          caption: '第 3 手：黑棋再佔右下角星位！同一條邊上佔住兩個星位叫做「二連星」，上下呼應氣勢超強！',
          seal: { title: '二連星', subtitle: '角邊呼應', tone: 'jade' },
        },
        {
          kind: 'place',
          placePiece: { id: 'go1-w4', r: 3, c: 3, label: '', side: 'white' },
          caption: '第 4 手：白棋立刻搶下最後一個空角（左上角），不讓黑棋獨佔三個角。',
        },
        {
          kind: 'place',
          placePiece: { id: 'go1-b5', r: 6, c: 9, label: '', side: 'black' },
          caption: '第 5 手：四角佔滿後進入「銀邊」階段！黑棋下在右邊兩顆黑子的正中間，瞬間把整條右邊連成一片超級大地盤！',
          highlights: [
            { r: 3, c: 9, tone: 'win' },
            { r: 6, c: 9, tone: 'win', label: '張開模樣' },
            { r: 9, c: 9, tone: 'win' },
          ],
        },
      ],
      practice: {
        mode: 'place',
        prompt: '輪到你演練：場上已有三個角落被佔領，請幫黑棋搶下「最後一個空角星位」（右下角黑點）！',
        hint: '觀察四個角上的星位黑點，只剩下右下角還是空的，點下去就能佔領角落。',
        wrongHint: '現在還有空角沒搶喔！記住「金角銀邊草肚皮」，請優先點右下角那個空著的星位。',
        successText: '做得好！佔住右下角後馬上形成「二連星」大陣勢，整條右邊都變成你的主場！',
        pieces: [
          { id: 'gp1-1', r: 3, c: 9, label: '', side: 'black' },
          { id: 'gp1-2', r: 9, c: 3, label: '', side: 'white' },
          { id: 'gp1-3', r: 3, c: 3, label: '', side: 'white' },
        ],
        expectedTo: { r: 9, c: 9 },
        placePiece: { label: '', side: 'black' },
      },
    },
    {
      id: 'go-op-komoku-approach',
      category: 'openings',
      badge: '經典開局 02',
      title: '小目守角與主動掛角：既要守家也要破敵',
      summary:
        '除了星位，把棋下在離邊線「第 3 線與第 4 線」交會處叫做「小目」，圍角最紮實！如果對手沒來打擾，再補一子把角關起來（守角）；看到對方單子佔角，也要主動靠過去牽制（掛角）。',
      keyTakeaway: '自己的角沒被干擾就補一子「守角」穩賺地盤；看到對手單子佔角就早點「掛角」別讓他獨吞！',
      initialPieces: [],
      initialCaption: '這次來學高段位最愛用的「小目」佔角，以及怎麼守住自己的角、干擾對手的角。',
      steps: [
        {
          kind: 'place',
          placePiece: { id: 'go2-b1', r: 2, c: 9, label: '', side: 'black' },
          caption: '第 1 手：黑棋下在離上邊第 3 線、離右邊第 4 線的「小目」，比星位更貼近角落地盤。',
        },
        {
          kind: 'place',
          placePiece: { id: 'go2-w2', r: 9, c: 3, label: '', side: 'white' },
          caption: '第 2 手：白棋佔據左下角星位。',
        },
        {
          kind: 'place',
          placePiece: { id: 'go2-b3', r: 4, c: 10, label: '', side: 'black' },
          caption: '第 3 手（小飛守角）：趁白棋沒過來，黑棋在斜下方補一顆子！兩顆黑子像雙臂一樣把整個右上角牢牢抱成自家領地！',
          highlights: [
            { r: 2, c: 9, tone: 'zone' },
            { r: 4, c: 10, tone: 'win', label: '守角成功' },
          ],
          seal: { title: '無憂角', subtitle: '穩穩圍住角落', tone: 'jade' },
        },
        {
          kind: 'place',
          placePiece: { id: 'go2-w4', r: 9, c: 9, label: '', side: 'white' },
          caption: '第 4 手：白棋佔領右下角星位。',
        },
        {
          kind: 'place',
          placePiece: { id: 'go2-b5', r: 10, c: 5, label: '', side: 'black' },
          caption: '第 5 手（主動掛角）：輪到黑棋主動出擊！靠到白棋左下角旁邊「打招呼」，阻止白棋像剛剛那樣輕鬆獨吞整個左下角！',
          highlights: [{ r: 10, c: 5, tone: 'capture', label: '掛角牽制' }],
        },
      ],
      practice: {
        mode: 'place',
        prompt: '輪到你演練：黑棋已經在右上角佔了「小目」，請下在斜下方 (4,10) 完成「小飛守角」，把右上角牢牢圍起來！',
        hint: '從右上角黑子往右邊移 1 格、再往下移 2 格的交叉點（第 5 排右數第 3 線）。',
        wrongHint: '再微調一下位置！從右上角黑子「向右 1 格、向下 2 格」就能和原棋形成最穩固的雙臂守角。',
        successText: '漂亮！這兩顆黑子合稱「無憂角」，整個右上角幾乎已經穩穩收進口袋！',
        pieces: [
          { id: 'gp2-1', r: 2, c: 9, label: '', side: 'black' },
          { id: 'gp2-2', r: 9, c: 3, label: '', side: 'white' },
        ],
        expectedTo: { r: 4, c: 10 },
        placePiece: { label: '', side: 'black' },
      },
    },
  ],

  chess: [
    {
      id: 'ch-op-italian',
      category: 'openings',
      badge: '經典開局 01',
      title: '義大利開局：佔中心、快出子、瞄準弱點',
      summary:
        '西洋棋史上最經典也最適合上手的開局！只用三步就把中央打開、讓騎士與主教都出動參戰，直接瞄準黑王旁邊最薄弱的 f7 格子，而且立刻準備好進行「國王短易位」躲進安全區。',
      keyTakeaway: '西洋棋開局三鐵則：①推中兵佔中心 ②先出騎士與主教 ③盡早把國王移位保護好，別太早亂衝皇后！',
      initialPieces: CHESS_START,
      initialCaption: '西洋棋開局不是比誰先亂衝皇后，而是比誰能最快佔領棋盤中央、並把後排的騎士與主教派出來！',
      steps: [
        {
          kind: 'move',
          from: { r: 6, c: 4 },
          to: { r: 4, c: 4 },
          caption: '第 1 步（e4）：把國王正前方的兵推進兩格！直接搶佔中心，同時替後排的主教和皇后打開斜線大門。',
          highlights: [
            { r: 3, c: 3, tone: 'zone' },
            { r: 3, c: 5, tone: 'zone' },
          ],
        },
        {
          kind: 'move',
          from: { r: 1, c: 4 },
          to: { r: 3, c: 4 },
          caption: '第 2 步（黑 e5）：黑方同樣推中兵，不讓白方獨佔中央。',
        },
        {
          kind: 'move',
          from: { r: 7, c: 6 },
          to: { r: 5, c: 5 },
          caption: '第 3 步（白 Nf3）：跳出右邊騎士！一步兩用：既發展出主力棋子，又直接攻擊黑方沒人保護的 e5 中兵。',
          threatLines: [{ from: { r: 5, c: 5 }, to: { r: 3, c: 4 } }],
        },
        {
          kind: 'move',
          from: { r: 0, c: 1 },
          to: { r: 2, c: 2 },
          caption: '第 4 步（黑 Nc6）：黑方跳出騎士穩穩保護住 e5 中兵。',
        },
        {
          kind: 'move',
          from: { r: 7, c: 5 },
          to: { r: 4, c: 2 },
          caption: '第 5 步（白 Bc4）：白主教沿斜線殺出，直指黑王身旁僅由國王單獨防守的 f7 弱點！這就是名滿天下的「義大利開局」！',
          threatLines: [{ from: { r: 4, c: 2 }, to: { r: 1, c: 5 } }],
          seal: { title: '義大利開局', subtitle: '直指 f7 弱點', tone: 'royal' },
        },
        {
          kind: 'move',
          from: { r: 0, c: 5 },
          to: { r: 3, c: 2 },
          caption: '第 6 步（黑 Bc5）：黑方也把主教開出來對峙。看看白方右翼現在已經完全清空，下一步就能直接執行「王車短易位」把國王送進安全堡壘！',
          highlights: [
            { r: 7, c: 4, tone: 'legal', label: '可易位' },
            { r: 7, c: 6, tone: 'win', label: '王位' },
          ],
        },
      ],
      practice: {
        mode: 'move',
        prompt: '輪到你演練：黑方剛跳騎士護住中兵，請把白方「右邊的主教（f1）」斜線派到左側 c4，瞄準黑王旁的 f7 弱點！',
        hint: '點選底排白王右邊那顆白格主教（f1），往左上方斜走三格到 c4（第 5 排左數第 3 格）。',
        wrongHint: '再找一下喔！把白王旁邊那顆「主教」往左上方走三格到 c4，就能形成義大利開局。',
        successText: '標準的義大利開局！中路、騎士、主教全部就位，下一手還能馬上把國王易位藏好！',
        pieces: CHESS_START.map((p) => {
          if (p.r === 6 && p.c === 4) return { ...p, r: 4, c: 4 };
          if (p.r === 1 && p.c === 4) return { ...p, r: 3, c: 4 };
          if (p.r === 7 && p.c === 6) return { ...p, r: 5, c: 5 };
          return { ...p };
        }),
        setupMove: {
          kind: 'move',
          from: { r: 0, c: 1 },
          to: { r: 2, c: 2 },
          caption: '黑方跳出騎士保護中兵（Nc6）',
        },
        expectedFrom: { r: 7, c: 5 },
        expectedTo: { r: 4, c: 2 },
      },
    },
    {
      id: 'ch-op-queens-gambit',
      category: 'openings',
      badge: '經典開局 02',
      title: '后翼棄兵：用邊兵動搖對手中心的穩健壓制',
      summary:
        '世界冠軍賽最常登場的開局！先推出皇后前方的 d4 兵（天生有皇后保護，超穩固），接著立刻推出 c4 兵從側面挑戰黑方中心，逼對手在讓出中心與苦苦防守之間做選擇。',
      keyTakeaway: '后翼棄兵的精髓不是白送一顆兵，而是用側翼的 c 兵去換掉對手最值錢的正中央 d 兵，全面掌控棋盤中心！',
      initialPieces: CHESS_START,
      initialCaption: '喜歡步步為營、穩紮穩打壓垮對手嗎？「后翼棄兵」是最具統治力的開局陣型。',
      steps: [
        {
          kind: 'move',
          from: { r: 6, c: 3 },
          to: { r: 4, c: 3 },
          caption: '第 1 步（白 d4）：推出皇后正前方的兵兩格。因為背後就有白皇后保護，這顆中兵非常安全！',
          highlights: [{ r: 4, c: 3, tone: 'zone', label: '皇后掩護' }],
        },
        {
          kind: 'move',
          from: { r: 1, c: 3 },
          to: { r: 3, c: 3 },
          caption: '第 2 步（黑 d5）：黑方推中兵正對面頂住，不讓白方隨便擴張。',
        },
        {
          kind: 'move',
          from: { r: 6, c: 2 },
          to: { r: 4, c: 2 },
          caption: '第 3 步（白 c4）：「后翼棄兵」登場！白方主動推 c 兵從側面撞擊黑方 d5 兵——如果黑方吃掉，白方就能輕鬆把中心全包並隨時吃回那顆兵！',
          threatLines: [{ from: { r: 4, c: 2 }, to: { r: 3, c: 3 } }],
          seal: { title: '后翼棄兵', subtitle: '側擊中心', tone: 'royal' },
        },
        {
          kind: 'move',
          from: { r: 1, c: 4 },
          to: { r: 2, c: 4 },
          caption: '第 4 步（黑 e6）：聰明的黑方通常不亂吃，而是推 e6 兵穩穩撐住 d5 中兵，保持中心陣線。',
        },
        {
          kind: 'move',
          from: { r: 7, c: 1 },
          to: { r: 5, c: 2 },
          caption: '第 5 步（白 Nc3）：白方順勢跳出左翼騎士，對準黑方 d5 中心繼續加壓，全軍步調高度一致！',
          highlights: [{ r: 3, c: 3, tone: 'capture', label: '持續施壓' }],
        },
      ],
      practice: {
        mode: 'move',
        prompt: '輪到你演練：雙方已經走完 d4 與 d5，請推出左側 c2 的白兵兩格到 c4，祭出經典的「后翼棄兵」！',
        hint: '點選 d4 白兵左斜後方的 c2 白兵，往前推兩格到 c4。',
        wrongHint: '這步還沒挑戰黑方中心喔！請將左數第 3 排的 c2 白兵直接往前推兩格到 c4。',
        successText: '帥氣！這步 c4 立刻把壓力丟給黑方，無論對方吃或不吃，白方都能牢牢握住中心主動權！',
        pieces: CHESS_START.map((p) =>
          p.r === 6 && p.c === 3 ? { ...p, r: 4, c: 3 } : { ...p }
        ),
        setupMove: {
          kind: 'move',
          from: { r: 1, c: 3 },
          to: { r: 3, c: 3 },
          caption: '黑方推出中兵頂住（d5）',
        },
        expectedFrom: { r: 6, c: 2 },
        expectedTo: { r: 4, c: 2 },
      },
    },
  ],
};
