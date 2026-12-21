import type { DemoHighlight, DemoPiece } from './academyFullTypes';
import type { GameType } from '../types';

export interface GuidedAction {
  kind: 'move' | 'place' | 'flip';
  from?: { r: number; c: number };
  to: { r: number; c: number };
  /** Pieces removed by capture (e.g. checkers jump, go capture) */
  remove?: { r: number; c: number }[];
  /** Othello discs flipped to the actor's side */
  flipToSide?: { r: number; c: number; side: 'black' | 'white' }[];
  /** Piece placed when kind === 'place' */
  placePiece?: { label: string; side: 'red' | 'black' | 'white' };
  /** Piece revealed when kind === 'flip' */
  reveal?: { label: string; side: 'red' | 'black' };
  /** Optional promotion on arrival (Shogi / Chess / Checkers) */
  promoteTo?: {
    label?: string;
    chessType?: DemoPiece['chessType'];
    promoted?: boolean;
    king?: boolean;
  };
  isCapture?: boolean;
}

export interface GuidedTurn {
  turnNumber: number;
  /** Short skill milestone title shown in the coaching checklist */
  skillTitle: string;
  /** Conversational teacher prompt BEFORE the student acts */
  teacherPrompt: string;
  /** Why this move matters (1 crisp sentence) */
  whyItMatters: string;
  /** Exact legal move/placement/flip the student executes */
  playerAction: GuidedAction;
  /** Helpful gentle nudge if student clicks wrong spot */
  gentleNudge: string;
  /** Teacher praise right AFTER the student executes the move */
  afterPlayerPraise: string;
  /** Optional opponent legal reply (omitted on final winning turn) */
  opponentReply?: {
    action: GuidedAction;
    narration: string;
  };
  /** Visual callouts shown right after player action (e.g. check ring / win beam) */
  afterCheckRings?: { r: number; c: number; label?: string }[];
  afterThreatLines?: { from: { r: number; c: number }; to: { r: number; c: number } }[];
  afterWinLine?: { r: number; c: number }[];
  /** Optional highlights shown while guiding the player on this turn */
  guideHighlights?: DemoHighlight[];
}

export interface GameGuidedPlaythrough {
  gameType: GameType;
  lessonTitle: string;
  lessonSubtitle: string;
  /** 3 ultra-simple orientation cards shown before starting */
  orientation: {
    whoAmI: string;
    howTurnsWork: string;
    howToWin: string;
  };
  /** Optional deterministic initial deck for Dark Chess (other games pull directly from real engines) */
  customInitialPieces?: DemoPiece[];
  turns: GuidedTurn[];
  victorySeal: string;
  graduationHeadline: string;
  graduationSummary: string;
}

/** Deterministic 32-tile face-down deck for Dark Chess guided teaching game */
function buildGuidedDarkChessDeck(): DemoPiece[] {
  const layout: { label: string; side: 'red' | 'black' }[] = [
    // Row 0
    { label: '仕', side: 'red' },
    { label: '象', side: 'black' },
    { label: '兵', side: 'red' },
    { label: '卒', side: 'black' },
    { label: '相', side: 'red' },
    { label: '車', side: 'black' },
    { label: '兵', side: 'red' },
    { label: '砲', side: 'black' },
    // Row 1: (1,0)=紅炮, (1,1)=暗子炮架, (1,2)=紅俥, (1,3)=黑馬, ...
    { label: '炮', side: 'red' },
    { label: '卒', side: 'black' },
    { label: '俥', side: 'red' },
    { label: '馬', side: 'black' },
    { label: '帥', side: 'red' },
    { label: '士', side: 'black' },
    { label: '傌', side: 'red' },
    { label: '卒', side: 'black' },
    // Row 2: (2,3)=黑將, (2,4)=紅兵
    { label: '兵', side: 'red' },
    { label: '車', side: 'black' },
    { label: '相', side: 'red' },
    { label: '將', side: 'black' },
    { label: '兵', side: 'red' },
    { label: '象', side: 'black' },
    { label: '炮', side: 'red' },
    { label: '卒', side: 'black' },
    // Row 3
    { label: '仕', side: 'red' },
    { label: '馬', side: 'black' },
    { label: '俥', side: 'red' },
    { label: '士', side: 'black' },
    { label: '傌', side: 'red' },
    { label: '砲', side: 'black' },
    { label: '兵', side: 'red' },
    { label: '卒', side: 'black' },
  ];
  return layout.map((item, idx) => ({
    id: `gdc-${Math.floor(idx / 8)}-${idx % 8}`,
    r: Math.floor(idx / 8),
    c: idx % 8,
    label: item.label,
    side: item.side,
    hidden: true,
  }));
}

