import type { ZeroBasisGameGuide } from './zeroBasisRulesTypes';

export const ZERO_BASIS_RULES_PART1: Record<
  'xiangqi' | 'dark-chess' | 'go' | 'chess',
  ZeroBasisGameGuide
> = {
  xiangqi: {
    gameType: 'xiangqi',
    gameName: '中國象棋',
    oneSentencePitch:
      '雙方各指揮 16 顆圓形漢字棋子隔河對戰，保護己方主帥「帥」，同時把敵方主帥「將」逼到無路可逃就算贏。',
    difficultyLabel: '入門適中・7 種棋子',
    estimatedMinutes: '約 3 分鐘讀懂',
    quickFacts: {
      whoMovesFirst: '下方「紅方」先走，接著紅、黑一人一步輪流行動',
      piecePlacement: '棋子全部放在「橫線與直線的交會十字點」上',
      howToWin: '讓對方「將（帥）」下一步一定會被吃掉且無法躲或擋，立刻獲勝',
    },
    chapters: [
      {
        id: 'goal',
        stepNumber: '第 1 課',
        shortTitle: '玩法與目標',
        title: '這盤棋在玩什麼？怎樣才算贏？',
        lead: '就算從來沒下過任何棋，只要記住唯一核心目標：保護己方「帥」，同時設法困住對手的「將」。',
        cards: [
          {
            heading: '1. 每回合只做一件事：選一顆己方棋子走一步',
            plainExplanation:
              '紅方先動，每次只能挑一顆自己的棋子，按照該棋子的走法移動一次。如果終點剛好站著敵方棋子，直接把敵方棋子移出棋盤（吃子），換你的棋子站在那個十字點上。',
            diagram: {
              title: '圖解：直衝吃子',
              caption: '紅「俥」沿直線往前滑動，落到敵方「馬」所在的十字點，直接把黑馬吃離棋盤。',
              kind: 'intersection',
              rows: 4,
              cols: 4,
              cells: [
                { r: 0, c: 2, piece: { label: '馬', tone: 'enemy' }, highlight: 'red', tag: '吃掉' },
                { r: 1, c: 2, highlight: 'green' },
                { r: 2, c: 2, highlight: 'green' },
                { r: 3, c: 2, piece: { label: '俥', tone: 'self', ring: true } },
              ],
              arrows: [{ from: { r: 3, c: 2 }, to: { r: 0, c: 2 }, tone: 'red' }],
            },
          },
          {
            heading: '2. 什麼是「將軍」與「將死」？',
            plainExplanation:
              '當你的棋子下一步就能直接吃到對方「將」時，叫做「將軍」。對手這回合必須立刻解救：逃到安全點、用別的棋擋在中間、或反吃攻擊者。如果三招全都辦不到，就是「將死」，你立刻獲勝！',
            warning: '你不能走一步害自己的「帥」暴露在敵軍攻擊下，系統會自動擋住這種違規步。',
            diagram: {
              title: '圖解：將死（絕殺獲勝）',
              caption: '紅「俥」貼臉將軍，旁邊又有紅「兵」看住退路，黑「將」既吃不得又逃不掉，立刻分出勝負！',
              kind: 'intersection',
              rows: 3,
              cols: 5,
              palace: { r1: 0, r2: 2, c1: 1, c2: 3 },
              cells: [
                { r: 0, c: 1, highlight: 'blocked', tag: '無路' },
                { r: 0, c: 2, piece: { label: '將', tone: 'enemy' }, highlight: 'red', tag: '被將死' },
                { r: 0, c: 3, highlight: 'blocked', tag: '無路' },
                { r: 1, c: 2, piece: { label: '俥', tone: 'self', ring: true }, tag: '將軍' },
                { r: 2, c: 2, piece: { label: '兵', tone: 'self' }, tag: '撐腰' },
              ],
              arrows: [{ from: { r: 1, c: 2 }, to: { r: 0, c: 2 }, tone: 'red' }],
            },
          },
          {
            heading: '3. 另一種贏法：把對手困到一步都走不了（困斃）',
            plainExplanation:
              '即使當下沒有直接攻擊對方「將」，只要輪到對手時，他全盤每一顆棋子都找不到任何合法走法（動哪裡都會害老將被吃），同樣判你獲勝！',
            diagram: {
              title: '圖解：困斃（無步可走也算輸）',
              caption: '黑「將」目前沒被直接攻擊，但上下左右能走的位置全被紅棋火力封死（紅叉），輪到黑方時直接判負。',
              kind: 'intersection',
              rows: 3,
              cols: 5,
              palace: { r1: 0, r2: 2, c1: 1, c2: 3 },
              cells: [
                { r: 0, c: 1, piece: { label: '將', tone: 'enemy' }, highlight: 'gold', tag: '動彈不得' },
                { r: 0, c: 2, highlight: 'blocked', tag: '被封' },
                { r: 1, c: 1, highlight: 'blocked', tag: '被封' },
                { r: 1, c: 3, piece: { label: '俥', tone: 'self' }, tag: '封行' },
                { r: 2, c: 2, piece: { label: '帥', tone: 'self' }, tag: '封列' },
              ],
            },
          },
        ],
        rememberThis: '不需要把對方棋子吃光！只要讓對方「將」被將死或一步都走不了，就立刻獲勝。',
      },
      {
        id: 'board',
        stepNumber: '第 2 課',
        shortTitle: '認識棋盤',
        title: '棋子放哪裡？楚河漢界與九宮格一次看懂',
        lead: '中國象棋的棋盤由 9 條直線、10 條橫線交織而成，先看懂這 3 個區域就能上桌下棋：',
        cards: [
          {
            heading: '1. 棋子站在「線與線的十字交叉點」上',
            plainExplanation:
              '所有棋子都精準放在「直線與橫線相交的十字點」上，並不是擺在空白方格中央。走棋時也是沿著線從一個交叉點移到另一個交叉點。',
            diagram: {
              title: '圖解：棋子對準十字交叉點',
              caption: '紅「兵」精準站在線的交叉點上，綠點標示它能前進的相鄰交叉點。',
              kind: 'intersection',
              rows: 3,
              cols: 5,
              cells: [
                { r: 0, c: 2, highlight: 'green', tag: '交叉點' },
                { r: 1, c: 2, piece: { label: '兵', tone: 'self', ring: true }, tag: '站線上' },
                { r: 1, c: 1, highlight: 'gold' },
                { r: 1, c: 3, highlight: 'gold' },
              ],
              arrows: [{ from: { r: 1, c: 2 }, to: { r: 0, c: 2 }, tone: 'green' }],
            },
          },
          {
            heading: '2. 正中央空白帶叫做「楚河漢界」',
            plainExplanation:
              '棋盤正中間這條橫向空白河道，把棋盤分為上下兩個陣營。它影響兩種棋子：「相／象」永遠不能越過這條河；「兵／卒」過河前只能直往前走，跨過這條河之後變成往前、往左、往右三個方向都能走！',
            diagram: {
              title: '圖解：過河帶來的兩種規則變化',
              caption: '左邊的「相」被河界擋住（紅叉不可過河）；右邊的「兵」跨過楚河漢界後，解鎖往前、左、右三方向！',
              kind: 'intersection',
              rows: 4,
              cols: 5,
              riverAfterRow: 1,
              cells: [
                { r: 0, c: 1, highlight: 'blocked', tag: '象不過河' },
                { r: 2, c: 1, piece: { label: '相', tone: 'self', ring: true } },
                { r: 0, c: 3, highlight: 'green', tag: '可前' },
                { r: 1, c: 2, highlight: 'green', tag: '可左' },
                { r: 1, c: 3, piece: { label: '兵', tone: 'self', ring: true }, tag: '已過河' },
                { r: 1, c: 4, highlight: 'green', tag: '可右' },
              ],
              arrows: [
                { from: { r: 1, c: 3 }, to: { r: 0, c: 3 }, tone: 'green' },
                { from: { r: 1, c: 3 }, to: { r: 1, c: 2 }, tone: 'green' },
                { from: { r: 1, c: 3 }, to: { r: 1, c: 4 }, tone: 'green' },
              ],
            },
          },
          {
            heading: '3. 底部中央畫有大叉的 3×3 區域叫「九宮格」',
            plainExplanation:
              '雙方底線正中央各有一個畫了斜交叉線的 3×3 小區（共 9 個交叉點），這就是主帥的固定活動區。「帥／將」與護衛「仕／士」整盤棋都不能走出這 9 個點。',
            diagram: {
              title: '圖解：九宮格範圍與帥、仕活動區',
              caption: '金圈標示的 9 個交叉點就是九宮格。「帥」只能上下左右走 1 格，「仕」只能沿九宮格斜線走 1 格。',
              kind: 'intersection',
              rows: 4,
              cols: 5,
              palace: { r1: 1, r2: 3, c1: 1, c2: 3 },
              cells: [
                { r: 1, c: 1, highlight: 'gold' },
                { r: 1, c: 2, highlight: 'gold', tag: '九宮' },
                { r: 1, c: 3, highlight: 'gold' },
                { r: 2, c: 1, highlight: 'gold' },
                { r: 2, c: 2, highlight: 'green', tag: '可走' },
                { r: 2, c: 3, highlight: 'gold' },
                { r: 3, c: 0, highlight: 'blocked', tag: '不可出' },
                { r: 3, c: 1, piece: { label: '仕', tone: 'self' } },
                { r: 3, c: 2, piece: { label: '帥', tone: 'self', ring: true } },
                { r: 3, c: 3, piece: { label: '仕', tone: 'self' } },
              ],
              arrows: [
                { from: { r: 3, c: 2 }, to: { r: 2, c: 2 }, tone: 'green' },
                { from: { r: 3, c: 1 }, to: { r: 2, c: 2 }, tone: 'gold' },
              ],
            },
          },
        ],
        rememberThis: '棋子站十字交叉點、正中是楚河漢界、底部中央打叉區是「帥」和「仕」的固定九宮格。',
      },
      {
        id: 'core',
        stepNumber: '第 3 課',
        shortTitle: '七種棋子走法',
        title: '7 種棋子怎麼記？看圖分三組秒懂',
        lead: '紅黑雙方的棋子只是字形微調（紅帥對黑將、紅俥對黑車、紅傌對黑馬），走法完全相同！分三組記最快：',
        cards: [
          {
            heading: '第一組・防守三寶：帥、仕、相',
            plainExplanation:
              '「帥／將」在九宮格內上下左右走 1 格；「仕／士」在九宮格內沿斜線走 1 格；「相／象」走大斜步（橫跨 2 格＋直跨 2 格的「田」字對角），而且永遠待在己方半場不能過河。',
            diagram: {
              title: '圖解：相／象走「田」字對角（2×2 大斜步）',
              caption: '紅「相」從 (3,2) 出發，往左上或右上各跨橫 2 格、直 2 格，落在綠色交叉點。',
              kind: 'intersection',
              rows: 4,
              cols: 5,
              cells: [
                { r: 1, c: 0, highlight: 'green', tag: '田對角' },
                { r: 1, c: 4, highlight: 'green', tag: '田對角' },
                { r: 2, c: 1, highlight: 'gold', tag: '田心' },
                { r: 2, c: 3, highlight: 'gold', tag: '田心' },
                { r: 3, c: 2, piece: { label: '相', tone: 'self', ring: true } },
              ],
              arrows: [
                { from: { r: 3, c: 2 }, to: { r: 1, c: 0 }, tone: 'green' },
                { from: { r: 3, c: 2 }, to: { r: 1, c: 4 }, tone: 'green' },
              ],
            },
          },
          {
            heading: '第二組・攻擊主力：俥（直衝）與傌（跳日字）',
            plainExplanation:
              '「俥／車」最強，沿上下左右直線任意前進，無阻擋可一衝到底並吃掉擋路敵棋。「傌／馬」走「日」字：先直走或橫走 1 格，再往斜角走 1 格。',
            diagram: {
              title: '圖解：傌／馬走「日」字（先直 1 步再斜 1 步）',
              caption: '紅「傌」在中央不受阻擋時，可以跳向周圍最多 8 個日字對角交叉點！',
              kind: 'intersection',
              rows: 5,
              cols: 5,
              cells: [
                { r: 0, c: 1, highlight: 'green' },
                { r: 0, c: 3, highlight: 'green' },
                { r: 1, c: 0, highlight: 'green' },
                { r: 1, c: 4, highlight: 'green' },
                { r: 2, c: 2, piece: { label: '傌', tone: 'self', ring: true } },
                { r: 3, c: 0, highlight: 'green' },
                { r: 3, c: 4, highlight: 'green' },
                { r: 4, c: 1, highlight: 'green' },
                { r: 4, c: 3, highlight: 'green' },
              ],
              arrows: [
                { from: { r: 2, c: 2 }, to: { r: 0, c: 3 }, tone: 'green' },
                { from: { r: 2, c: 2 }, to: { r: 1, c: 4 }, tone: 'green' },
              ],
            },
          },
          {
            heading: '第三組・隔山打牛的「炮」：走路直衝、吃子要隔一顆！',
            plainExplanation:
              '「炮／砲」走到空格時沿上下左右直行任意格；但想要「吃子」時，它與敵棋之間必須剛好隔著「1 顆任意棋子」（不管敵我都能當跳板），才能翻越過去吃掉後方的敵棋！中間沒有隔子時，炮不能直接吃子。',
            diagram: {
              title: '圖解：炮必須隔 1 顆「跳板」才能吃子',
              caption: '紅炮與黑馬之間剛好隔了 1 顆「兵」（跳板），所以紅炮能直接越過兵吃掉黑馬；正下方無隔子，不能直接吃黑卒。',
              kind: 'intersection',
              rows: 3,
              cols: 5,
              cells: [
                { r: 0, c: 0, piece: { label: '炮', tone: 'self', ring: true } },
                { r: 0, c: 2, piece: { label: '兵', tone: 'neutral' }, tag: '跳板' },
                { r: 0, c: 4, piece: { label: '馬', tone: 'enemy' }, highlight: 'red', tag: '可吃' },
                { r: 2, c: 0, piece: { label: '卒', tone: 'enemy' }, highlight: 'blocked', tag: '無跳板' },
              ],
              arrows: [{ from: { r: 0, c: 0 }, to: { r: 0, c: 4 }, tone: 'red' }],
            },
          },
          {
            heading: '第四組・永不後退的前線步兵：兵／卒',
            plainExplanation:
              '過河之前每次只能筆直往前走 1 格；跨過楚河漢界進入敵營後，可以往前、往左、往右各走 1 格，但永遠不能往後退。',
            diagram: {
              title: '圖解：兵過河前（左）vs 過河後（右）',
              caption: '左邊未過河的兵只能直往前 1 格；右邊已過河的兵可往前、左、右 3 方向進攻！',
              kind: 'intersection',
              rows: 4,
              cols: 5,
              riverAfterRow: 1,
              cells: [
                { r: 0, c: 3, highlight: 'green' },
                { r: 1, c: 2, highlight: 'green' },
                { r: 1, c: 3, piece: { label: '兵', tone: 'self', ring: true } },
                { r: 1, c: 4, highlight: 'green' },
                { r: 2, c: 1, highlight: 'green', tag: '只往前' },
                { r: 3, c: 1, piece: { label: '兵', tone: 'self', ring: true } },
              ],
              arrows: [
                { from: { r: 3, c: 1 }, to: { r: 2, c: 1 }, tone: 'green' },
                { from: { r: 1, c: 3 }, to: { r: 0, c: 3 }, tone: 'green' },
                { from: { r: 1, c: 3 }, to: { r: 1, c: 2 }, tone: 'green' },
                { from: { r: 1, c: 3 }, to: { r: 1, c: 4 }, tone: 'green' },
              ],
            },
          },
        ],
        rememberThis: '車走直線、馬走日、象走田、炮要隔一顆才能吃、兵過河前只往前、過河後可左右。',
      },
      {
        id: 'special',
        stepNumber: '第 4 課',
        shortTitle: '新手必知限制',
        title: '三個最常讓新手卡關的特殊規則',
        lead: '看懂下面這三張圖，以後就不會疑惑「為什麼我的棋跳不過去」或「為什麼不能移開這顆棋」：',
        cards: [
          {
            heading: '1. 馬會被擋腳（絆馬腳）',
            plainExplanation:
              '馬是先走直線 1 格再斜走 1 格。如果在它緊貼著的那個直線第一步位置已經站了任何棋子（自己人也算），馬就被絆住，不能往那一側跳日字。',
            diagram: {
              title: '圖解：什麼是「絆馬腳」？',
              caption: '紅傌正上方緊貼著黑卒（紅叉處），所以往上的兩個日字落點都被封死；右方空暢，能順利往右跳！',
              kind: 'intersection',
              rows: 4,
              cols: 5,
              cells: [
                { r: 0, c: 1, highlight: 'blocked', tag: '被絆' },
                { r: 0, c: 3, highlight: 'blocked', tag: '被絆' },
                { r: 1, c: 2, piece: { label: '卒', tone: 'enemy' }, highlight: 'blocked', tag: '擋腳' },
                { r: 2, c: 2, piece: { label: '傌', tone: 'self', ring: true } },
                { r: 1, c: 4, highlight: 'green', tag: '可跳' },
                { r: 3, c: 4, highlight: 'green', tag: '可跳' },
              ],
              arrows: [{ from: { r: 2, c: 2 }, to: { r: 1, c: 4 }, tone: 'green' }],
            },
          },
          {
            heading: '2. 相／象會被擋正中間（塞象眼）',
            plainExplanation:
              '相／象走 2×2 的「田」字對角。如果那個田字正中心的交叉點被任何棋子佔據，相／象就飛不過去。',
            diagram: {
              title: '圖解：什麼是「塞象眼」？',
              caption: '左上田字正中央站著黑卒（塞住象眼），紅相不能飛左上；右上田心空著，紅相可以順利飛往右上！',
              kind: 'intersection',
              rows: 4,
              cols: 5,
              cells: [
                { r: 1, c: 0, highlight: 'blocked', tag: '飛不過' },
                { r: 2, c: 1, piece: { label: '卒', tone: 'enemy' }, highlight: 'blocked', tag: '塞象眼' },
                { r: 3, c: 2, piece: { label: '相', tone: 'self', ring: true } },
                { r: 1, c: 4, highlight: 'green', tag: '可飛' },
              ],
              arrows: [{ from: { r: 3, c: 2 }, to: { r: 1, c: 4 }, tone: 'green' }],
            },
          },
          {
            heading: '3. 紅帥與黑將不能直接「面對面」（王不見王）',
            plainExplanation:
              '如果紅帥與黑將站在同一條直線上，中間必須至少隔著 1 顆棋子。中間空無一物讓雙方主帥直接對望是犯規的！所以既不能把中間最後一顆擋棋移開，也不能主動把帥走到與對方將直接照面的直線上。',
            warning: '這個規則也能用來進攻：把己方紅帥移到跟黑將同一條直線，對手就無法動彈中間那顆遮擋棋！',
            diagram: {
              title: '圖解：王不見王（照面禁止）',
              caption: '紅帥與黑將在同一直線上，中間只剩一顆紅炮擋著，此時紅炮不能橫向移開（紅叉），否則雙方主帥直接對望犯規！',
              kind: 'intersection',
              rows: 5,
              cols: 5,
              cells: [
                { r: 0, c: 2, piece: { label: '將', tone: 'enemy' } },
                { r: 2, c: 2, piece: { label: '炮', tone: 'self', ring: true }, tag: '不可移開' },
                { r: 2, c: 3, highlight: 'blocked', tag: '會照面' },
                { r: 4, c: 2, piece: { label: '帥', tone: 'self' } },
              ],
              arrows: [{ from: { r: 4, c: 2 }, to: { r: 0, c: 2 }, tone: 'red' }],
            },
          },
        ],
        rememberThis: '看馬先看緊貼它的 4 個點有沒有棋；看象看田心；看帥記住不能跟黑將面對面。',
      },
    ],
    glossary: [
      {
        term: '將軍',
        plainMeaning: '你的棋子威脅到對手的「將／帥」，如果對手不處理，下一回合就會直接被吃掉。',
        example: '紅俥直直開到黑將同一條直線上且中間沒阻擋，就是將軍。',
      },
      {
        term: '將死（絕殺）',
        plainMeaning: '對手正在被將軍，而且不管逃跑、找棋來擋、還是反吃攻擊者全都辦不到，遊戲立刻結束由你獲勝。',
        example: '黑將左右和後面全被堵死，又被紅俥貼臉將軍且無法反吃，即為將死。',
      },
      {
        term: '九宮格',
        plainMeaning: '雙方底線正中央那個畫有大叉斜線的 3×3 區域，是「帥／將」與「仕／士」的固定活動範圍。',
        example: '帥與仕永遠不能跨出這 9 個交叉點。',
      },
      {
        term: '炮架',
        plainMeaning: '炮在吃子時，夾在「炮」與「目標敵棋」正中間的那一顆棋子（可以是自己人，也可以是敵人）。',
        example: '沒有炮架時，炮只能走空格，不能吃子。',
      },
      {
        term: '絆馬腳',
        plainMeaning: '緊貼著馬上下左右那一格若有棋子，馬就無法往該方向跳出日字。',
        example: '馬左邊緊貼己方兵時，馬就不能往左上或左下跳。',
      },
      {
        term: '塞象眼',
        plainMeaning: '相／象要走的「田」字正中央交叉點若有棋子，相／象就無法飛過去。',
        example: '想阻擋對方的象防守時，把一顆棋放進它的田心位置就能卡住它。',
      },
      {
        term: '王不見王（照面）',
        plainMeaning: '紅帥與黑將不能在同一條直線上毫無遮擋地直接面對面。',
        example: '若紅帥與黑將同一直線、中間只剩一顆紅炮，紅炮就不能往左右移開。',
      },
    ],
  },

  'dark-chess': {
    gameType: 'dark-chess',
    gameName: '翻棋暗棋',
    oneSentencePitch:
      '把 32 顆圓形漢字棋子背面朝上隨機鋪滿 4×8 格子，雙方輪流「翻開一顆蓋著的棋」或「走棋吃子」，用大階級吃小階級，吃光對手全部棋子就贏！',
    difficultyLabel: '超好上手・5 分鐘一局',
    estimatedMinutes: '約 2 分鐘讀懂',
    quickFacts: {
      whoMovesFirst: '先手先翻開任一顆蓋著的棋，翻出紅色就當紅方，翻出黑色就當黑方',
      piecePlacement: '全部 32 顆棋子擺放在 4×8 共 32 個「方格」裡',
      howToWin: '把對手的 16 顆棋子全部吃光，或讓對手完全無路可走即獲勝',
    },
    chapters: [
      {
        id: 'goal',
        stepNumber: '第 1 課',
        shortTitle: '玩法與目標',
        title: '規則超單純！翻牌、走一格、大吃小',
        lead: '就算你從沒玩過任何棋類，翻棋暗棋 2 分鐘就能直接開打：每顆棋子平常都只走 1 格！',
        cards: [
          {
            heading: '1. 開局第一步：翻開第一顆棋，決定誰紅誰黑',
            plainExplanation:
              '開局時 32 顆棋子全都是背面朝上的「暗子」，誰也不知道蓋著哪個字。先手隨意點開第一顆：翻出紅字棋，這局你就是紅方、對手是黑方；翻出黑字棋，這局你就當黑方。',
            diagram: {
              title: '圖解：開局盲翻定陣營',
              caption: '翻開任一顆問號暗子，第一顆翻出的顏色就立刻決定雙方的紅黑陣營！',
              kind: 'sequence',
              sequenceSteps: [
                {
                  label: '開局',
                  items: [
                    { text: '32 顆 ？ 蓋著', tone: 'empty' },
                    { text: '→', tone: 'arrow' },
                    { text: '先手翻開 1 顆', tone: 'self' },
                  ],
                },
                {
                  label: '定色',
                  items: [
                    { text: '翻出紅字', tone: 'self' },
                    { text: '→', tone: 'arrow' },
                    { text: '你執紅方・對手執黑方', tone: 'enemy' },
                  ],
                },
              ],
            },
          },
          {
            heading: '2. 每回合二選一：翻一顆暗子，或動一顆己方明子',
            plainExplanation:
              '輪到你的回合時，從以下兩種動作挑一種做：(1) 翻開場上任一顆蓋著的暗子（可能翻出自己的，也可能翻出對手的！）；(2) 移動一顆「已翻開且屬於你顏色」的棋子，往上下左右走 1 格或吃掉敵子。',
            diagram: {
              title: '圖解：每回合行動二選一',
              caption: '每回合只能執行一次動作：要嘛翻開新的問號暗子，要嘛移動／吃掉棋盤上已翻開的棋子。',
              kind: 'sequence',
              sequenceSteps: [
                {
                  label: '選項 A',
                  items: [
                    { text: '點任一蓋著的 ？', tone: 'empty' },
                    { text: '→', tone: 'arrow' },
                    { text: '翻成明子・換對手', tone: 'self' },
                  ],
                },
                {
                  label: '選項 B',
                  items: [
                    { text: '點己方已翻開棋子', tone: 'self' },
                    { text: '→', tone: 'arrow' },
                    { text: '走鄰格或吃敵子・換對手', tone: 'enemy' },
                  ],
                },
              ],
            },
          },
          {
            heading: '3. 怎麼算贏？把對手的棋子全部吃光！',
            plainExplanation:
              '暗棋沒有「將軍」也沒有保護特定主帥的限制，「帥／將」被吃掉對局也會繼續進行！只要把對方的 16 顆棋子全部清光（或讓對方無暗子可翻、也一步都走不了），你就獲勝！',
          },
        ],
        rememberThis: '每回合只能做一件事：翻一顆暗棋，或動一顆己方明棋。把對手 16 顆棋全吃光就贏！',
      },
      {
        id: 'board',
        stepNumber: '第 2 課',
        shortTitle: '棋盤與走法',
        title: '棋子怎麼走？全場都走上下左右 1 格！',
        lead: '整個棋盤只有橫 8 格 × 直 4 格（共 32 格），而且所有兵種的移動規則只有兩句話：',
        cards: [
          {
            heading: '1. 一般移動與近身吃子：只能上下左右走 1 格',
            plainExplanation:
              '不論棋子上面寫著哪個字（帥、仕、相、俥、傌、炮、兵），平常移動到空格時，全部都只能往「上、下、左、右」走 1 格，不能走斜角，也不能直接跳進蓋著的棋子上。',
            diagram: {
              title: '圖解：只能上下左右走 1 格，不能斜走',
              caption: '紅「俥」只能往上下左右 4 個相鄰綠點移動，四個斜角（紅叉）全都不能走！',
              kind: 'grid',
              rows: 3,
              cols: 3,
              cells: [
                { r: 0, c: 0, highlight: 'blocked' },
                { r: 0, c: 1, highlight: 'green', tag: '可走' },
                { r: 0, c: 2, highlight: 'blocked' },
                { r: 1, c: 0, highlight: 'green', tag: '可走' },
                { r: 1, c: 1, piece: { label: '俥', tone: 'self', ring: true } },
                { r: 1, c: 2, highlight: 'green', tag: '可走' },
                { r: 2, c: 0, highlight: 'blocked' },
                { r: 2, c: 1, highlight: 'green', tag: '可走' },
                { r: 2, c: 2, highlight: 'blocked' },
              ],
              arrows: [
                { from: { r: 1, c: 1 }, to: { r: 0, c: 1 }, tone: 'green' },
                { from: { r: 1, c: 1 }, to: { r: 1, c: 2 }, tone: 'green' },
              ],
            },
          },
          {
            heading: '2. 唯一遠程特例：「炮」吃子要隔著 1 顆棋！',
            plainExplanation:
              '「炮／砲」走路一樣是上下左右 1 格；但吃子時可以沿著同一橫排或同一直排，中間剛好隔著「1 顆任意棋子」（不管蓋著還是翻開、敵方還是己方都算！），直接飛過去吃掉後面的任何敵方明棋！',
            warning: '「炮」不能直接吃緊貼在身邊的敵棋，中間必須不多不少剛好隔 1 顆棋子才能發射！',
            diagram: {
              title: '圖解：炮隔 1 顆棋遠程轟炸（明暗皆可當跳板）',
              caption: '紅炮往右隔著 1 顆問號暗子，可直接轟掉黑將；但緊貼在正下方的黑卒沒有隔子（紅叉），反倒吃不掉！',
              kind: 'grid',
              rows: 3,
              cols: 5,
              cells: [
                { r: 1, c: 0, piece: { label: '炮', tone: 'self', ring: true } },
                { r: 1, c: 2, piece: { label: '?', tone: 'hidden' }, tag: '隔1子' },
                { r: 1, c: 4, piece: { label: '將', tone: 'enemy' }, highlight: 'red', tag: '砲擊' },
                { r: 2, c: 0, piece: { label: '卒', tone: 'enemy' }, highlight: 'blocked', tag: '緊貼不吃' },
              ],
              arrows: [{ from: { r: 1, c: 0 }, to: { r: 1, c: 4 }, tone: 'red' }],
            },
          },
        ],
        rememberThis: '全場走路都只走上下左右 1 格，唯獨「炮吃子」要隔著 1 顆棋直線遠攻。',
      },
      {
        id: 'core',
        stepNumber: '第 3 課',
        shortTitle: '誰能吃誰',
        title: '最重要的規則：棋子大小階級排行榜！',
        lead: '暗棋的核心就是「大吃小、同級互吃」，再記住兩條超刺激的破格特例就全部學會了：',
        diagram: {
          title: '暗棋大小排行榜（左邊吃右邊，同級可互吃）',
          caption: '除了左吃右，請務必記住兩條破格規則：「兵卒反吃帥將」與「炮隔一子什麼都能吃」！',
          kind: 'hierarchy',
          tiers: [
            { symbol: '帥/將', name: '第 1 大', note: '怕兵卒' },
            { symbol: '仕/士', name: '第 2 大', note: '共 2 顆' },
            { symbol: '相/象', name: '第 3 大', note: '共 2 顆' },
            { symbol: '俥/車', name: '第 4 大', note: '共 2 顆' },
            { symbol: '傌/馬', name: '第 5 大', note: '共 2 顆' },
            { symbol: '炮/砲', name: '隔子吃', note: '全都能炸' },
            { symbol: '兵/卒', name: '最小', note: '專剋帥將' },
          ],
          hierarchyFooter: '破格特例：兵／卒 → 可吃 帥／將（且 帥／將 不能吃 兵／卒）｜炮／砲 隔一子可吃任何敵棋',
        },
        cards: [
          {
            heading: '1. 一般吃子：比自己小、或跟自己同級都能吃',
            plainExplanation:
              '只要你的棋子階級大於或等於緊鄰上下左右的敵棋，就能直接走過去把它吃掉；如果對方階級比你大，就吃不動。',
            diagram: {
              title: '圖解：紅相（第 3 大）能吃誰、吃不動誰？',
              caption: '紅相可吃較小的黑車（第 4 大）與同級的黑象（第 3 大），但吃不動較大的黑士（第 2 大）！',
              kind: 'grid',
              rows: 3,
              cols: 3,
              cells: [
                { r: 0, c: 1, piece: { label: '象', tone: 'enemy' }, highlight: 'red', tag: '同級吃' },
                { r: 1, c: 0, piece: { label: '士', tone: 'enemy' }, highlight: 'blocked', tag: '太大' },
                { r: 1, c: 1, piece: { label: '相', tone: 'self', ring: true } },
                { r: 1, c: 2, piece: { label: '車', tone: 'enemy' }, highlight: 'red', tag: '大吃小' },
                { r: 2, c: 1, highlight: 'green', tag: '空格' },
              ],
              arrows: [
                { from: { r: 1, c: 1 }, to: { r: 0, c: 1 }, tone: 'red' },
                { from: { r: 1, c: 1 }, to: { r: 1, c: 2 }, tone: 'red' },
              ],
            },
          },
          {
            heading: '2. 反殺特例：最小的「兵／卒」專剋最大的「帥／將」！',
            plainExplanation:
              '雖然「帥／將」是全場第 1 大，卻唯獨怕最小的「兵／卒」！「兵／卒」緊貼到「帥／將」旁邊就能直接把它斬首，反過來「帥／將」碰到「兵／卒」完全不能吃，只能逃跑！',
            diagram: {
              title: '圖解：小兵反殺敵方大將！',
              caption: '紅兵（最小）可直接跨進右格吃掉黑將（最大）；若是輪到黑將，卻無法吃掉紅兵（紅叉）！',
              kind: 'grid',
              rows: 3,
              cols: 4,
              cells: [
                { r: 1, c: 1, piece: { label: '兵', tone: 'self', ring: true }, tag: '專剋將' },
                { r: 1, c: 2, piece: { label: '將', tone: 'enemy' }, highlight: 'red', tag: '可反殺' },
                { r: 1, c: 3, highlight: 'green', tag: '將快逃' },
              ],
              arrows: [{ from: { r: 1, c: 1 }, to: { r: 1, c: 2 }, tone: 'red' }],
            },
          },
        ],
        rememberThis: '帥＞仕＞相＞俥＞傌＞炮＞兵；但「兵專剋帥」，而且「炮隔一子什麼都能吃」。',
      },
      {
        id: 'special',
        stepNumber: '第 4 課',
        shortTitle: '新手避坑指南',
        title: '新手最常踩雷的三件事',
        lead: '看懂下面這兩張圖與三個心法，第一局暗棋就能打得穩又準：',
        cards: [
          {
            heading: '1. 別在敵方大棋緊貼的格子亂翻暗棋！',
            plainExplanation:
              '在敵方「將」或「士」的上下左右直接翻暗棋非常危險：萬一翻出己方大棋（紅相或紅俥），下一回合就會立刻被緊貼著的敵方大棋白白吃掉！優先翻離敵方大棋遠的安全格子。',
            diagram: {
              title: '圖解：哪顆暗子比較安全可以翻？',
              caption: '緊貼敵方「將」上下左右的暗子（紅叉）風險極高；離遠一點的綠點暗子安全多了！',
              kind: 'grid',
              rows: 3,
              cols: 5,
              cells: [
                { r: 0, c: 1, piece: { label: '?', tone: 'hidden' }, highlight: 'blocked', tag: '危險' },
                { r: 1, c: 0, piece: { label: '?', tone: 'hidden' }, highlight: 'blocked', tag: '危險' },
                { r: 1, c: 1, piece: { label: '將', tone: 'enemy' } },
                { r: 1, c: 2, piece: { label: '?', tone: 'hidden' }, highlight: 'blocked', tag: '危險' },
                { r: 2, c: 1, piece: { label: '?', tone: 'hidden' }, highlight: 'blocked', tag: '危險' },
                { r: 1, c: 4, piece: { label: '?', tone: 'hidden' }, highlight: 'green', tag: '安全翻' },
              ],
            },
          },
          {
            heading: '2. 炮要留著當遠程王牌，別輕易拿去貼臉換小兵',
            plainExplanation:
              '「炮」雖然排行小、近身容易被吃，但只要場上還有暗子或棋子能當跳板，它是唯一能遠距離炸掉敵方「將」與「士」的王牌武器。',
          },
          {
            heading: '3. 善用「兵／卒」追著對方的「帥／將」跑',
            plainExplanation:
              '因為敵方「將」絕對不能吃你的「兵」，放心地派一顆紅兵一步步逼近黑將，把它趕到角落卡死，就能保護你其他棋子安心掃場！',
          },
        ],
        rememberThis: '遠離敵大棋再翻牌、保護好炮當遠程狙擊手、用小兵去追對方的老大！',
      },
    ],
    glossary: [
      {
        term: '暗子（蓋棋）',
        plainMeaning: '還沒被翻開、面朝下的棋子，雙方都看不到裡面是紅還是黑、是什麼階級。',
        example: '暗子也可以當作「炮」發射時中間隔著的那一顆跳板！',
      },
      {
        term: '明子',
        plainMeaning: '已經翻開、露出字面與顏色的棋子，只有明子可以移動或被吃掉。',
        example: '炮不能隔子吃暗子，目標必須是已經翻開的敵方明子。',
      },
      {
        term: '隔山打牛（炮吃）',
        plainMeaning: '炮與敵方明子在同一排，中間剛好隔著 1 顆任意棋子（明暗皆可），炮直接飛過去吃掉它。',
        example: '只要中間不多不少剛好 1 顆棋，炮就能一發炸掉對方的「將」。',
      },
      {
        term: '兵吃帥（小兵立大功）',
        plainMeaning: '最小的紅兵可以吃黑將（黑卒可吃紅帥），反過來將帥卻不能吃兵卒。',
        example: '對手翻出黑將稱霸全場時，快把你的紅兵推過去威脅它！',
      },
    ],
  },

  go: {
    gameType: 'go',
    gameName: '圍棋',
    oneSentencePitch:
      '黑白雙方輪流在線的交叉點上放石頭，核心目標是「圈地大賽」：最後比誰圍住的空交叉點加上己方棋子總面積最大！',
    difficultyLabel: '規則極簡・變化最深',
    estimatedMinutes: '約 3 分鐘讀懂',
    quickFacts: {
      whoMovesFirst: '「黑棋」先下，白棋後下；棋子放下後就永遠不會移動',
      piecePlacement: '放在「橫線與直線的交叉點」上',
      howToWin: '雙方都覺得沒地方搶地時結束，數「圍住的空交叉點＋盤上自己的棋子」，面積大者勝',
    },
    chapters: [
      {
        id: 'goal',
        stepNumber: '第 1 課',
        shortTitle: '玩法與目標',
        title: '圍棋到底在比什麼？其實就是「圈地大賽」！',
        lead: '很多沒接觸過圍棋的人以為是在比誰吃得多，其實圍棋的核心目標只有一個：用棋子當圍牆圈出更多空地！',
        cards: [
          {
            heading: '1. 把棋子當作「圍牆」，圍起來的空點都是你的地！',
            plainExplanation:
              '黑棋和白棋輪流把石頭放進交叉點，放下去就不再走路（只有被對手完全包圍沒氣時才會被拿走）。你用自己的石頭與棋盤邊界圍出封閉空間，裡面的每個空交叉點都算你的 1 分！',
            diagram: {
              title: '圖解：利用角落兩面牆，用黑棋圍出 4 點領地',
              caption: '5 顆黑棋在左上角築成一道圍牆，牆內圍住的 4 個金色空交叉點全都是黑方的得分領地！',
              kind: 'intersection',
              rows: 4,
              cols: 4,
              cells: [
                { r: 0, c: 0, highlight: 'gold', tag: '黑地' },
                { r: 0, c: 1, highlight: 'gold' },
                { r: 0, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 0, highlight: 'gold' },
                { r: 1, c: 1, highlight: 'gold' },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 0, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 2, piece: { label: '黑', tone: 'self' } },
              ],
            },
          },
          {
            heading: '2. 什麼時候結束？怎麼算分？',
            plainExplanation:
              '當盤面所有領地都劃分清楚、再下也多圈不到地時，雙方連續按下「虛手（停一手）」，對局立刻結束進入結算。你的「圍住的空點數＋盤上活著的己方棋子數」就是總分，分數高者獲勝！',
            diagram: {
              title: '圖解：圍棋從開局到結算流程',
              caption: '下到雙方都同意沒有領地可爭時連續按虛手，系統就會自動幫你數好全部地盤與棋子！',
              kind: 'sequence',
              sequenceSteps: [
                {
                  label: '對局中',
                  items: [
                    { text: '黑白輪流放子圈地', tone: 'self' },
                    { text: '→', tone: 'arrow' },
                    { text: '雙方邊界都圍好', tone: 'empty' },
                  ],
                },
                {
                  label: '結算',
                  items: [
                    { text: '雙方連續按虛手', tone: 'enemy' },
                    { text: '→', tone: 'arrow' },
                    { text: '空地＋活子多者勝', tone: 'self' },
                  ],
                },
              ],
            },
          },
          {
            heading: '3. 為什麼白棋結算時會多拿到「貼目」加分？',
            plainExplanation:
              '因為黑棋佔了第一步先手的優勢，為了公平，規則在最後算分時會固定補送白棋一點補償分數（稱為「貼目」，常見 6.5 目），其中的 0.5 分也保證一定能分出勝負、不會平手。',
          },
        ],
        rememberThis: '圍棋是圈地遊戲：棋子放下不動，最後誰圈住的空地＋己方活子比較多就贏！',
      },
      {
        id: 'board',
        stepNumber: '第 2 課',
        shortTitle: '核心概念：氣與提子',
        title: '棋子什麼時候會被吃掉？看懂「氣」就懂 80%！',
        lead: '「氣」就是棋子上下左右相連的呼吸空點，只要看懂這三張圖，吃子與救棋就完全明白了：',
        cards: [
          {
            heading: '1. 什麼是「氣」？緊連著棋子上下左右的空交叉點',
            plainExplanation:
              '棋子放在交叉點後，跟它「直線緊鄰」的上下左右空點（斜對角不算！）就是它的「氣」。在盤中央最多 4 口氣；貼在邊線上最多 3 口氣；躲在角落只有 2 口氣。',
            diagram: {
              title: '圖解：中央 4 口氣 vs 邊線 3 口氣 vs 角落 2 口氣',
              caption: '綠點是每顆棋子的「氣（呼吸孔）」。斜對角的空點不算氣！',
              kind: 'intersection',
              rows: 4,
              cols: 6,
              cells: [
                { r: 0, c: 0, piece: { label: '黑', tone: 'self', ring: true }, tag: '2口氣' },
                { r: 0, c: 1, highlight: 'green' },
                { r: 1, c: 0, highlight: 'green' },

                { r: 1, c: 4, highlight: 'green' },
                { r: 2, c: 3, highlight: 'green' },
                { r: 2, c: 4, piece: { label: '黑', tone: 'self', ring: true }, tag: '4口氣' },
                { r: 2, c: 5, highlight: 'green' },
                { r: 3, c: 4, highlight: 'green' },
              ],
            },
          },
          {
            heading: '2. 怎麼吃棋（提子）？把對手最後一口氣堵死！',
            plainExplanation:
              '只要把對手某顆棋（或一整群相連的棋）的所有「氣」全部用你的棋子填滿，它就無法呼吸，必須立刻整群從棋盤上拿走（叫做「提子」）。空出來的地方就變成你的地盤！',
            diagram: {
              title: '圖解：堵死最後一口氣「提子」',
              caption: '白棋上下左三口氣全被黑棋堵死，只剩右邊最後 1 口氣；黑棋下在紅虛框就能把白棋整顆提走！',
              kind: 'intersection',
              rows: 3,
              cols: 5,
              cells: [
                { r: 0, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 2, piece: { label: '白', tone: 'enemy' } },
                { r: 2, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 3, highlight: 'red', tag: '下這提子' },
              ],
            },
          },
          {
            heading: '3. 上下左右相連的同色棋子會「合體共用氣」',
            plainExplanation:
              '兩顆同色棋子上下或左右緊靠在一起（斜角不算相連），就結成一支隊伍共用彼此所有的空點！隊伍越連貫，氣越多，對手越難吃掉你。',
            diagram: {
              title: '圖解：兩顆相連黑棋合體，共有 6 口氣！',
              caption: '這兩顆黑棋橫向相連，對手必須把周圍全部 6 個綠點都填滿才能吃掉它們。',
              kind: 'intersection',
              rows: 3,
              cols: 4,
              cells: [
                { r: 0, c: 1, highlight: 'green' },
                { r: 0, c: 2, highlight: 'green' },
                { r: 1, c: 0, highlight: 'green' },
                { r: 1, c: 1, piece: { label: '黑', tone: 'self', ring: true } },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self', ring: true } },
                { r: 1, c: 3, highlight: 'green' },
                { r: 2, c: 1, highlight: 'green' },
                { r: 2, c: 2, highlight: 'green' },
              ],
            },
          },
        ],
        rememberThis: '「氣」就是上下左右緊鄰的空點（斜角不算）。把對手最後一口氣堵住就能提走它！',
      },
      {
        id: 'core',
        stepNumber: '第 3 課',
        shortTitle: '圍地與做活',
        title: '怎麼圍地最省棋子？怎樣永遠吃不死？',
        lead: '開局面對空盤不知道下哪裡？看懂「先搶角落」與「做兩隻眼」兩張圖，馬上就有方向感：',
        cards: [
          {
            heading: '1. 開局先佔四個角落最划算：「金角、銀邊、草肚皮」',
            plainExplanation:
              '棋盤邊緣本身就是免費的圍牆！在「角落」免費借到兩面牆，花很少顆棋子就能圍出大塊領地；在「邊線」借到一面牆；在「中央」四面都空，要花最多顆棋子才能圍出同樣大小的地。',
            diagram: {
              title: '圖解：角落借兩面牆，最省棋子圈出領地',
              caption: '左上角只放 3 顆黑棋就先圈出勢力範圍（綠點是開局最常搶的角星位）。',
              kind: 'intersection',
              rows: 4,
              cols: 5,
              cells: [
                { r: 0, c: 0, highlight: 'gold', tag: '角地' },
                { r: 0, c: 1, highlight: 'gold' },
                { r: 1, c: 0, highlight: 'gold' },
                { r: 1, c: 1, highlight: 'gold' },
                { r: 0, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 0, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 4, highlight: 'green', tag: '邊線次佳' },
              ],
            },
          },
          {
            heading: '2. 什麼是「兩隻眼」？讓一塊棋永遠吃不死的護身符！',
            plainExplanation:
              '只要你這群棋子內部留出「兩個完全分開的小空點（兩隻眼）」，對手就永遠吃不掉你！因為對手一次只能放 1 顆棋，無論想填哪一隻眼，另一隻眼依然在幫你呼吸，所以對手無法同時堵死兩口氣。',
            diagram: {
              title: '圖解：有「兩隻分開的眼」＝永遠活棋！',
              caption: '黑棋內部有兩個分開的空點（左眼、右眼）。白棋一次只能填一個洞，下進任一洞都會因為沒氣而違規！',
              kind: 'intersection',
              rows: 3,
              cols: 5,
              cells: [
                { r: 0, c: 0, piece: { label: '黑', tone: 'self' } },
                { r: 0, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 0, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 0, c: 3, piece: { label: '黑', tone: 'self' } },
                { r: 0, c: 4, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 0, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 1, highlight: 'green', tag: '眼1' },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 3, highlight: 'green', tag: '眼2' },
                { r: 1, c: 4, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 0, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 3, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 4, piece: { label: '黑', tone: 'self' } },
              ],
            },
          },
        ],
        rememberThis: '開局先佔四個角落、再往邊線擴張，想保護棋群活下來就幫它做出「兩隻分開的眼」！',
      },
      {
        id: 'special',
        stepNumber: '第 4 課',
        shortTitle: '兩條禁手規則',
        title: '哪裡不能下？「禁著點（不能自殺）」與「打劫」',
        lead: '圍棋幾乎每個空交叉點都能放棋，唯獨以下兩種情況規則禁止落子：',
        cards: [
          {
            heading: '1. 禁著點（不能白白自殺）',
            plainExplanation:
              '如果某個空點四周全被對手包圍，你放進去自己立刻變 0 口氣、又沒辦法同時提吃掉對手的棋，那這個點禁止落子。反之，如果下進去剛好能把對手最後一口氣堵死、先把對方提走，那就是合法好棋！',
            diagram: {
              title: '圖解：不能跳進 0 口氣的自殺洞',
              caption: '中央空點四周全被黑棋圍死且黑棋外圍還有很多氣，白棋下進去會瞬間沒氣（紅叉禁止）。',
              kind: 'intersection',
              rows: 3,
              cols: 5,
              cells: [
                { r: 0, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 2, highlight: 'blocked', tag: '白禁下' },
                { r: 1, c: 3, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 2, piece: { label: '黑', tone: 'self' } },
              ],
            },
          },
          {
            heading: '2. 打劫（禁止立刻單顆來回互吃）',
            plainExplanation:
              '有時盤面會出現「黑棋剛提走白棋 1 顆，白棋馬上又可以把黑棋剛下的那 1 顆提回來」的無限循環。規則規定：剛被提掉的那一方，下一回合禁止馬上提回，必須先去盤面別處下 1 步，再下一回合才能提回！',
            diagram: {
              title: '圖解：打劫隔一手規則',
              caption: '避免兩個人在同一個洞永遠互相提來提去，必須先下別處一步再回來提子。',
              kind: 'sequence',
              sequenceSteps: [
                {
                  label: '第 1 手',
                  items: [
                    { text: '黑提掉白 1 顆', tone: 'self' },
                    { text: '→', tone: 'arrow' },
                    { text: '白禁止立刻提回！', tone: 'enemy' },
                  ],
                },
                {
                  label: '第 2 手',
                  items: [
                    { text: '白先下棋盤別處 1 步', tone: 'enemy' },
                    { text: '→', tone: 'arrow' },
                    { text: '黑應手後白才可提回', tone: 'empty' },
                  ],
                },
              ],
            },
          },
        ],
        rememberThis: '不能白白跳進沒氣的自殺洞；出現單顆來回互吃（打劫）時，必須先下別處一步再提回。',
      },
    ],
    glossary: [
      {
        term: '氣',
        plainMeaning: '棋子上下左右緊鄰的空白交叉點，就像棋子的「呼吸孔」。氣歸零就會被提走。',
        example: '孤單一顆在中間的黑棋有 4 口氣；被圍到剩 1 口氣時就叫「叫吃」。',
      },
      {
        term: '叫吃（打吃）',
        plainMeaning: '把對手的棋子圍到只剩下最後 1 口氣，警告他「再不逃下一步我就吃掉你」。',
        example: '看到自己的棋只剩 1 口氣時，趕快往空點延伸增加氣數！',
      },
      {
        term: '提子',
        plainMeaning: '把對手最後一口氣填滿，將對方沒氣的棋子從棋盤上拿起來。',
        example: '提子後留下的空點會變成你的得分領地。',
      },
      {
        term: '眼（做活）',
        plainMeaning: '被己方棋子完全包圍在內部的小空點。只要擁有一群有「兩個分開的眼」的棋，對手永遠吃不死。',
        example: '只有一隻眼會被對手填死，有兩隻分開的眼就能安心活下來。',
      },
      {
        term: '打劫',
        plainMeaning: '雙方單顆棋子互相吃來吃去的重複局面；規則要求剛被吃的人必須隔一手（先下別處）才能提回。',
        example: '避免一盤棋永遠在同一個地方無限循環。',
      },
      {
        term: '虛手（Pass）',
        plainMeaning: '輪到你時選擇放棄落子。當雙方都連續虛手，代表彼此同意地界已分清，立刻進入數地算勝負。',
        example: '盤面全圍完、再下只會填自己的地時，就按虛手結束對局。',
      },
      {
        term: '貼目',
        plainMeaning: '因黑棋先走佔優勢，終局算分時系統自動補送給白棋的公平加分（常見為 6.5 目）。',
        example: '因為有 0.5 的小數點，所以圍棋幾乎不會出現平手。',
      },
    ],
  },

  chess: {
    gameType: 'chess',
    gameName: '西洋棋',
    oneSentencePitch:
      '黑白兩支各 16 顆的王國軍隊在 8×8 深淺交錯的方格棋盤上對弈，只要把對手的「國王」逼到被攻擊且完全無法解救（將死），立刻獲勝！',
    difficultyLabel: '經典易懂・6 種棋子',
    estimatedMinutes: '約 3 分鐘讀懂',
    quickFacts: {
      whoMovesFirst: '下方「白方」永遠先走，白、黑一人一步輪流行動',
      piecePlacement: '全部棋子站在 8×8 共 64 個「方格」正中央',
      howToWin: '讓對方「國王」正在被攻擊、且躲不掉也擋不住（將死），立刻獲勝',
    },
    chapters: [
      {
        id: 'goal',
        stepNumber: '第 1 課',
        shortTitle: '玩法與目標',
        title: '西洋棋怎麼玩？保護國王、將死對手！',
        lead: '每回合只要選一顆己方棋子走一步，走到敵棋所在的方格就能吃掉它，最終目標是將死對方國王！',
        cards: [
          {
            heading: '1. 白先黑後，走進敵棋格子就吃子',
            plainExplanation:
              '固定由白方先走第一步，雙方一人一步輪流移動一顆棋子。只要目標方格站著敵棋，走進去就把它移出棋盤並佔領該格（只有「士兵」吃子時是斜前方吃，下面第 2 課會用圖標出來！）。',
            diagram: {
              title: '圖解：走進敵棋所在方格即可吃子',
              caption: '白「城堡」沿直線衝上敵方「騎士」所在的格子，直接吃掉黑騎士！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              checkerboard: true,
              cells: [
                { r: 0, c: 2, piece: { label: '♞', tone: 'enemy' }, highlight: 'red', tag: '吃掉' },
                { r: 1, c: 2, highlight: 'green' },
                { r: 2, c: 2, highlight: 'green' },
                { r: 3, c: 2, piece: { label: '♖', tone: 'self', ring: true } },
              ],
              arrows: [{ from: { r: 3, c: 2 }, to: { r: 0, c: 2 }, tone: 'red' }],
            },
          },
          {
            heading: '2. 什麼是「將軍」與「將死」？',
            plainExplanation:
              '當你的棋子下一步能吃到對方「國王」時，叫做「將軍」。對手這回合必須立刻救王：(1) 讓國王逃到安全格、(2) 派其他棋子擋在中間、或 (3) 吃掉攻擊國王的棋。如果三招全無效，就是「將死」，你立刻獲勝！',
            diagram: {
              title: '圖解：底線將死（Checkmate 獲勝）',
              caption: '白「城堡」衝上頂排將軍黑「國王」；黑王前方被自家三顆黑兵堵死出口，逃不了也擋不住，白方立刻獲勝！',
              kind: 'grid',
              rows: 3,
              cols: 5,
              checkerboard: true,
              cells: [
                { r: 0, c: 0, piece: { label: '♖', tone: 'self', ring: true }, tag: '將軍' },
                { r: 0, c: 3, piece: { label: '♚', tone: 'enemy' }, highlight: 'red', tag: '將死' },
                { r: 1, c: 2, piece: { label: '♟', tone: 'enemy' } },
                { r: 1, c: 3, piece: { label: '♟', tone: 'enemy' } },
                { r: 1, c: 4, piece: { label: '♟', tone: 'enemy' } },
              ],
              arrows: [{ from: { r: 0, c: 0 }, to: { r: 0, c: 3 }, tone: 'red' }],
            },
          },
          {
            heading: '3. 特別注意：沒將軍卻把對手完全困住＝「平手（逼和）」！',
            plainExplanation:
              '輪到對手走棋時，如果他的國王「沒有」正在被將軍，但他全場所有棋子一步合法走法都沒有（走哪格都會讓國王送死），西洋棋不會判你贏，而是直接判定「平手（逼和）」！殘局快贏時務必記得直接將軍或留一條安全通道。',
            warning: '這是初學者最容易把大優勢下成平手的狀況，收尾時要隨時確認對手有沒有路走或直接將軍！',
            diagram: {
              title: '圖解：逼和平手（Stalemate）長什麼樣？',
              caption: '輪到黑方走，黑王現在「沒被將軍」，但旁邊三個格子全在白后火力下（紅叉），黑王一步都不能走 → 判定和局！',
              kind: 'grid',
              rows: 3,
              cols: 4,
              checkerboard: true,
              cells: [
                { r: 0, c: 0, piece: { label: '♚', tone: 'enemy' }, highlight: 'gold', tag: '沒被將' },
                { r: 0, c: 1, highlight: 'blocked', tag: '不可走' },
                { r: 1, c: 0, highlight: 'blocked', tag: '不可走' },
                { r: 1, c: 1, highlight: 'blocked', tag: '不可走' },
                { r: 2, c: 1, piece: { label: '♕', tone: 'self', ring: true } },
              ],
            },
          },
        ],
        rememberThis: '白先黑後，讓對方國王被將軍且救不了就贏；沒將軍卻把對方堵死會變平手。',
      },
      {
        id: 'board',
        stepNumber: '第 2 課',
        shortTitle: '六種棋子走法',
        title: '6 種棋子怎麼走？一張圖看懂一種！',
        lead: '西洋棋全部只有 6 種棋子，所有棋子都站在深淺交錯的 8×8 格子裡，沒有任何邊界或河道限制：',
        cards: [
          {
            heading: '1. 城堡（直線衝刺）與主教（斜線狙擊）',
            plainExplanation:
              '「城堡」沿上下左右直線走任意格，不能斜走。「主教」沿四個斜方向走任意格，而且整盤棋都只會待在同顏色的斜格裡。兩者路上碰到棋子都要停下，不能跳躍。',
            diagram: {
              title: '圖解：城堡走十字直線（左）＆ 主教走斜線（右）',
              caption: '左邊白城堡只走橫直十字；右邊白主教只走四條斜線！',
              kind: 'grid',
              rows: 4,
              cols: 6,
              checkerboard: true,
              cells: [
                { r: 0, c: 1, highlight: 'green' },
                { r: 1, c: 1, highlight: 'green' },
                { r: 2, c: 0, highlight: 'green' },
                { r: 2, c: 1, piece: { label: '♖', tone: 'self', ring: true } },
                { r: 2, c: 2, highlight: 'green' },
                { r: 3, c: 1, highlight: 'green' },

                { r: 0, c: 3, highlight: 'green' },
                { r: 0, c: 5, highlight: 'green' },
                { r: 1, c: 4, piece: { label: '♗', tone: 'self', ring: true } },
                { r: 2, c: 3, highlight: 'green' },
                { r: 2, c: 5, highlight: 'green' },
                { r: 3, c: 2, highlight: 'green' },
              ],
              arrows: [
                { from: { r: 2, c: 1 }, to: { r: 0, c: 1 }, tone: 'green' },
                { from: { r: 1, c: 4 }, to: { r: 3, c: 2 }, tone: 'green' },
              ],
            },
          },
          {
            heading: '2. 皇后（全場最強王牌）與國王（全軍老大）',
            plainExplanation:
              '「皇后」結合了直線與斜線，上下左右加上四個斜角（共 8 個方向）想走幾格就走幾格！「國王」同樣可以往周圍 8 個方向移動，但每次只能走 1 格，且絕對不能走進會被敵棋攻擊的格子。',
            diagram: {
              title: '圖解：國王周圍 8 格各走 1 步（皇后則是 8 方向任意格）',
              caption: '國王穩健守住身邊一圈 8 格；皇后則沿這 8 個方向一路無限延伸！',
              kind: 'grid',
              rows: 3,
              cols: 3,
              checkerboard: true,
              cells: [
                { r: 0, c: 0, highlight: 'green' },
                { r: 0, c: 1, highlight: 'green' },
                { r: 0, c: 2, highlight: 'green' },
                { r: 1, c: 0, highlight: 'green' },
                { r: 1, c: 1, piece: { label: '♔', tone: 'self', ring: true } },
                { r: 1, c: 2, highlight: 'green' },
                { r: 2, c: 0, highlight: 'green' },
                { r: 2, c: 1, highlight: 'green' },
                { r: 2, c: 2, highlight: 'green' },
              ],
            },
          },
          {
            heading: '3. 騎士（L 字跳躍・唯一會飛過棋子頭頂！）',
            plainExplanation:
              '「騎士」走大寫「L」字形：先往一個方向直走 2 格，再往左或右轉彎走 1 格。它是西洋棋裡唯一可以「直接越過路上所有棋子」的兵種，就算被敵我棋子團團圍住也能跳出來！',
            diagram: {
              title: '圖解：騎士的 8 個 L 字落點（無視路障直接飛躍）',
              caption: '就算緊鄰白騎士旁邊站著己方白兵，白騎士也能直接從頭頂飛越，落在 8 個綠點或吃掉紅框黑兵！',
              kind: 'grid',
              rows: 5,
              cols: 5,
              checkerboard: true,
              cells: [
                { r: 0, c: 1, piece: { label: '♟', tone: 'enemy' }, highlight: 'red', tag: '跳吃' },
                { r: 0, c: 3, highlight: 'green' },
                { r: 1, c: 0, highlight: 'green' },
                { r: 1, c: 2, piece: { label: '♙', tone: 'self' }, tag: '照樣跳' },
                { r: 1, c: 4, highlight: 'green' },
                { r: 2, c: 2, piece: { label: '♘', tone: 'self', ring: true } },
                { r: 3, c: 0, highlight: 'green' },
                { r: 3, c: 4, highlight: 'green' },
                { r: 4, c: 1, highlight: 'green' },
                { r: 4, c: 3, highlight: 'green' },
              ],
              arrows: [{ from: { r: 2, c: 2 }, to: { r: 0, c: 1 }, tone: 'red' }],
            },
          },
          {
            heading: '4. 士兵：平常直走、吃子往斜前方！',
            plainExplanation:
              '「士兵」走路只能筆直往前走 1 格（每顆士兵在它的「第一步」時可以選擇往前衝 2 格）。但吃子時不能吃正前方！只能往「左前方斜 1 格」或「右前方斜 1 格」吃掉敵棋。',
            diagram: {
              title: '圖解：士兵「直走、斜吃」一眼看懂！',
              caption: '白兵正前方被黑兵擋住不能直吃（紅叉），但它能往左前斜 1 格吃掉黑騎士（紅框）！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              checkerboard: true,
              cells: [
                { r: 1, c: 1, piece: { label: '♞', tone: 'enemy' }, highlight: 'red', tag: '可斜吃' },
                { r: 1, c: 2, piece: { label: '♟', tone: 'enemy' }, highlight: 'blocked', tag: '不能直吃' },
                { r: 2, c: 2, piece: { label: '♙', tone: 'self', ring: true } },
              ],
              arrows: [{ from: { r: 2, c: 2 }, to: { r: 1, c: 1 }, tone: 'red' }],
            },
          },
        ],
        rememberThis: '城堡走直、主教走斜、皇后直斜全能、國王走四周 1 格、騎士走 L 字會跳牆、士兵直走斜吃！',
      },
      {
        id: 'core',
        stepNumber: '第 3 課',
        shortTitle: '開局黃金三步',
        title: '第一步不知道走哪裡？照這三張圖就對了',
        lead: '不用背任何棋譜，開局養成這三個簡單習慣，立刻就能流暢開打：',
        cards: [
          {
            heading: '1. 先把正中間的士兵往前推 2 格',
            plainExplanation:
              '開局先推國王或皇后正前方的士兵前進 2 格，既佔領棋盤中央黃金地帶，又能立刻幫後面的主教與皇后打開出門路線。',
            diagram: {
              title: '圖解：第一步推中心兵前進 2 格',
              caption: '國王前的白兵首次移動直衝 2 格到中央，馬上替後方主教與皇后清出斜線通道！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              checkerboard: true,
              cells: [
                { r: 0, c: 2, highlight: 'green', tag: '搶中央' },
                { r: 2, c: 2, piece: { label: '♙', tone: 'self', ring: true } },
                { r: 3, c: 1, piece: { label: '♕', tone: 'self' } },
                { r: 3, c: 2, piece: { label: '♔', tone: 'self' } },
                { r: 3, c: 3, piece: { label: '♗', tone: 'self' } },
              ],
              arrows: [{ from: { r: 2, c: 2 }, to: { r: 0, c: 2 }, tone: 'green' }],
            },
          },
          {
            heading: '2. 趁早派出騎士與主教到中場作戰',
            plainExplanation:
              '不要一直只推小兵！開局前幾步盡快把兩隻騎士和兩隻主教移往棋盤中央附近，讓主力部隊一起聯手控場。',
          },
          {
            heading: '3. 清空角落路線，用「王車易位」把國王藏進保護傘',
            plainExplanation:
              '把國王與城堡中間的棋子移出後，就能一步完成「王車易位」，讓國王躲進邊角安全處、同時把城堡拉進中央參戰！',
          },
        ],
        rememberThis: '開局三步驟：推中心兵 → 出動騎士主教 → 幫國王找安全避風港。',
      },
      {
        id: 'special',
        stepNumber: '第 4 課',
        shortTitle: '三大特殊規則',
        title: '新手必懂的 3 個特殊動作（全附圖解）',
        lead: '西洋棋有三個特別動作，看懂下面三張圖，實戰遇到時就能輕鬆使出絕招：',
        cards: [
          {
            heading: '1. 士兵衝到底線大變身（升變）',
            plainExplanation:
              '只要你的士兵一路走到最上面那一排（敵方底線），立刻免費變身成「皇后、城堡、主教或騎士」任一種！大多數情況直接選最強的「皇后」，就算原本的皇后還在場上，也能同時擁有兩位皇后！',
            diagram: {
              title: '圖解：士兵踏上最頂排，免費變身成皇后！',
              caption: '白兵往前跨進最頂排（金圈），立刻進化成全場最強的白皇后！',
              kind: 'grid',
              rows: 3,
              cols: 3,
              checkerboard: true,
              cells: [
                { r: 0, c: 1, piece: { label: '♕', tone: 'self', ring: true }, highlight: 'gold', tag: '變皇后' },
                { r: 1, c: 1, piece: { label: '♙', tone: 'self' } },
              ],
              arrows: [{ from: { r: 1, c: 1 }, to: { r: 0, c: 1 }, tone: 'gold' }],
            },
          },
          {
            heading: '2. 國王與城堡合體換位（王車易位）',
            plainExplanation:
              '當國王和其中一隻城堡「整盤都還沒動過」、兩者之間完全清空、且國王目前沒被將軍、經過的格子也沒被敵人攻擊時，一步讓國王往城堡走 2 格，同時城堡自動跳到國王另一側護駕！',
            diagram: {
              title: '圖解：王車易位（一步同時保護國王＋出動城堡）',
              caption: '白王與右方城堡都沒動過且中間全空時，白王往右走 2 格、城堡同時跳到國王左邊！',
              kind: 'sequence',
              sequenceSteps: [
                {
                  label: '易位前',
                  items: [
                    { text: '♔ 國王', tone: 'self' },
                    { text: '空', tone: 'empty' },
                    { text: '空', tone: 'empty' },
                    { text: '♖ 城堡', tone: 'self' },
                  ],
                },
                {
                  label: '易位後',
                  items: [
                    { text: '空', tone: 'empty' },
                    { text: '♖ 城堡', tone: 'self' },
                    { text: '♔ 國王', tone: 'self' },
                    { text: '空', tone: 'empty' },
                  ],
                },
              ],
            },
          },
          {
            heading: '3. 吃過路兵（當回合攔截剛衝 2 格的敵兵）',
            plainExplanation:
              '當你的白兵已站到對方半場第 5 排，隔壁列的黑兵首次一口氣往前衝 2 格、停在你的白兵正旁邊時，你可以在「緊接著的這 1 回合」斜走 1 格落在它剛剛跨過的空格裡，直接把那顆黑兵抓走！過了這回合就不能再補吃。',
            diagram: {
              title: '圖解：吃過路兵（斜跨到敵兵剛跳過的空格）',
              caption: '黑兵剛從上方一步衝 2 格停到白兵身邊；白兵立刻往右前斜移進紅虛框，順手把旁邊的黑兵移除！',
              kind: 'grid',
              rows: 3,
              cols: 4,
              checkerboard: true,
              cells: [
                { r: 0, c: 2, highlight: 'gold', tag: '原點' },
                { r: 1, c: 2, highlight: 'red', tag: '斜移落地' },
                { r: 2, c: 1, piece: { label: '♙', tone: 'self', ring: true } },
                { r: 2, c: 2, piece: { label: '♟', tone: 'enemy' }, tag: '被攔截' },
              ],
              arrows: [
                { from: { r: 0, c: 2 }, to: { r: 2, c: 2 }, tone: 'gold' },
                { from: { r: 2, c: 1 }, to: { r: 1, c: 2 }, tone: 'red' },
              ],
            },
          },
        ],
        rememberThis: '小兵走到底變皇后、王車合體躲牆角、敵兵衝兩格擦身可馬上攔截（吃過路兵）。',
      },
    ],
    glossary: [
      {
        term: '將軍（Check）',
        plainMeaning: '國王正在被敵棋瞄準，這回合必須立刻逃走、擋住或吃掉攻擊者。',
        example: '皇后直接瞄準對方國王時就是將軍。',
      },
      {
        term: '將死（Checkmate）',
        plainMeaning: '國王正在被將軍且無計可施，遊戲立刻結束由進攻方獲勝。',
        example: '對方國王被逼在底線、所有逃生格全被封死即為將死。',
      },
      {
        term: '逼和（Stalemate）',
        plainMeaning: '輪到一方走棋時，國王「沒被將軍」，但全場所有棋子一步合法走法都沒有，直接算平手！',
        example: '領先一大堆棋子時別把對方的王完全困死又沒將軍，否則會白白變和局。',
      },
      {
        term: '升變（Promotion）',
        plainMeaning: '小兵走到棋盤最對面底線時，免費升級成皇后、城堡、主教或騎士（通常選皇后）。',
        example: '多出一個皇后往往就能直接贏下整盤棋。',
      },
      {
        term: '王車易位（Castling）',
        plainMeaning: '國王與未移動過的城堡一次完成「王走 2 格、車跳到王旁」的防守換位動作。',
        example: '開局清開王跟城堡中間的棋子，點選國王就會出現易位落點。',
      },
      {
        term: '吃過路兵（En Passant）',
        plainMeaning: '敵方小兵首次一口氣往前走 2 格、正好停在你的小兵正旁邊時，你可以立刻斜走一格把它攔截吃掉。',
        example: '必須在對方剛衝完的「立刻下一手」執行，過後就失效。',
      },
    ],
  },
};