export const GUIDED_PLAYTHROUGHS: Record<GameType, GameGuidedPlaythrough> = {
  xiangqi: {
    gameType: 'xiangqi',
    lessonTitle: '老師帶下第一盤：《橘中秘》經典「順炮五步・重炮絕殺」！',
    lessonSubtitle: '從標準 32 子完整開局出發，5 回合體驗正規「當頭炮 → 跳正馬 → 隔兵打卒將軍 → 巡河炮 → 重炮絕殺」實戰！',
    orientation: {
      whoAmI: '你是下方「紅方」，紅方先走！',
      howTurnsWork: '紅走 1 步 → 黑走 1 步，輪流攻防。',
      howToWin: '把上方「黑將」逼到無路可逃、無子可擋（將死）立刻獲勝！',
    },
    turns: [
      {
        turnNumber: 1,
        skillTitle: '標準開局：「當頭炮」（炮走直線）',
        teacherPrompt: '第 1 回合！點右邊亮金框的「紅炮」，平放到正中央的綠點，擺出象棋最經典的第一手「當頭炮」！',
        whyItMatters: '炮不吃子時可以像車一樣走直線。擺在正中央叫「當頭炮」，第一時間就直指黑方中路核心！',
        playerAction: { kind: 'move', from: { r: 7, c: 7 }, to: { r: 7, c: 4 } },
        gentleNudge: '先點下方右側亮金框的「炮」，再點橫排正中央的綠點！',
        afterPlayerPraise: '標準第一手「當頭炮」！看黑方如何應對——',
        opponentReply: {
          action: { kind: 'move', from: { r: 2, c: 7 }, to: { r: 2, c: 4 } },
          narration: '黑方也把黑砲平到中路跟我們對攻！雙方擺出象棋古譜最經典的「順炮」開局！',
        },
      },
      {
        turnNumber: 2,
        skillTitle: '跳出「正馬」（走日字護兵＋幫車開路）',
        teacherPrompt: '第 2 回合！點右下角亮金框的「紅傌」，往上跳一個「日字」到綠點！',
        whyItMatters: '馬走日字！跳到這裡既能保護自己的中兵不被黑砲吃掉，又順手幫右邊最強大車打開出路！',
        playerAction: { kind: 'move', from: { r: 9, c: 7 }, to: { r: 7, c: 6 } },
        gentleNudge: '點底線右側亮金框的「傌」，再點斜上方綠點跳過去！',
        afterPlayerPraise: '非常紮實！攻守兼備的「跳正馬」是每個高手必走的好棋！',
        opponentReply: {
          action: { kind: 'move', from: { r: 0, c: 8 }, to: { r: 1, c: 8 } },
          narration: '黑方急著先出右邊「橫車」，卻犯了新手大忌——忘了先跳馬保護中卒！我們的中炮可以立刻懲罰它！',
        },
      },
      {
        turnNumber: 3,
        skillTitle: '中炮「隔山打牛」吃中卒・直接喊將軍！',
        teacherPrompt: '抓住破綻！點中路的「紅炮」，隔著自己的「紅兵」當炮架，直接點紅框吃掉沒人保護的「黑卒」並將軍！',
        whyItMatters: '炮吃子一定要中間隔剛好 1 顆棋（炮架）。這步吃完黑卒落地後，還會隔著黑方自己的黑砲直接「將軍」黑將！',
        playerAction: { kind: 'move', from: { r: 7, c: 4 }, to: { r: 3, c: 4 }, isCapture: true },
        gentleNudge: '點中路的「紅炮」，再直接點正上方紅框圈住的「黑卒」吃掉它！',
        afterPlayerPraise: '漂亮一擊・將軍！！紅炮不只白吃一顆中卒，落地還立刻借黑方中砲作炮架叫將，逼黑方一定要先救駕！',
        guideHighlights: [{ r: 6, c: 4, tone: 'zone', label: '紅兵炮架' }],
        afterCheckRings: [{ r: 0, c: 4, label: '將軍!' }],
        afterThreatLines: [{ from: { r: 3, c: 4 }, to: { r: 0, c: 4 } }],
        opponentReply: {
          action: { kind: 'move', from: { r: 2, c: 4 }, to: { r: 2, c: 3 } },
          narration: '被將軍必須先解圍！黑方只好把中路「黑砲」往左閃開撤掉炮架——結果中路門戶大開了！',
        },
      },
      {
        turnNumber: 4,
        skillTitle: '左炮前進成「巡河炮」，瞄準中路組雙炮',
        teacherPrompt: '第 4 回合！點左邊亮金框的「紅炮」，往前直進 2 格到河沿的綠點，準備下一手平到中路跟前炮聯手！',
        whyItMatters: '象棋最講究棋子配合！把第二門炮推上河沿，下一手只要平到中線就能跟前炮排成無解的「重炮」殺陣！',
        playerAction: { kind: 'move', from: { r: 7, c: 1 }, to: { r: 5, c: 1 } },
        gentleNudge: '點左側的「紅炮」，再點正前方兩格（河沿）的綠點！',
        afterPlayerPraise: '好棋！巡河炮已經就位，中路雙炮殺機只差最後一步！',
        opponentReply: {
          action: { kind: 'move', from: { r: 1, c: 8 }, to: { r: 1, c: 3 } },
          narration: '黑方照原計畫把橫車平出來佔肋道，完全沒察覺中路「重炮絕殺」的致命威脅！',
        },
      },
      {
        turnNumber: 5,
        skillTitle: '親手下出經典「重炮絕殺」獲勝！',
        teacherPrompt: '致勝一擊！點剛升上來的左「紅炮」，直接向右平到正中央綠點，與前炮排成一直線——「重炮絕殺」！',
        whyItMatters: '後炮隔前炮直接將軍黑將！黑將左右被自家黑士卡死、往前走依然挨砲打；若用任何棋子墊在前面，又會立刻變成前炮的炮架——完全無解！',
        playerAction: { kind: 'move', from: { r: 5, c: 1 }, to: { r: 5, c: 4 } },
        gentleNudge: '點左側河沿的「紅炮」，往右橫移到中線綠點與前炮排成一列！',
        afterPlayerPraise: '重炮絕殺獲勝！！前炮作架、後炮轟將，墊也墊不住、逃也逃不掉——你親手用象棋最經典的實戰殺法贏下第一盤了！',
        guideHighlights: [{ r: 3, c: 4, tone: 'zone', label: '前炮作架' }],
        afterCheckRings: [{ r: 0, c: 4, label: '絕殺!' }],
        afterThreatLines: [{ from: { r: 5, c: 4 }, to: { r: 0, c: 4 } }],
      },
    ],
    victorySeal: '重炮絕殺',
    graduationHeadline: '恭喜！你已親手用正規開局與「重炮絕殺」贏下第一盤象棋！',
    graduationSummary:
      '剛才 5 個回合每一步都是正統象棋實戰：當頭炮、跳正馬護兵、懲罰對手忘護中卒隔山打牛叫將、巡河炮策應，最後以雙炮重疊的「重炮絕殺」完美收官！',
  },

  chess: {
    gameType: 'chess',
    lessonTitle: '老師帶下第一盤：四回合經典「學者將殺」！',
    lessonSubtitle: '從標準 32 子完整開局出發，4 回合學會推兵開路、主教斜線、皇后聯手，親手完成人生第一次 Checkmate！',
    orientation: {
      whoAmI: '你是下方「白方」，白方永遠先走！',
      howTurnsWork: '白走 1 步 → 黑走 1 步，輪流進攻與防守。',
      howToWin: '攻擊「黑王」讓他逃不掉、擋不住、吃不掉（將殺 Checkmate）即獲勝！',
    },
    turns: [
      {
        turnNumber: 1,
        skillTitle: '第一步推中兵走 2 格（替主力開門）',
        teacherPrompt: '第 1 回合！點白國王正前方亮金框的「白兵」，往前走 2 格到正中央綠點！',
        whyItMatters: '西洋棋的兵在初始起點的第一步可以選擇走 2 格！這樣能搶佔中央，並立刻幫後方的皇后與主教打開斜線大門！',
        playerAction: { kind: 'move', from: { r: 6, c: 4 }, to: { r: 4, c: 4 } },
        gentleNudge: '點國王正前方亮金框的白兵 (e2)，再點正前方兩格的綠點 (e4)！',
        afterPlayerPraise: '最標準的西洋棋第一手（e4）！現在白皇后跟白主教的路都暢通了！',
        opponentReply: {
          action: { kind: 'move', from: { r: 1, c: 4 }, to: { r: 3, c: 4 } },
          narration: '輪到黑方：黑方也把中心黑兵往前推 2 格跟我們對峙。',
        },
      },
      {
        turnNumber: 2,
        skillTitle: '出動「主教」沿斜線瞄準黑王弱點',
        teacherPrompt: '第 2 回合！點底線亮金框的「白主教」，沿大斜線移到左側綠點，直接瞄準黑王身旁的黑兵！',
        whyItMatters: '主教專走斜線。這一步不只搶先開發主力，還精準鎖定黑王旁防守最弱的 f7 格子！',
        playerAction: { kind: 'move', from: { r: 7, c: 5 }, to: { r: 4, c: 2 } },
        gentleNudge: '點底線右邊亮金框的「白主教 ♗」，再點斜線左方的綠點！',
        afterPlayerPraise: '很準！你已經用白主教拉出一道瞄準敵王咽喉的斜線瞄準鏡！',
        opponentReply: {
          action: { kind: 'move', from: { r: 0, c: 1 }, to: { r: 2, c: 2 } },
          narration: '黑方跳出「黑騎士」走 L 字（騎士是唯一能跳過別人的棋子），想保護中路。',
        },
      },
      {
        turnNumber: 3,
        skillTitle: '出動最強「皇后」聯手雙重包夾',
        teacherPrompt: '第 3 回合！點底線亮金框的「白皇后」，斜衝到右側邊線的綠點！',
        whyItMatters: '皇后結合城堡與主教，直線斜線都能長驅直入！現在皇后＋主教兩隻聯手瞄準 f7 黑兵！',
        playerAction: { kind: 'move', from: { r: 7, c: 3 }, to: { r: 3, c: 7 } },
        gentleNudge: '點白國王左邊亮金框的「白皇后 ♕」，再點右邊的綠點衝出去！',
        afterPlayerPraise: '攻勢成型！白皇后與白主教同時盯住 f7 黑兵，只差臨門一腳！',
        opponentReply: {
          action: { kind: 'move', from: { r: 0, c: 6 }, to: { r: 2, c: 5 } },
          narration: '黑方跳出右邊騎士想趕走我們的皇后，卻完全沒守住 f7 咽喉——機會來了！',
        },
      },
      {
        turnNumber: 4,
        skillTitle: '皇后貼臉吃兵，親手完成將殺 Checkmate！',
        teacherPrompt: '致勝一擊！點右邊的「白皇后」，斜線直衝吃掉紅框裡的「黑兵」貼臉將軍黑王！',
        whyItMatters: '白皇后背後有白主教遠程守護，所以黑王不敢吃掉皇后，四周又全被自家棋子堵死——這就是「將殺獲勝」！',
        playerAction: { kind: 'move', from: { r: 3, c: 7 }, to: { r: 1, c: 5 }, isCapture: true },
        gentleNudge: '點右側的「白皇后 ♕」，再點擊黑王斜下方紅框圈住的黑兵，直接吃掉將殺！',
        afterPlayerPraise: 'Checkmate 將殺獲勝！！黑王吃不得（有白主教護駕）又無路可逃——你剛才親手完成西洋棋最經典的四回合「學者將殺」！',
        afterCheckRings: [{ r: 0, c: 4, label: '將殺!' }],
        afterThreatLines: [
          { from: { r: 4, c: 2 }, to: { r: 1, c: 5 } },
          { from: { r: 1, c: 5 }, to: { r: 0, c: 4 } },
        ],
      },
    ],
    victorySeal: '將殺獲勝',
    graduationHeadline: '恭喜！你已親手完成人生第一次西洋棋將殺（Checkmate）！',
    graduationSummary:
      '短短 4 個回合，你已經學會了：白兵第一步走 2 格開路、主教走斜線、皇后八方進攻、協同保護吃子，以及「吃不得、逃不掉」的真正將殺！',
  },

  shogi: {
    gameType: 'shogi',
    lessonTitle: '老師帶下第一盤：推步開路 → 飛車突擊升變「龍王」！',
    lessonSubtitle: '從標準 40 子將棋開局起手，5 回合體驗「尖端分敵我 → 推步開道 → 吃子收持駒 → 進入敵陣翻面升變」！',
    orientation: {
      whoAmI: '尖端朝上的下方 20 顆棋子都是你的，你先走！',
      howTurnsWork: '雙方輪流走 1 步（或把吃來的敵子空降打回盤面）。',
      howToWin: '把對方最頂排的「王將」將死（詰み）就獲勝！',
    },
    turns: [
      {
        turnNumber: 1,
        skillTitle: '推動「飛車」前方的步兵開路',
        teacherPrompt: '第 1 回合！點飛車正前方亮金框的「步」，往前推進 1 格到綠點！',
        whyItMatters: '將棋最怕王牌「飛車」被自家步兵擋在後面！開局先把飛車前面的步兵往敵陣推進，就能替飛車開闢戰道。',
        playerAction: { kind: 'move', from: { r: 6, c: 7 }, to: { r: 5, c: 7 } },
        gentleNudge: '點右邊數來第二列亮金框的「步」，往前走 1 格到綠點！',
        afterPlayerPraise: '第一步超標準！這叫「飛車先步」，開始幫主力開路！',
        opponentReply: {
          action: { kind: 'move', from: { r: 2, c: 1 }, to: { r: 3, c: 1 } },
          narration: '輪到後手（尖端朝下）：對手也推動自己「飛車」前方的步兵對攻，這叫經典「相掛かり」開局！',
        },
      },
      {
        turnNumber: 2,
        skillTitle: '步兵繼續推進、搶奪前線主導權',
        teacherPrompt: '第 2 回合！繼續點同一顆「步」，再往前邁進 1 格！',
        whyItMatters: '將棋的步兵每次往前走 1 格，目標是逼近對方步兵發起「換步」打開整條直線！',
        playerAction: { kind: 'move', from: { r: 5, c: 7 }, to: { r: 4, c: 7 } },
        gentleNudge: '點剛往前走過的亮金框「步」，再往前推 1 格！',
        afterPlayerPraise: '氣勢十足！再一步就能跟敵方前線步兵正面交鋒！',
        opponentReply: {
          action: { kind: 'move', from: { r: 3, c: 1 }, to: { r: 4, c: 1 } },
          narration: '後手也繼續把飛車前方的步兵往前推，雙方同步搶攻！',
        },
      },
      {
        turnNumber: 3,
        skillTitle: '主動交換步兵、徹底打通飛車通道',
        teacherPrompt: '第 3 回合！把「步」再往前推 1 格頂到敵步臉前，逼對手吃掉它！',
        whyItMatters: '這不是送子！對手一吃我們，我們的王牌「飛車」就能立刻直衝過去吃回來，順便把敵步收進持駒袋！',
        playerAction: { kind: 'move', from: { r: 4, c: 7 }, to: { r: 3, c: 7 } },
        gentleNudge: '把這顆亮金框的「步」往前推 1 格到綠點！',
        afterPlayerPraise: '漂亮交換！看對手怎麼回應——',
        opponentReply: {
          action: { kind: 'move', from: { r: 2, c: 7 }, to: { r: 3, c: 7 }, isCapture: true },
          narration: '後手步兵往前吃掉了我方步兵！但現在整條直線已經完全暢通無阻了！',
        },
      },
      {
        turnNumber: 4,
        skillTitle: '王牌「飛車」直衝吃子、收服敵方持駒！',
        teacherPrompt: '第 4 回合！點後面亮金框的「飛」，沿直線一舉衝上去吃掉紅框的敵方步兵！',
        whyItMatters: '飛車能沿著上下左右直線一路直衝到底！吃掉這顆敵步後，它會變成你的「持駒」隨時能空降回戰場！',
        playerAction: { kind: 'move', from: { r: 7, c: 7 }, to: { r: 3, c: 7 }, isCapture: true },
        gentleNudge: '點右後方的「飛」，直直往正上方點擊紅框圈住的敵方「步」！',
        afterPlayerPraise: '爽快！飛車衝上敵陣大門口，還順手把敵方步兵收編成了你的持駒！',
        opponentReply: {
          action: { kind: 'move', from: { r: 4, c: 1 }, to: { r: 5, c: 1 } },
          narration: '後手只顧著在左側進攻、忘了提金守住右翼入口，我們的飛車可以長驅直入「敵陣」升變了！',
        },
      },
      {
        turnNumber: 5,
        skillTitle: '飛車闖入敵陣（前 3 排），華麗升變「龍王」！',
        teacherPrompt: '重頭戲來了！點「飛」再往前踏進紅底「敵陣（最上 3 排）」的綠點，體驗將棋最酷的翻面升變！',
        whyItMatters: '只要棋子進入最上方 3 排敵陣，就能翻面成紅字「升變」！飛車升變成「龍」後，除了無限直線還能多走斜角 1 格，威力無雙！',
        playerAction: {
          kind: 'move',
          from: { r: 3, c: 7 },
          to: { r: 2, c: 7 },
          promoteTo: { label: '龍', promoted: true },
        },
        gentleNudge: '點「飛」，往前走 1 格進到紅底區（敵陣第 3 排）綠點立刻升變！',
        afterPlayerPraise: '華麗成龍！！你的飛車成功闖進敵陣升變成最強「龍王」，下一步就能直接橫掃敵方後排直取「王將」獲勝！',
      },
    ],
    victorySeal: '飛車成龍',
    graduationHeadline: '恭喜！你已經完全掌握日本將棋的開局、吃子與升變！',
    graduationSummary:
      '剛才 5 個回合你親手操作了將棋最核心的四大精髓：看尖端分敵我、推步替飛車開路、吃子收編持駒，以及闖入敵陣前三排翻面升變成最強「龍王」！',
  },

  'dark-chess': {
    gameType: 'dark-chess',
    lessonTitle: '老師帶下第一盤：從 32 格全蓋開局 → 炮轟黑將！',
    lessonSubtitle: '4 回合親手體驗「翻暗子定紅黑 → 大吃小 → 翻出奇兵紅炮 → 隔暗子遠距轟殺最大黑將」！',
    orientation: {
      whoAmI: '開局 32 顆全蓋著，你翻開第一顆的顏色就是你的軍隊！',
      howTurnsWork: '每回合任選：翻開 1 顆暗子，或移動／吃子 1 步。',
      howToWin: '把對方 16 顆棋子全部吃光（或困到無路可走）就贏！',
    },
    customInitialPieces: buildGuidedDarkChessDeck(),
    turns: [
      {
        turnNumber: 1,
        skillTitle: '翻開第一顆暗子、決定紅黑陣營',
        teacherPrompt: '第 1 回合！開局全盤都是蓋住的暗子。點擊亮綠點的這格，翻開你的第一顆棋子！',
        whyItMatters: '暗棋的第一步一定是翻暗子！翻到紅字，你這盤就執紅軍；翻到黑字就執黑軍。',
        playerAction: {
          kind: 'flip',
          to: { r: 1, c: 2 },
          reveal: { label: '俥', side: 'red' },
        },
        gentleNudge: '點擊第二排左數第三格亮綠點的蓋著棋子，把它翻開！',
        afterPlayerPraise: '太好了！你翻出「紅俥」（階級 4），所以這盤你執「紅軍」！',
        opponentReply: {
          action: {
            kind: 'flip',
            to: { r: 1, c: 3 },
            reveal: { label: '馬', side: 'black' },
          },
          narration: '輪到對手電腦翻子：它剛好在你右邊翻出一顆「黑馬」（階級 3）！',
        },
      },
      {
        turnNumber: 2,
        skillTitle: '遵守「大吃小」，紅俥一刀吃掉黑馬！',
        teacherPrompt: '好機會！記住大小順序「帥＞仕＞相＞俥＞傌＞炮＞兵」。我們的紅俥(4)比黑馬(3)大，點紅俥再點右邊黑馬把它吃掉！',
        whyItMatters: '在暗棋裡所有棋子都上下左右走 1 格，只要階級大於或等於相鄰敵子，就能直接吃掉它！',
        playerAction: { kind: 'move', from: { r: 1, c: 2 }, to: { r: 1, c: 3 }, isCapture: true },
        gentleNudge: '先點你的「紅俥」，再點右邊紅框裡的「黑馬」吃掉它！',
        afterPlayerPraise: '乾淨俐落！大吃小成功拿下第一顆戰利品！',
        opponentReply: {
          action: {
            kind: 'flip',
            to: { r: 2, c: 3 },
            reveal: { label: '將', side: 'black' },
          },
          narration: '小心！對手在紅俥正下方翻出了全場最大的「黑將」（階級 7）！',
        },
      },
      {
        turnNumber: 3,
        skillTitle: '翻出遠程王牌「紅炮」準備反殺！',
        teacherPrompt: '紅俥打不過最大的黑將！我們先點左邊亮綠點的暗子，翻出暗藏的王牌援軍！',
        whyItMatters: '面對敵方大子時，如果旁邊打不過，趕快翻找自己的「炮」或「兵」來反制是最聰明的策略！',
        playerAction: {
          kind: 'flip',
          to: { r: 1, c: 0 },
          reveal: { label: '炮', side: 'red' },
        },
        gentleNudge: '點擊第二排最左邊亮綠點的暗子把它翻開！',
        afterPlayerPraise: '神救援！翻出「紅炮」了！注意看紅炮右邊有一顆暗子剛好可以當炮架！',
        opponentReply: {
          action: { kind: 'move', from: { r: 2, c: 3 }, to: { r: 1, c: 3 }, isCapture: true },
          narration: '黑將貪心往上吃掉了我們的紅俥——結果正好走到我們「紅炮」的射擊直線上！',
        },
      },
      {
        turnNumber: 4,
        skillTitle: '紅炮「隔暗子跳吃」一發轟殺最大黑將！',
        teacherPrompt: '反殺時刻！點最左邊的「紅炮」，隔著旁邊那顆蓋住的暗子（炮架），直接點紅框把最大的「黑將」轟掉！',
        whyItMatters: '暗棋的「炮」不管對方階級多大（連最大黑將也一樣），只要同一排隔剛好 1 顆明子或暗子就能遠距秒殺！',
        playerAction: { kind: 'move', from: { r: 1, c: 0 }, to: { r: 1, c: 3 }, isCapture: true },
        gentleNudge: '點第二排最左邊的「紅炮」，再直接點右邊紅框圈起來的「黑將」！',
        afterPlayerPraise: '轟殺成功！！全場最大的黑將就這樣被你用紅炮隔暗子秒殺了！繼續吃光敵軍就能輕鬆獲勝！',
        guideHighlights: [{ r: 1, c: 1, tone: 'zone', label: '暗子炮架' }],
      },
    ],
    victorySeal: '炮轟敵將',
    graduationHeadline: '恭喜！你已經完全摸透台灣暗棋的核心玩法了！',
    graduationSummary:
      '短短 4 個回合你學會了：翻暗子定紅黑、階級大小「大吃小」、危機時翻子找援軍，以及暗棋最爽快的「炮隔暗子轟殺最大黑將」！',
  },

  checkers: {
    gameType: 'checkers',
    lessonTitle: '老師帶下第一盤：斜走開局 → 強制跳吃 → 反手斬殺！',
    lessonSubtitle: '從標準 24 子跳棋開局出發，4 回合學會深色斜格移動、有吃必吃鐵則，以及如何避免被反吃並反將一軍！',
    orientation: {
      whoAmI: '你是下方 12 顆「白棋」，白棋先走！',
      howTurnsWork: '全部只走深色斜格；有跳吃機會時「強制一定要吃」！',
      howToWin: '把對方 12 顆黑棋全吃光（或困到無路可走）就獲勝！',
    },
    turns: [
      {
        turnNumber: 1,
        skillTitle: '開局第一步：前排白棋斜向前走 1 格',
        teacherPrompt: '第 1 回合！跳棋只能走「深色格子」且還沒加冕王棋前只能往前斜走。點亮金框的白棋，斜移到右前方的綠點！',
        whyItMatters: '把棋子往棋盤中央推進，能控制更多斜線空間，進可攻、退有隊友保護！',
        playerAction: { kind: 'move', from: { r: 5, c: 2 }, to: { r: 4, c: 3 } },
        gentleNudge: '點最前排亮金框的白棋，再點它右上方深色格的綠點！',
        afterPlayerPraise: '很好！記住跳棋永遠只走在深色斜格上。',
        opponentReply: {
          action: { kind: 'move', from: { r: 2, c: 5 }, to: { r: 3, c: 4 } },
          narration: '黑棋斜走到我們右前方，而且它身後的格子空了出來——觸發「強制跳吃」了！',
        },
      },
      {
        turnNumber: 2,
        skillTitle: '觸發「有吃必吃」：跨過敵棋直接跳吃！',
        teacherPrompt: '第 2 回合！黑棋停在我們斜前方且後面有空位！依跳棋鐵則「能吃就一定要吃」，點剛才那顆白棋，直接跳到紅框吃掉黑棋！',
        whyItMatters: '跳吃就是斜向跨過敵棋 1 格落在它正後方，被跨過的那顆敵棋會立刻被移除！',
        playerAction: {
          kind: 'move',
          from: { r: 4, c: 3 },
          to: { r: 2, c: 5 },
          remove: [{ r: 3, c: 4 }],
          isCapture: true,
        },
        gentleNudge: '點剛才移動的白棋，再點黑棋右後方紅框標記的空深色格跳過去！',
        afterPlayerPraise: '漂亮跳吃！你剛跨過敵棋直接把它清出場了！不過要小心對手也可能反吃回來——',
        opponentReply: {
          action: {
            kind: 'move',
            from: { r: 1, c: 6 },
            to: { r: 3, c: 4 },
            remove: [{ r: 2, c: 5 }],
            isCapture: true,
          },
          narration: '果然！黑棋後排立刻依「有吃必吃」反跳回來吃掉我們的白棋，雙方 1 換 1！',
        },
      },
      {
        turnNumber: 3,
        skillTitle: '善用「有吃必吃」：後排保護發動強制兌子！',
        teacherPrompt: '學一招跳棋基本功！點右翼亮金框的白棋往前推到綠點——背後留著隊友保護，逼進犯的黑棋強制交換！',
        whyItMatters: '跳棋裡單兵衝太前面容易被白吃，隨時留隊友在斜後方保護，就能利用「有吃必吃」穩穩清掉入侵的敵棋並搶佔中央！',
        playerAction: { kind: 'move', from: { r: 5, c: 6 }, to: { r: 4, c: 5 } },
        gentleNudge: '點右側最前排亮金框的白棋，往左前方斜走 1 格到綠點！',
        afterPlayerPraise: '走得很穩！背後有隊友撐腰，現在黑棋依法必須強制跳下來交換——',
        opponentReply: {
          action: {
            kind: 'move',
            from: { r: 3, c: 4 },
            to: { r: 5, c: 6 },
            remove: [{ r: 4, c: 5 }],
            isCapture: true,
          },
          narration: '黑棋別無選擇只能強制跳下來吃我們，結果正好落到我們後排隊友的跳吃射程裡！',
        },
      },
      {
        turnNumber: 4,
        skillTitle: '後排反手跳吃、清掉入侵黑棋穩佔中央！',
        teacherPrompt: '完成交換！點右下角保護著隊友的白棋，立刻跨過剛跳下來的黑棋，落到紅框把它吃掉！',
        whyItMatters: '透過「後排斜向保護＋強制跳吃」穩步推進，清掉敵軍並一路衝到最頂排加冕成前後皆可走的「♛ 王棋」，就能主宰全場！',
        playerAction: {
          kind: 'move',
          from: { r: 6, c: 7 },
          to: { r: 4, c: 5 },
          remove: [{ r: 5, c: 6 }],
          isCapture: true,
        },
        gentleNudge: '點右側倒數第二排亮金框的白棋，再點黑棋左後方紅框格跳過去吃掉它！',
        afterPlayerPraise: '乾淨俐落！清掉敵方前鋒又穩穩佔領中路，你已經掌握國際跳棋的核心節奏了！',
      },
    ],
    victorySeal: '穩佔中路',
    graduationHeadline: '恭喜！你已經完全學會國際跳棋的核心玩法與節奏！',
    graduationSummary:
      '剛才 4 個回合你親手操作了：只走深色斜格、強制跳吃規則、留意敵方反吃，以及利用「後排保護＋有吃必吃」清除入侵敵棋！記住衝到對方底排就能加冕王棋橫掃全場！',
  },

  othello: {
    gameType: 'othello',
    lessonTitle: '老師帶下第一盤：從中央四子開局 → 搶下永不翻色的「黃金角」！',
    lessonSubtitle: '4 回合親手體驗「夾擊翻色 → 佈局邊翼 → 誘敵踏入危險格 → 一舉搶下左上黃金角連翻 3 子」！',
    orientation: {
      whoAmI: '你是「黑方」，永遠由黑方先下！',
      howTurnsWork: '每步必須下在「能夾住敵子並翻色」的格子（無處可夾才 Pass）。',
      howToWin: '下滿全盤時，盤面上棋子「較多」的一方獲勝！',
    },
    turns: [
      {
        turnNumber: 1,
        skillTitle: '第一步夾擊翻面（體驗黑白棋基本走法）',
        teacherPrompt: '第 1 回合！開局中央固定放兩黑兩白。點擊上方亮綠點的格子，看看怎麼把白棋夾成黑色！',
        whyItMatters: '只要你的新棋與原本黑棋之間夾住敵方白棋，中間的白棋就會瞬間全部翻成黑色！',
        playerAction: {
          kind: 'place',
          to: { r: 2, c: 3 },
          placePiece: { label: '', side: 'black' },
          flipToSide: [{ r: 3, c: 3, side: 'black' }],
        },
        gentleNudge: '點擊中央白棋正上方亮起綠點的那一格！',
        afterPlayerPraise: '瞬間翻色！原本那顆白棋被上下兩顆黑棋夾住，立刻翻成你的黑色了！',
        opponentReply: {
          action: {
            kind: 'place',
            to: { r: 2, c: 2 },
            placePiece: { label: '', side: 'white' },
            flipToSide: [{ r: 3, c: 3, side: 'white' }],
          },
          narration: '輪到白方：白方斜線落子，把中間那顆黑棋又翻回白色了！黑白棋就是這樣來回翻轉！',
        },
      },
      {
        turnNumber: 2,
        skillTitle: '橫向反夾、往角落方向佈局',
        teacherPrompt: '第 2 回合！點擊白棋左邊亮綠點的格子，把剛才那顆白棋橫向夾翻成黑色！',
        whyItMatters: '黑白棋橫的、直的、斜的都能夾翻！這一步還能悄悄引誘白棋踏進左上角的危險陷阱格。',
        playerAction: {
          kind: 'place',
          to: { r: 2, c: 1 },
          placePiece: { label: '', side: 'black' },
          flipToSide: [{ r: 2, c: 2, side: 'black' }],
        },
        gentleNudge: '點擊左上白棋正左邊亮綠點的那格！',
        afterPlayerPraise: '漂亮橫夾！看白棋上不上當——',
        opponentReply: {
          action: {
            kind: 'place',
            to: { r: 1, c: 1 },
            placePiece: { label: '', side: 'white' },
            flipToSide: [{ r: 2, c: 2, side: 'white' }],
          },
          narration: '白棋犯了新手大忌！它踩進了左上角斜旁邊的「送角危險格 (1,1)」，把黃金角大門敞開給我們了！',
        },
      },
      {
        turnNumber: 3,
        skillTitle: '先在右下角鋪好斜線接應點',
        teacherPrompt: '第 3 回合！點右下亮綠點的格子夾翻白棋——這顆黑棋站穩後，整條從左上角貫穿下來的大斜線就能一次翻到底！',
        whyItMatters: '下黑白棋要學會「幫自己鋪斜線接應點」，搶角落的瞬間才能連翻一大排！',
        playerAction: {
          kind: 'place',
          to: { r: 5, c: 4 },
          placePiece: { label: '', side: 'black' },
          flipToSide: [{ r: 4, c: 4, side: 'black' }],
        },
        gentleNudge: '點擊右下方白棋正下方亮綠點的格子！',
        afterPlayerPraise: '完美接應！整條大斜線現在尾端已經有黑棋坐鎮了！',
        opponentReply: {
          action: {
            kind: 'place',
            to: { r: 1, c: 3 },
            placePiece: { label: '', side: 'white' },
            flipToSide: [{ r: 2, c: 3, side: 'white' }],
          },
          narration: '白棋顧著翻上方棋子，左上角完全沒有防備——搶角時刻到了！',
        },
      },
      {
        turnNumber: 4,
        skillTitle: '搶下永不翻色的「黃金角」，一子連翻三白！',
        teacherPrompt: '黃金時刻！點擊最左上角 (0,0) 紅框格，搶下整盤永遠不會被翻色的無敵角落，順便沿大斜線一口氣翻掉 3 顆白棋！',
        whyItMatters: '四個角落因為沒有兩側空間，永遠不可能被對手夾住翻色！誰先搶到角落，就掌握了整盤勝負的鑰匙！',
        playerAction: {
          kind: 'place',
          to: { r: 0, c: 0 },
          placePiece: { label: '', side: 'black' },
          flipToSide: [
            { r: 1, c: 1, side: 'black' },
            { r: 2, c: 2, side: 'black' },
            { r: 3, c: 3, side: 'black' },
          ],
          isCapture: true,
        },
        gentleNudge: '直接點擊最左上角紅框圈起來的角落格子！',
        afterPlayerPraise: '霸氣奪角、一子連翻三顆！！這顆左上黃金角整盤都穩如泰山，你已經完全掌握黑白棋必勝心法了！',
      },
    ],
    victorySeal: '奪角勝勢',
    graduationHeadline: '恭喜！你已經完全學會黑白棋玩法與必勝奪角秘訣！',
    graduationSummary:
      '剛才 4 個回合你學會了：中央四子開局、橫直斜夾擊翻色、千萬別亂下角落斜旁邊的危險格，以及搶下「黃金角」奠定終局子數優勢！',
  },

  go: {
    gameType: 'go',
    lessonTitle: '老師帶下第一盤：佔金角 → 圍氣叫吃 → 親手「提子」圈地盤！',
    lessonSubtitle: '從 13×13 空白圍棋盤出發，5 回合徹底搞懂「下交叉點、氣、叫吃、提子吃子、圍地獲勝」！',
    orientation: {
      whoAmI: '你是「黑方」，黑方先下，棋子放在線與線的「交叉點」上！',
      howTurnsWork: '黑下 1 顆 → 白下 1 顆，放下去後不再移動，直到沒氣被提走。',
      howToWin: '終局時誰圍住的「領地空點＋活子」合計較多就贏！',
    },
    turns: [
      {
        turnNumber: 1,
        skillTitle: '開局第一手：搶佔左上「金角星位」',
        teacherPrompt: '第 1 回合！圍棋開局整張棋盤全空。點擊左上角黑點「星位」綠點落下你的第一顆黑子！',
        whyItMatters: '口訣「金角、銀邊、草肚皮」：角落只需要兩邊圍牆就能輕鬆圍出大領地，所以開局都先佔四角！',
        playerAction: { kind: 'place', to: { r: 3, c: 3 }, placePiece: { label: '', side: 'black' } },
        gentleNudge: '點擊左上角那個帶綠點的星位交叉點！',
        afterPlayerPraise: '完美第一手！記住圍棋棋子都是下在線與線相交的「交叉點」上。',
        opponentReply: {
          action: { kind: 'place', to: { r: 3, c: 4 }, placePiece: { label: '', side: 'white' } },
          narration: '白棋緊貼我們右邊靠上來挑釁！注意看這顆白子上下左右只剩 3 口氣（上、下、右）。',
        },
      },
      {
        turnNumber: 2,
        skillTitle: '堵住白棋第 1 口氣，開始包圍反擊',
        teacherPrompt: '第 2 回合！點白子正上方亮綠點的交叉點，先封死它往上的呼吸口（氣）！',
        whyItMatters: '每顆棋上下左右相鄰的空點叫做「氣」。把敵人的氣一口一口堵住，就能威脅吃掉它！',
        playerAction: { kind: 'place', to: { r: 2, c: 4 }, placePiece: { label: '', side: 'black' } },
        gentleNudge: '點擊那顆白子正上方亮綠點的交叉點！',
        afterPlayerPraise: '堵得好！這顆白子現在只剩 2 口氣了！',
        opponentReply: {
          action: { kind: 'place', to: { r: 9, c: 9 }, placePiece: { label: '', side: 'white' } },
          narration: '白棋跑去右下角搶地，放著左上這顆白子不管了！我們趁勝追擊！',
        },
      },
      {
        turnNumber: 3,
        skillTitle: '打出「叫吃（Atari）」：逼到只剩最後 1 口氣！',
        teacherPrompt: '第 3 回合！點白子正下方亮綠點的交叉點！這步下去白子就只剩最後 1 口氣，這叫「叫吃」！',
        whyItMatters: '只要敵棋剩最後 1 口氣，下一手就能把它從棋盤上整個拿走（提子）！',
        playerAction: { kind: 'place', to: { r: 4, c: 4 }, placePiece: { label: '', side: 'black' } },
        gentleNudge: '點擊白子正下方亮綠點的交叉點！',
        afterPlayerPraise: '叫吃成功！白子三面被黑子包死，只剩右邊最後 1 口呼吸口！',
        opponentReply: {
          action: { kind: 'place', to: { r: 9, c: 3 }, placePiece: { label: '', side: 'white' } },
          narration: '白棋放棄搶救、轉去左下角佔星位，現在輪到我們收割戰果！',
        },
      },
      {
        turnNumber: 4,
        skillTitle: '堵死最後一口氣，親手完成「提子」吃掉白棋！',
        teacherPrompt: '吃子時刻！點白子右邊紅框圈住的「最後一口氣」，看白棋氣盡消失被提走！',
        whyItMatters: '只要把敵棋的所有氣全部堵死，它就會立刻被提離棋盤，空出來的地方連同周圍全變成你的安全領地！',
        playerAction: {
          kind: 'place',
          to: { r: 3, c: 5 },
          placePiece: { label: '', side: 'black' },
          remove: [{ r: 3, c: 4 }],
          isCapture: true,
        },
        gentleNudge: '直接點擊白子正右方紅框標記的最後一口氣！',
        afterPlayerPraise: '提子成功！！白子因為沒有氣被直接提走了，整片左上角瞬間變成你的穩固金角地盤！',
        opponentReply: {
          action: { kind: 'place', to: { r: 3, c: 9 }, placePiece: { label: '', side: 'white' } },
          narration: '白棋搶佔右上角星位，現在整盤進入「比誰圍的地更大」階段！',
        },
      },
      {
        turnNumber: 5,
        skillTitle: '沿邊線「拆邊」擴張，實踐「金角銀邊」圍地！',
        teacherPrompt: '最後一步！點擊左側邊線亮綠點的交叉點「拆邊」，把剛拿下的左上角往左邊延伸圍成一大片穩固領地！',
        whyItMatters: '圍棋口訣「金角、銀邊、草肚皮」：佔穩角落後沿著邊線擴張領地效率最高，終局比誰圍的領地＋活子更多就贏！',
        playerAction: { kind: 'place', to: { r: 6, c: 3 }, placePiece: { label: '', side: 'black' } },
        gentleNudge: '點擊左上黑陣正下方邊線上亮綠點的交叉點！',
        afterPlayerPraise: '太棒了！你已經完整走過圍棋的佔金角、圍氣、叫吃、提子與銀邊圍地佈局，馬上就能跟機器人下完整對局！',
      },
    ],
    victorySeal: '提子圍地',
    graduationHeadline: '恭喜！你已經徹底看懂圍棋最核心的規則與贏法！',
    graduationSummary:
      '剛才 5 個回合你親手操作了：交叉點落子、先佔金角、什麼是「氣」、叫吃與提子吃掉白棋，以及沿邊線擴張圍出更大領地！',
  },

  gomoku: {
    gameType: 'gomoku',
    lessonTitle: '老師帶下第一盤：從空盤天元 → 先防後攻 → 五子連珠獲勝！',
    lessonSubtitle: '6 回合親手下完一整盤五子棋，學會搶佔天元、防堵對手、製造必勝「活四」，親手連成五子奪冠！',
    orientation: {
      whoAmI: '你是「黑方」，黑方先下，棋子下在線與線的「交叉點」上！',
      howTurnsWork: '黑下 1 顆 → 白下 1 顆，沒有吃子也不能移動。',
      howToWin: '橫、直、斜任一方向率先連成「5 顆同色棋子」當場獲勝！',
    },
    turns: [
      {
        turnNumber: 1,
        skillTitle: '開局第一步：穩佔正中央「天元」',
        teacherPrompt: '第 1 回合！五子棋開局全空，最聰明的第一手就是點擊正中央亮綠點的「天元」黑點！',
        whyItMatters: '下在正中央往上下左右與四斜角都有最寬廣的空間，最容易連成五子！',
        playerAction: { kind: 'place', to: { r: 7, c: 7 }, placePiece: { label: '', side: 'black' } },
        gentleNudge: '點擊棋盤正中央亮起綠點的那個黑點（天元）！',
        afterPlayerPraise: '標準開局！佔領天元就握有先手主動權！',
        opponentReply: {
          action: { kind: 'place', to: { r: 6, c: 6 }, placePiece: { label: '', side: 'white' } },
          narration: '白方貼在我們左上方落子，準備干擾我們。',
        },
      },
      {
        turnNumber: 2,
        skillTitle: '向右連結成「二連」，建立進攻方向',
        teacherPrompt: '第 2 回合！點天元右邊一格的綠點，把兩顆黑子橫向連起來！',
        whyItMatters: '下五子棋要讓自己的棋子緊密相連，別東一顆西一顆各自為戰！',
        playerAction: { kind: 'place', to: { r: 7, c: 8 }, placePiece: { label: '', side: 'black' } },
        gentleNudge: '點擊剛才黑子正右邊一格亮綠點的交叉點！',
        afterPlayerPraise: '兩子相連！橫向攻勢已經開始成形！',
        opponentReply: {
          action: { kind: 'place', to: { r: 6, c: 7 }, placePiece: { label: '', side: 'white' } },
          narration: '注意！白棋也在上面連成 2 顆橫排了，再放任它下去就會連成活三！',
        },
      },
      {
        turnNumber: 3,
        skillTitle: '養成「先防後攻」習慣：先擋白棋右端！',
        teacherPrompt: '第 3 回合！點白棋右邊的綠點先堵住它——同時這顆黑子還能跟我們下方的黑子上下連成一隊！',
        whyItMatters: '高手口訣「一子兩用」：一邊擋住對手連線，一邊順便強化自己的陣型！',
        playerAction: { kind: 'place', to: { r: 6, c: 8 }, placePiece: { label: '', side: 'black' } },
        gentleNudge: '點擊上方白棋正右邊亮綠點的交叉點！',
        afterPlayerPraise: '攻守兼備！既斷了白棋右路，又替自己多加了一條直排連線！',
        opponentReply: {
          action: { kind: 'place', to: { r: 8, c: 6 }, placePiece: { label: '', side: 'white' } },
          narration: '白棋被擋住後改跑去下方另起爐灶，忽略了我們橫排的威脅！',
        },
      },
      {
        turnNumber: 4,
        skillTitle: '發動攻勢：連出兩端皆空的「活三」！',
        teacherPrompt: '第 4 回合！點橫排左邊的綠點，一口氣湊成 3 顆連續黑子、左右兩邊都暢通無阻的「活三」！',
        whyItMatters: '兩端都沒被擋住的 3 顆連珠叫「活三」，對手要是沒察覺，下一步就必敗！',
        playerAction: { kind: 'place', to: { r: 7, c: 6 }, placePiece: { label: '', side: 'black' } },
        gentleNudge: '點擊天元正左邊亮綠點的交叉點，讓中間橫排連成 3 顆！',
        afterPlayerPraise: '活三成形！看看對手有沒有發現這條致命威脅——',
        opponentReply: {
          action: { kind: 'place', to: { r: 8, c: 7 }, placePiece: { label: '', side: 'white' } },
          narration: '白棋漏看我們的活三，只顧著連下面！必勝的「活四」來了！',
        },
      },
      {
        turnNumber: 5,
        skillTitle: '推出無敵必勝棋形：「活四」！',
        teacherPrompt: '第 5 回合！點橫排最右邊的綠點，把 3 顆延長成兩端都空的「活四」！',
        whyItMatters: '兩端都開放的 4 顆連珠叫「活四」——因為對手下一手最多只能堵一邊，另一邊我們必成五連，已經提前鎖定勝局！',
        playerAction: { kind: 'place', to: { r: 7, c: 9 }, placePiece: { label: '', side: 'black' } },
        gentleNudge: '點擊橫排 3 顆黑子最右邊亮綠點的交叉點！',
        afterPlayerPraise: '必勝活四！！白棋現在左右兩邊只能擋一邊，絕無生路！',
        opponentReply: {
          action: { kind: 'place', to: { r: 7, c: 10 }, placePiece: { label: '', side: 'white' } },
          narration: '白棋只能無奈堵住右邊，左邊的致勝第五子已經完全無人能擋！',
        },
      },
      {
        turnNumber: 6,
        skillTitle: '落下致勝第五子，五子連珠獲勝！',
        teacherPrompt: '最後一步奪冠！點擊橫排最左邊的紅框交點，親手連成五子一線贏得整盤勝利！',
        whyItMatters: '橫、直、斜任一方向只要先湊齊連續 5 顆同色棋子，立刻當場分出勝負！',
        playerAction: { kind: 'place', to: { r: 7, c: 5 }, placePiece: { label: '', side: 'black' }, isCapture: true },
        gentleNudge: '點擊橫排最左端紅框圈起的交叉點，立刻完成五連！',
        afterPlayerPraise: '五子連珠獲勝！！金光貫穿五顆黑子，你剛才親手從空盤一步步贏下人生第一盤五子棋！',
        afterWinLine: [
          { r: 7, c: 5 },
          { r: 7, c: 9 },
        ],
      },
    ],
    victorySeal: '五連獲勝',
    graduationHeadline: '恭喜！你已經親手贏下人生第一盤五子棋！',
    graduationSummary:
      '剛才 6 個回合你完整學會了：搶佔天元開局、一子兩用「先防後攻」、製造兩端開放的「活三」與必勝「活四」，並親手落下五子連珠！',
  },
};
