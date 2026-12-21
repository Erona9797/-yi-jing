import type { ZeroBasisGameGuide } from './zeroBasisRulesTypes';

export const ZERO_BASIS_RULES_PART2: Record<
  'shogi' | 'checkers' | 'othello' | 'gomoku',
  ZeroBasisGameGuide
> = {
  shogi: {
    gameType: 'shogi',
    gameName: '日本將棋',
    oneSentencePitch:
      '雙方在 9×9 木格棋盤指揮 20 顆五角形棋子對戰，最大魅力是「吃掉的敵棋會投靠你」隨時空降回戰場，衝進對手陣地還能翻面升級變強！',
    difficultyLabel: '特色鮮明・8 種棋子',
    estimatedMinutes: '約 4 分鐘讀懂',
    quickFacts: {
      whoMovesFirst: '下方「先手（棋尖朝上）」先走，雙方一人一步輪流行動',
      piecePlacement: '放在 9×9 的「方格裡」；看棋子五角形尖端指著誰，就知道是誰的棋',
      howToWin: '讓對手的「王將（玉將）」被攻擊且無路可逃也擋不住（將死／詰み）即獲勝',
    },
    chapters: [
      {
        id: 'goal',
        stepNumber: '第 1 課',
        shortTitle: '玩法與兩大特色',
        title: '沒碰過將棋？先看懂它最酷的 3 件事',
        lead: '日本將棋所有棋子都是木頭色，只要先看懂「認方向」、「吃子變手牌」、「進敵陣升級」三張圖，你就已經懂一半了！',
        cards: [
          {
            heading: '1. 怎麼分辨哪顆是我的棋？看五角形「尖端指向」！',
            plainExplanation:
              '將棋不是靠顏色分敵我，而是靠棋子的尖頭方向！尖頭朝「上」（指向對手）就是你的棋子；尖頭朝「下」（指向你）就是對手的棋子。',
            diagram: {
              title: '圖解：看棋子尖頭方向一秒辨別敵我',
              caption: '尖端朝上（進攻上方）是你方棋子；尖端朝下（攻向你）是對手棋子。',
              kind: 'sequence',
              sequenceSteps: [
                {
                  label: '己方棋子',
                  items: [
                    { text: '▲ 尖端朝上', tone: 'self' },
                    { text: '→', tone: 'arrow' },
                    { text: '往上方敵陣推進', tone: 'empty' },
                  ],
                },
                {
                  label: '敵方棋子',
                  items: [
                    { text: '▼ 尖端朝下', tone: 'enemy' },
                    { text: '→', tone: 'arrow' },
                    { text: '往下方我方推進', tone: 'empty' },
                  ],
                },
              ],
            },
          },
          {
            heading: '2. 吃掉的敵棋不會消失，而是變成你的「手牌（持駒）」！',
            plainExplanation:
              '吃掉對手棋子後，它會收進你的手牌區。之後輪到你的任何一回合，都能選擇不移動盤上棋子，改成把手中抓來的棋「空降」到棋盤上幾乎任何一個空格，立刻幫你作戰！',
            diagram: {
              title: '圖解：將棋核心循環「吃敵棋 → 變手牌 → 空降助陣」',
              caption: '吃來的敵子收在手牌區，隨時花一回合放到盤上空格，反過來對付原主人！',
              kind: 'sequence',
              sequenceSteps: [
                {
                  label: '步驟 1',
                  items: [
                    { text: '吃掉敵方「金」', tone: 'enemy' },
                    { text: '→', tone: 'arrow' },
                    { text: '收進己方手牌', tone: 'self' },
                  ],
                },
                {
                  label: '步驟 2',
                  items: [
                    { text: '花一回合', tone: 'empty' },
                    { text: '→', tone: 'arrow' },
                    { text: '空降回盤上空格', tone: 'self' },
                  ],
                },
              ],
            },
          },
          {
            heading: '3. 衝進最上面 3 排（敵陣）就能「翻面升級（升變）」',
            plainExplanation:
              '棋盤最頂端 3 橫排是對手的家（敵陣）。只要你的棋子走進這 3 排（或在裡面移動、從裡面走出），就能翻到背面露出紅字變強！',
            diagram: {
              title: '圖解：踏進最上方紅底 3 排（升變區）即可翻面變強',
              caption: '「步」跨過虛線進入最上方 3 排敵陣，翻面變成紅字「と」，走法立刻大幅強化！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              enemyZoneRows: [0, 1, 2],
              cells: [
                { r: 2, c: 2, piece: { label: 'と', tone: 'self', ring: true }, highlight: 'gold', tag: '升級！' },
                { r: 3, c: 2, piece: { label: '步', tone: 'self' } },
              ],
              arrows: [{ from: { r: 3, c: 2 }, to: { r: 2, c: 2 }, tone: 'gold' }],
            },
          },
        ],
        rememberThis: '尖頭朝上是我的、吃來的敵人可以空降回場、走進對方最上 3 排可翻面變強！',
      },
      {
        id: 'board',
        stepNumber: '第 2 課',
        shortTitle: '八種棋子分組記',
        title: '8 種棋子不用死背！看這 4 張圖秒懂',
        lead: '把 8 種棋子分成「主帥、遠程雙王牌、金銀護衛、前線三小兵」四組，每組都有走法圖解：',
        cards: [
          {
            heading: '1. 全軍主帥：玉將／王將（周圍 8 格各走 1 格）',
            plainExplanation:
              '「玉將／王將」可以往上下左右與四個斜角（共 8 個方向）每次走 1 格。被對手逼到無路可逃（將死）就輸了。玉將與金將不能翻面升級。',
            diagram: {
              title: '圖解：玉將／王將往四周 8 個方向各走 1 格',
              caption: '玉將靈活往周圍任意 1 格移動，是全軍最重要的守護核心。',
              kind: 'grid',
              rows: 3,
              cols: 3,
              cells: [
                { r: 0, c: 0, highlight: 'green' },
                { r: 0, c: 1, highlight: 'green' },
                { r: 0, c: 2, highlight: 'green' },
                { r: 1, c: 0, highlight: 'green' },
                { r: 1, c: 1, piece: { label: '玉', tone: 'self', ring: true } },
                { r: 1, c: 2, highlight: 'green' },
                { r: 2, c: 0, highlight: 'green' },
                { r: 2, c: 1, highlight: 'green' },
                { r: 2, c: 2, highlight: 'green' },
              ],
            },
          },
          {
            heading: '2. 遠程雙王牌：飛車（直衝）＆ 角行（斜衝）',
            plainExplanation:
              '「飛車」沿上下左右直線任意移動（升級成「龍」後，連四個斜角 1 格也能走！）。「角行」沿四條斜線任意移動（升級成「馬」後，連上下左右 1 格也能走！）。',
            diagram: {
              title: '圖解：飛車走十字直線（左）＆ 角行走四條斜線（右）',
              caption: '飛車掌管直線火力，角行掌管斜線遠攻，是將棋最強的兩大主力！',
              kind: 'grid',
              rows: 4,
              cols: 6,
              cells: [
                { r: 0, c: 1, highlight: 'green' },
                { r: 1, c: 1, highlight: 'green' },
                { r: 2, c: 0, highlight: 'green' },
                { r: 2, c: 1, piece: { label: '飛', tone: 'self', ring: true } },
                { r: 2, c: 2, highlight: 'green' },
                { r: 3, c: 1, highlight: 'green' },

                { r: 0, c: 3, highlight: 'green' },
                { r: 0, c: 5, highlight: 'green' },
                { r: 1, c: 4, piece: { label: '角', tone: 'self', ring: true } },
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
            heading: '3. 近戰護衛：金將（6 方向）＆ 銀將（5 方向）',
            plainExplanation:
              '「金將」往周圍走 1 格，唯獨左後斜與右後斜不能走（共 6 方向）。「銀將」走正前、左前斜、右前斜、左後斜、右後斜（共 5 方向），不能走正左、正右與正後。',
            diagram: {
              title: '圖解：金將（左・6 方向）vs 銀將（右・5 方向）',
              caption: '超好記口訣：銀、桂、香、步四種棋子翻面升級後，走法全都變成跟左邊這張「金將」一模一樣！',
              kind: 'grid',
              rows: 3,
              cols: 7,
              cells: [
                { r: 0, c: 0, highlight: 'green' },
                { r: 0, c: 1, highlight: 'green' },
                { r: 0, c: 2, highlight: 'green' },
                { r: 1, c: 0, highlight: 'green' },
                { r: 1, c: 1, piece: { label: '金', tone: 'self', ring: true } },
                { r: 1, c: 2, highlight: 'green' },
                { r: 2, c: 0, highlight: 'blocked' },
                { r: 2, c: 1, highlight: 'green' },
                { r: 2, c: 2, highlight: 'blocked' },

                { r: 0, c: 4, highlight: 'green' },
                { r: 0, c: 5, highlight: 'green' },
                { r: 0, c: 6, highlight: 'green' },
                { r: 1, c: 4, highlight: 'blocked' },
                { r: 1, c: 5, piece: { label: '銀', tone: 'self', ring: true } },
                { r: 1, c: 6, highlight: 'blocked' },
                { r: 2, c: 4, highlight: 'green' },
                { r: 2, c: 5, highlight: 'blocked' },
                { r: 2, c: 6, highlight: 'green' },
              ],
            },
          },
          {
            heading: '4. 前線三小兵：步兵、香車、桂馬（全部只往前方進攻！）',
            plainExplanation:
              '「步兵」每次只往前直走 1 格（吃子也是直吃正前方）。「香車」像單程火箭，筆直往前走任意格不能後退。「桂馬」只能往前跳兩格再往左或右偏一格，是將棋唯一能越過別人頭頂的棋子！',
            diagram: {
              title: '圖解：步（左・前 1 格）、香（中・直衝）、桂（右・前跳越子）',
              caption: '這三種棋子未升級前都只能往前進攻；桂馬即使正前方有人擋路也能直接跳過去！',
              kind: 'grid',
              rows: 4,
              cols: 6,
              cells: [
                { r: 2, c: 0, highlight: 'green', tag: '前1格' },
                { r: 3, c: 0, piece: { label: '步', tone: 'self', ring: true } },

                { r: 0, c: 2, highlight: 'green', tag: '直到底' },
                { r: 1, c: 2, highlight: 'green' },
                { r: 2, c: 2, highlight: 'green' },
                { r: 3, c: 2, piece: { label: '香', tone: 'self', ring: true } },

                { r: 1, c: 3, highlight: 'green', tag: '跳左前' },
                { r: 1, c: 5, highlight: 'green', tag: '跳右前' },
                { r: 2, c: 4, piece: { label: '步', tone: 'neutral' }, tag: '可越過' },
                { r: 3, c: 4, piece: { label: '桂', tone: 'self', ring: true } },
              ],
              arrows: [
                { from: { r: 3, c: 0 }, to: { r: 2, c: 0 }, tone: 'green' },
                { from: { r: 3, c: 2 }, to: { r: 0, c: 2 }, tone: 'green' },
                { from: { r: 3, c: 4 }, to: { r: 1, c: 5 }, tone: 'green' },
              ],
            },
          },
        ],
        rememberThis: '超省力秘訣：「銀、桂、香、步」四種棋子翻面升級後，走法全部變成跟「金將」完全一樣！',
      },
      {
        id: 'core',
        stepNumber: '第 3 課',
        shortTitle: '升變與空降規則',
        title: '什麼時候能升級？手牌空降有什麼細節？',
        lead: '看清「升級」與「空降」的三條基本規則，實戰就能順暢運用手牌：',
        cards: [
          {
            heading: '1. 進出最上 3 排（敵陣）都能選擇升級',
            plainExplanation:
              '棋盤最上面 3 排是敵陣。只要移動時「起點」或「終點」任一邊在這 3 排內，就能選擇翻面升級（玉將與金將除外）。升級後的棋子若被對手吃掉，會變回未升級模樣進入對手手牌。',
          },
          {
            heading: '2. 走到無路可走時「強制升級」',
            plainExplanation:
              '步兵與香車踏上最頂端第 1 排時前方已沒格子；桂馬踏上最頂端前 2 排時也跳不動。規則強制它們必須在此升級，才不會卡死動不了。',
            diagram: {
              title: '圖解：頂排無路可走時必須強制升級',
              caption: '步兵和香車走到最頂排（金圈）、桂馬走到頂端前 2 排，規則自動升級成金將走法！',
              kind: 'grid',
              rows: 3,
              cols: 4,
              enemyZoneRows: [0, 1],
              cells: [
                { r: 0, c: 1, highlight: 'gold', tag: '步香必升' },
                { r: 1, c: 1, piece: { label: '步', tone: 'self', ring: true } },
                { r: 1, c: 3, highlight: 'gold', tag: '桂必升' },
                { r: 2, c: 2, piece: { label: '桂', tone: 'self', ring: true } },
              ],
              arrows: [
                { from: { r: 1, c: 1 }, to: { r: 0, c: 1 }, tone: 'gold' },
                { from: { r: 2, c: 2 }, to: { r: 1, c: 3 }, tone: 'gold' },
              ],
            },
          },
          {
            heading: '3. 空降手牌（打入）當下以「未升級」狀態落下',
            plainExplanation:
              '即使直接把棋子空降進最上方 3 排的空格，落下去的那一回合也不能馬上升級，必須等到下一回合在盤上移動一步時才能翻面升級。',
          },
        ],
        rememberThis: '進出最上 3 排就能升級，空降當回合先以原貌落下，步／香／桂衝到底會強制升級。',
      },
      {
        id: 'special',
        stepNumber: '第 4 課',
        shortTitle: '兩條必知禁手',
        title: '空降「步兵」時絕不能犯的兩條禁手',
        lead: '手牌裡常常會拿到很多「步兵」，空降步兵時看懂這兩張圖就好（系統也會幫你擋掉不合法格）：',
        cards: [
          {
            heading: '1. 二步（同一條直線不能出現兩顆自己的普通步兵）',
            plainExplanation:
              '如果某一條直行上已經站著你的一顆「未升級步兵」，就禁止把手牌另一顆步兵空降到這條直行任何格子！若原本的步兵已升級成「と」，則不受限制。',
            warning: '點選手牌步兵準備空降時，系統會自動隱藏不能投放的直行。',
            diagram: {
              title: '圖解：禁止「二步」（同直行不能有兩顆己方普通步兵）',
              caption: '中間那條直行已經站著己方「步」，所以整條直行標紅叉禁止再空降步兵；左右兩條直行都能安心空降！',
              kind: 'grid',
              rows: 4,
              cols: 3,
              cells: [
                { r: 0, c: 1, highlight: 'blocked', tag: '二步禁' },
                { r: 1, c: 0, highlight: 'green', tag: '可空降' },
                { r: 1, c: 1, highlight: 'blocked', tag: '二步禁' },
                { r: 1, c: 2, highlight: 'green', tag: '可空降' },
                { r: 2, c: 1, piece: { label: '步', tone: 'self', ring: true }, tag: '已有步' },
                { r: 3, c: 1, highlight: 'blocked', tag: '二步禁' },
              ],
            },
          },
          {
            heading: '2. 打步詰（不能空降步兵一步直接將死對手）',
            plainExplanation:
              '規則禁止把手牌「步兵」直接空降在敵方王將正前方並立刻造成「將死」。但如果是盤上原本的步兵往前走一步將死，或是空降步兵只是將軍（對方逃得掉），則完全合法！',
            diagram: {
              title: '圖解：禁止「打步詰」（空降步兵一步絕殺）',
              caption: '敵方「王」已經被堵死退路，此時若從手牌直接空降一顆「步」到正前方立刻將死（紅叉），屬於犯規！',
              kind: 'grid',
              rows: 3,
              cols: 3,
              cells: [
                { r: 0, c: 0, piece: { label: '香', tone: 'enemy' } },
                { r: 0, c: 1, piece: { label: '王', tone: 'enemy' }, highlight: 'gold' },
                { r: 0, c: 2, piece: { label: '香', tone: 'enemy' } },
                { r: 1, c: 1, highlight: 'blocked', tag: '禁空降步' },
                { r: 2, c: 1, piece: { label: '金', tone: 'self' }, tag: '保護' },
              ],
            },
          },
        ],
        rememberThis: '空降步兵看兩點：同一條直行別放兩顆普通步兵、不能靠空降步兵直接一步絕殺。',
      },
    ],
    glossary: [
      {
        term: '持駒（手牌）',
        plainMeaning: '你吃掉的對手棋子不會消失，而是變成你的儲備棋子放在棋盤旁，隨時可花一回合放回棋盤。',
        example: '吃掉敵方飛車後，它就變成你的強力持駒！',
      },
      {
        term: '打入（空降）',
        plainMeaning: '輪到你時不移動盤上的棋，改成把手牌區的棋子直接放進棋盤上的空格。',
        example: '把持駒中的金將打入敵王正前方，常常能一舉致勝。',
      },
      {
        term: '升變（成駒）',
        plainMeaning: '棋子進出對方最後 3 排（敵陣）時，翻到背面露出紅字，獲得更強的走法。',
        example: '步兵升變後變成「と」，走法直接升級成金將！',
      },
      {
        term: '詰み（將死）',
        plainMeaning: '對「將死」的專稱：對方王將被攻擊且逃不掉、擋不住也吃不掉攻擊者，立刻獲勝。',
        example: '用金將貼在王將正前方且有隊友保護，讓敵王四周封死，就是常見的「頭金詰み」。',
      },
      {
        term: '二步',
        plainMeaning: '同一條直行上出現兩顆自己未升變的「步兵」，屬於將棋禁止的犯規動作。',
        example: '空降步兵前先看那條直線上自己是不是已經有步兵了。',
      },
      {
        term: '千日手',
        plainMeaning: '同一盤面重複出現 4 次的和局狀況；若是一方不斷重複將軍造成，則判進攻方違規敗。',
        example: '雙方來回重複同樣的走法達 4 次就會判和。',
      },
    ],
  },

  checkers: {
    gameType: 'checkers',
    gameName: '國際跳棋',
    oneSentencePitch:
      '所有棋子只在 8×8 棋盤的「深色斜格」上斜著移動，靠跨越對手棋子落地來吃子，而且「能吃就一定要跳吃」，吃光對手或困死對手就贏！',
    difficultyLabel: '規則超單純・節奏明快',
    estimatedMinutes: '約 2 分鐘讀懂',
    quickFacts: {
      whoMovesFirst: '下方「白棋」先走，雙方一人一步輪流移動（連跳時同一回合跳完）',
      piecePlacement: '全部 24 顆棋子只站在「深色方格」裡，淺色方格永遠空著',
      howToWin: '吃光對手全部 12 顆棋子，或讓對手輪到時一步都走不了即獲勝',
    },
    chapters: [
      {
        id: 'goal',
        stepNumber: '第 1 課',
        shortTitle: '玩法與目標',
        title: '跳棋怎麼玩？只走深色斜格、跨過去就吃掉！',
        lead: '國際跳棋全場只有「普通棋」與「王棋」兩種身分，沒有複雜兵種，看這兩張圖就能立刻開玩：',
        cards: [
          {
            heading: '1. 只看「深色格」：淺色格永遠不會踏進去',
            plainExplanation:
              '整個 8×8 棋盤由深淺方格交錯組成，但淺色格只是背景間隔，雙方所有棋子整盤都只站在「深色方格」上，所以每一步移動都是走斜線！',
            diagram: {
              title: '圖解：只走深色斜格，淺色格絕不進入',
              caption: '白棋站在深色格，只能斜向移往上方相鄰的兩個深色綠點，上下左右的淺色格全標紅叉不能走！',
              kind: 'grid',
              rows: 3,
              cols: 3,
              checkerboard: true,
              cells: [
                { r: 0, c: 0, highlight: 'green', tag: '斜前左' },
                { r: 0, c: 1, highlight: 'blocked' },
                { r: 0, c: 2, highlight: 'green', tag: '斜前右' },
                { r: 1, c: 0, highlight: 'blocked' },
                { r: 1, c: 1, piece: { label: '白', tone: 'self', ring: true } },
                { r: 1, c: 2, highlight: 'blocked' },
                { r: 2, c: 0, highlight: 'blocked', tag: '不後退' },
                { r: 2, c: 2, highlight: 'blocked', tag: '不後退' },
              ],
              arrows: [
                { from: { r: 1, c: 1 }, to: { r: 0, c: 0 }, tone: 'green' },
                { from: { r: 1, c: 1 }, to: { r: 0, c: 2 }, tone: 'green' },
              ],
            },
          },
          {
            heading: '2. 普通棋只往斜前方走 1 格，不能往後退',
            plainExplanation:
              '開局時你的 12 顆圓棋全都是普通棋，每次只能往左前方或右前方斜走 1 格到空的深色格。在升級成「王棋」之前，普通棋絕不能往後退。',
          },
          {
            heading: '3. 怎麼算贏？吃光敵棋，或把敵人堵到沒步可走！',
            plainExplanation:
              '只要把對手全部 12 顆棋子跳吃清光，或輪到對手時他每一顆棋都被堵死、沒有任何合法步，你就直接獲勝！',
          },
        ],
        rememberThis: '只走深色格、普通棋只往斜前方走 1 格，吃光敵人或把敵人堵死就贏！',
      },
      {
        id: 'board',
        stepNumber: '第 2 課',
        shortTitle: '跳吃與強制規則',
        title: '三大核心鐵則：「跳吃」、「強制必吃」與「連跳」',
        lead: '國際跳棋最好玩也最刺激的精華都在這三張圖裡：',
        cards: [
          {
            heading: '1. 怎麼吃敵人？斜向跨過對方落地！',
            plainExplanation:
              '當你的斜前方緊貼一顆敵棋、且敵棋正後方的下一格是空的，你就可以斜向跨過去落在那個空格，同時把中間被跨過的敵棋吃離棋盤！',
            diagram: {
              title: '圖解：斜向跨過敵棋落地並吃子',
              caption: '白棋斜前方緊貼黑棋且後面有空深色格，直接跨越落地到紅虛框，吃掉中間的黑棋！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              checkerboard: true,
              cells: [
                { r: 0, c: 3, highlight: 'red', tag: '落地吃' },
                { r: 1, c: 2, piece: { label: '黑', tone: 'enemy' }, highlight: 'gold', tag: '被吃' },
                { r: 2, c: 1, piece: { label: '白', tone: 'self', ring: true } },
              ],
              arrows: [{ from: { r: 2, c: 1 }, to: { r: 0, c: 3 }, tone: 'red' }],
            },
          },
          {
            heading: '2. 鐵則：有吃必吃（強制跳吃）！',
            plainExplanation:
              '輪到你時，只要場上有任何一顆己方棋子可以跳吃對手，你就「必須執行跳吃」，不能改走其他普通步！',
            warning: '看到盤上某些棋子暫時點不動，就是因為場上有棋子觸發了「強制跳吃」，先看紅框跳吃目標！',
            diagram: {
              title: '圖解：能吃就一定要吃，普通步會被鎖住',
              caption: '右前方有可跳吃的黑棋，因此往左前方走普通空格（紅叉）會被規則禁止，必須往右跳吃！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              checkerboard: true,
              cells: [
                { r: 0, c: 3, highlight: 'red', tag: '必須跳這' },
                { r: 1, c: 2, piece: { label: '黑', tone: 'enemy' }, highlight: 'gold' },
                { r: 1, c: 0, highlight: 'blocked', tag: '禁普通走' },
                { r: 2, c: 1, piece: { label: '白', tone: 'self', ring: true } },
              ],
              arrows: [{ from: { r: 2, c: 1 }, to: { r: 0, c: 3 }, tone: 'red' }],
            },
          },
          {
            heading: '3. 連續跳吃（同一回合一口氣雙殺、三殺！）',
            plainExplanation:
              '跳吃一顆敵棋落地後，如果從新位置還能繼續斜跳下一顆敵棋，就必須在「同一回合內」連續跳完，直到沒辦法再跳為止！',
            diagram: {
              title: '圖解：連續跳吃雙殺！',
              caption: '白棋先往右前跳吃第 1 顆黑棋，落地後緊接著立刻往左前再跳吃第 2 顆黑棋，一回合連收兩子！',
              kind: 'grid',
              rows: 5,
              cols: 5,
              checkerboard: true,
              cells: [
                { r: 0, c: 1, highlight: 'red', tag: '第2跳' },
                { r: 1, c: 2, piece: { label: '黑', tone: 'enemy' }, highlight: 'gold', tag: '吃2' },
                { r: 2, c: 3, highlight: 'gold', tag: '第1跳' },
                { r: 3, c: 2, piece: { label: '黑', tone: 'enemy' }, highlight: 'gold', tag: '吃1' },
                { r: 4, c: 1, piece: { label: '白', tone: 'self', ring: true } },
              ],
              arrows: [
                { from: { r: 4, c: 1 }, to: { r: 2, c: 3 }, tone: 'red' },
                { from: { r: 2, c: 3 }, to: { r: 0, c: 1 }, tone: 'red' },
              ],
            },
          },
        ],
        rememberThis: '斜前方敵子後面有空就能跳過去吃；只要能吃就一定要吃，落地還能吃就要連跳！',
      },
      {
        id: 'core',
        stepNumber: '第 3 課',
        shortTitle: '加冕成王棋',
        title: '衝到對方底線就加冕變身「♛ 王棋」！',
        lead: '普通棋一直往前推進的最大獎勵，就是抵達最頂排戴上皇冠成為全場最強的「王棋」：',
        cards: [
          {
            heading: '1. 抵達最上面一排立刻加冕成王',
            plainExplanation:
              '只要你的任何一顆普通白棋走到棋盤最頂排（對手底線），它會立刻戴上皇冠升級成「♛ 王棋」。',
          },
          {
            heading: '2. 王棋有多強？前後四個斜角全部解鎖！',
            plainExplanation:
              '升級成王棋後，往「左上、右上、左下、右下」四個斜方向都能自由移動 1 格，也能往背後斜向回頭跳吃敵人！',
            diagram: {
              title: '圖解：王棋解鎖「前後四個斜角」移動與跳吃',
              caption: '戴上皇冠的王棋不再受限於只能往前走，四個斜向都能攻守自如！',
              kind: 'grid',
              rows: 3,
              cols: 3,
              checkerboard: true,
              cells: [
                { r: 0, c: 0, highlight: 'green', tag: '前左' },
                { r: 0, c: 2, highlight: 'green', tag: '前右' },
                { r: 1, c: 1, piece: { label: '♛', tone: 'self', ring: true } },
                { r: 2, c: 0, highlight: 'green', tag: '後左' },
                { r: 2, c: 2, highlight: 'green', tag: '後右' },
              ],
              arrows: [
                { from: { r: 1, c: 1 }, to: { r: 0, c: 0 }, tone: 'green' },
                { from: { r: 1, c: 1 }, to: { r: 0, c: 2 }, tone: 'green' },
                { from: { r: 1, c: 1 }, to: { r: 2, c: 0 }, tone: 'green' },
                { from: { r: 1, c: 1 }, to: { r: 2, c: 2 }, tone: 'green' },
              ],
            },
          },
        ],
        rememberThis: '走到對手底線就變王棋，從此往前、往後四個斜角都能走也能跳吃！',
      },
      {
        id: 'special',
        stepNumber: '第 4 課',
        shortTitle: '新手必勝小習慣',
        title: '初學者馬上變強的 3 個簡單技巧',
        lead: '看懂這張防守保護圖與三個習慣，馬上就能大幅降低送子失誤：',
        cards: [
          {
            heading: '1. 貼著棋盤邊緣或身後靠隊友，對手永遠跳不過去！',
            plainExplanation:
              '跳吃必須「背後有空格可落地」。所以貼著左右邊界牆壁的棋子，或是背後緊靠自己隊友的棋子，對手完全沒有落地空間，絕對吃不掉！',
            diagram: {
              title: '圖解：靠牆＋隊友護背，打造無敵防線',
              caption: '最左邊白棋緊貼牆壁（無處落地）、中間白棋背後緊貼己方隊友（堵住落點），黑棋完全跳不過去！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              checkerboard: true,
              cells: [
                { r: 1, c: 1, piece: { label: '黑', tone: 'enemy' } },
                { r: 2, c: 0, piece: { label: '白', tone: 'self', ring: true }, tag: '靠牆穩' },
                { r: 2, c: 2, piece: { label: '白', tone: 'self', ring: true }, tag: '有人護' },
                { r: 3, c: 3, piece: { label: '白', tone: 'self' }, highlight: 'gold', tag: '擋落點' },
              ],
            },
          },
          {
            heading: '2. 死守自己最底排，阻止對手加冕王棋',
            plainExplanation:
              '自己最底下那排的棋子不要太早全部移走！留住守門員，對手的普通棋就沒辦法踩到底線變王棋。',
          },
          {
            heading: '3. 善用「有吃必吃」設陷阱反殺',
            plainExplanation:
              '有時故意送 1 顆棋逼對手強制跳吃進壞位置，下一回合換你一口氣連跳反吃 2 顆！',
          },
        ],
        rememberThis: '守住底線別讓對手升王、棋子靠牆或互相護背、善用有吃必吃設連跳陷阱！',
      },
    ],
    glossary: [
      {
        term: '強制跳吃（有吃必吃）',
        plainMeaning: '只要有棋子可以跳吃敵人，該回合就必須執行跳吃，不能選擇走普通步。',
        example: '這也是國際跳棋戰術的核心，可以逼迫對手走進你的連跳陷阱。',
      },
      {
        term: '連跳（多段跳吃）',
        plainMeaning: '跳吃落地後若該棋子還能繼續斜跳下一顆敵子，同一回合必須連續跳完。',
        example: '一回合內連續跳吃 2～3 顆往往直接逆轉整盤勝負。',
      },
      {
        term: '王棋（加冕）',
        plainMeaning: '普通棋子抵達對方最底排後升級成戴皇冠的王棋，解鎖「往後斜走與往後跳吃」能力。',
        example: '殘局誰先擁有多顆王棋，幾乎就能鎖定勝局。',
      },
    ],
  },

  othello: {
    gameType: 'othello',
    gameName: '黑白棋',
    oneSentencePitch:
      '在 8×8 格子上放一顆新棋，把對手的棋「像夾心餅乾一樣夾在中間」就能整排翻成你的顏色！最後比誰盤面棋子數量最多就贏！',
    difficultyLabel: '1 分鐘學會・翻盤超爽',
    estimatedMinutes: '約 2 分鐘讀懂',
    quickFacts: {
      whoMovesFirst: '「黑棋」先下；開局正中央已固定放好 2 黑 2 白四顆棋',
      piecePlacement: '下在 8×8 棋盤的「方格裡」，且放下去必須至少能夾翻 1 顆對手棋子',
      howToWin: '64 格下滿或雙方都無處可下時結束，誰的顏色棋子「數量較多」就獲勝',
    },
    chapters: [
      {
        id: 'goal',
        stepNumber: '第 1 課',
        shortTitle: '玩法與核心規則',
        title: '黑白棋只靠一條規則：「夾心餅乾翻色」！',
        lead: '沒有不同兵種、棋子放下也不會走路，唯一的動作就是「兩頭夾住對手，把中間全翻成自己顏色」：',
        cards: [
          {
            heading: '1. 開局正中央已擺好 4 顆棋，黑棋先下！',
            plainExplanation:
              '遊戲開始時正中央斜放著 2 黑 2 白。輪到黑棋第一步，盤面上剛好有 4 個能夾住白棋的綠點可以落子！',
            diagram: {
              title: '圖解：開局正中央 4 顆與黑棋首手 4 個合法落點',
              caption: '黑棋下在任一綠點，都會與原本的黑棋把一顆白棋夾在中間並立刻翻成黑棋！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              cells: [
                { r: 0, c: 1, highlight: 'green' },
                { r: 1, c: 0, highlight: 'green' },
                { r: 1, c: 1, piece: { label: '白', tone: 'enemy' } },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 2, piece: { label: '白', tone: 'enemy' } },
                { r: 2, c: 3, highlight: 'green' },
                { r: 3, c: 2, highlight: 'green' },
              ],
            },
          },
          {
            heading: '2. 哪裡可以下？一定要能「夾得住對手」！',
            plainExplanation:
              '新放下的棋子必須和「原本就在盤上的另一顆同色棋子」連成直線（橫、直、斜皆可），且中間連續夾著 1 顆以上對手棋子（不能隔空格）。放下去後，中間被夾住的敵棋立刻全翻成你的顏色！',
            diagram: {
              title: '圖解：什麼是「夾心餅乾翻色」？',
              caption: '黑棋落到最右邊空位，與左邊黑棋把兩顆白棋夾住，兩顆白棋瞬間全翻成黑棋！',
              kind: 'sequence',
              sequenceSteps: [
                {
                  label: '落子前',
                  items: [
                    { text: '黑', tone: 'self' },
                    { text: '白', tone: 'enemy' },
                    { text: '白', tone: 'enemy' },
                    { text: '下這！', tone: 'empty' },
                  ],
                },
                {
                  label: '翻色後',
                  items: [
                    { text: '黑', tone: 'self' },
                    { text: '黑', tone: 'self' },
                    { text: '黑', tone: 'self' },
                    { text: '黑', tone: 'self' },
                  ],
                },
              ],
            },
          },
          {
            heading: '3. 一步落子可以同時翻「好幾個方向」！',
            plainExplanation:
              '只要你放進去的這 1 顆黑棋，同時在橫排、直線或斜線都夾住了白棋，所有方向上被夾住的白棋都會在這一瞬間全部翻成黑棋！',
            diagram: {
              title: '圖解：一步同時夾翻橫線＋斜線！',
              caption: '黑棋下在右下角紅虛框時，同時橫向夾住白棋、斜向也夾住白棋，兩顆白棋一口氣全變黑！',
              kind: 'grid',
              rows: 3,
              cols: 3,
              cells: [
                { r: 0, c: 0, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 1, piece: { label: '白', tone: 'enemy' }, highlight: 'gold', tag: '斜翻' },
                { r: 2, c: 0, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 1, piece: { label: '白', tone: 'enemy' }, highlight: 'gold', tag: '橫翻' },
                { r: 2, c: 2, highlight: 'red', tag: '下這！' },
              ],
              arrows: [
                { from: { r: 2, c: 2 }, to: { r: 0, c: 0 }, tone: 'red' },
                { from: { r: 2, c: 2 }, to: { r: 2, c: 0 }, tone: 'red' },
              ],
            },
          },
        ],
        rememberThis: '放棋必須跟自己原本的棋把對手夾在中間（橫直斜皆可），夾住的全翻成你的顏色！',
      },
      {
        id: 'board',
        stepNumber: '第 2 課',
        shortTitle: '跳過與結束判定',
        title: '沒地方夾對手怎麼辦？怎樣算結束？',
        lead: '黑白棋只有這兩條特殊流程規則，看圖秒懂：',
        cards: [
          {
            heading: '1. 無處可下時：強制跳過（Pass），換對手連續下！',
            plainExplanation:
              '輪到你時，如果整個棋盤找不到任何一格能夾翻對手的棋，就必須自動跳過這回合，換對手繼續下！有時甚至會被對手連續下好幾步。',
            diagram: {
              title: '圖解：沒地方夾對手時自動跳過回合',
              caption: '被迫跳過非常吃虧，所以平常盡量讓自己保持多一點合法綠點！',
              kind: 'sequence',
              sequenceSteps: [
                {
                  label: '無步可下',
                  items: [
                    { text: '輪到你', tone: 'self' },
                    { text: '→', tone: 'arrow' },
                    { text: '全盤 0 個夾翻格', tone: 'empty' },
                    { text: '→', tone: 'arrow' },
                    { text: '跳過換對手連下', tone: 'enemy' },
                  ],
                },
              ],
            },
          },
          {
            heading: '2. 什麼時候遊戲結束並決勝負？',
            plainExplanation:
              '三種情況會立刻結算：(1) 64 格全部下滿；(2) 其中一方棋子被翻光變 0 顆；(3) 雙方連續都無處可下。最後直接比黑白數量，顆數多者勝！',
          },
        ],
        rememberThis: '沒地方夾對手就跳過回合；棋盤下滿或雙方都沒步可下時，數誰棋子多誰贏！',
      },
      {
        id: 'core',
        stepNumber: '第 3 課',
        shortTitle: '最強位置：四個角',
        title: '必學第一神招：搶「四個頂角」、避開「危險鄰格」！',
        lead: '看懂下面這張圖，你就瞬間超越大多數初學者：',
        cards: [
          {
            heading: '1. 無敵寶地：棋盤最外圍的 4 個頂角',
            plainExplanation:
              '因為夾翻需要「兩頭都夾住」，佔到左上、右上、左下、右下這 4 個頂角的棋子，兩面都貼著牆壁，對手永遠不可能從另一頭把你夾住！佔住頂角就成為一輩子翻不走的無敵堡壘。',
          },
          {
            heading: '2. 超級禁區：頂角還沒被佔前，別下在緊貼它的 3 個危險格！',
            plainExplanation:
              '緊貼著空頂角的 3 個格子（尤其是斜內角那 1 格）是超級陷阱！你一放進去，等於親手架橋讓對手下一步直接飛進頂角搶走無敵堡壘！',
            diagram: {
              title: '圖解：黃金頂角（綠）vs 頂角旁邊三大陷阱格（紅叉）',
              caption: '左上頂角（黃金角）永遠翻不回去；頂角還空著時，千萬別先踩進周圍 3 個紅叉危險格送角給對手！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              cells: [
                { r: 0, c: 0, highlight: 'green', tag: '黃金角' },
                { r: 0, c: 1, highlight: 'blocked', tag: '送角危' },
                { r: 1, c: 0, highlight: 'blocked', tag: '送角危' },
                { r: 1, c: 1, highlight: 'blocked', tag: '大陷阱' },
                { r: 2, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 3, piece: { label: '白', tone: 'enemy' } },
                { r: 3, c: 2, piece: { label: '白', tone: 'enemy' } },
                { r: 3, c: 3, piece: { label: '黑', tone: 'self' } },
              ],
            },
          },
        ],
        rememberThis: '搶 4 個頂角就穩大半！頂角還沒被搶前，盡量忍住不要下在緊貼頂角的 3 個危險格。',
      },
      {
        id: 'special',
        stepNumber: '第 4 課',
        shortTitle: '前中後盤心法',
        title: '為什麼前期「少翻一點」反而更容易贏？',
        lead: '黑白棋是最後才算總數的遊戲，前期領先不代表穩贏，靠頂角尾盤翻盤才是王道：',
        cards: [
          {
            heading: '1. 前期少翻子、把外圍留給對手',
            plainExplanation:
              '開局若急著每步翻超多顆，你把盤面撐得很大，結果對手到處都有地方可以夾你，反而是你被迫無處可下、只能去踩頂角旁邊的危險格！前期保持少而集中，反而會逼對手先送頂角給你。',
          },
          {
            heading: '2. 尾盤靠頂角連出整條「無敵穩定邊」大逆轉！',
            plainExplanation:
              '一旦佔到頂角，貼著這個頂角一路延伸出去的同色邊線棋子，也全都變成對手翻不動的「穩定子」，最後 15 步就能瞬間把落後 20 顆的局勢一口氣反轉！',
            diagram: {
              title: '圖解：從頂角連出的整排「穩定子」永遠翻不走！',
              caption: '黑棋佔下左上角後，沿著頂排與左排緊連出去的每一顆黑棋（金圈）都像銅牆鐵壁，對手永遠翻不回來！',
              kind: 'grid',
              rows: 4,
              cols: 4,
              cells: [
                { r: 0, c: 0, piece: { label: '黑', tone: 'self', ring: true }, highlight: 'gold', tag: '穩角' },
                { r: 0, c: 1, piece: { label: '黑', tone: 'self' }, highlight: 'gold', tag: '穩邊' },
                { r: 0, c: 2, piece: { label: '黑', tone: 'self' }, highlight: 'gold', tag: '穩邊' },
                { r: 1, c: 0, piece: { label: '黑', tone: 'self' }, highlight: 'gold', tag: '穩邊' },
                { r: 2, c: 0, piece: { label: '黑', tone: 'self' }, highlight: 'gold', tag: '穩邊' },
                { r: 1, c: 1, piece: { label: '白', tone: 'enemy' } },
                { r: 2, c: 2, piece: { label: '白', tone: 'enemy' } },
              ],
            },
          },
        ],
        rememberThis: '前期別貪翻太多子，逼對手先走危險格、搶下頂角，尾盤就能連成穩定邊大逆轉！',
      },
    ],
    glossary: [
      {
        term: '夾翻（翻色）',
        plainMeaning: '新放的棋子與原本同色棋子把對手的棋夾成一條直線，被夾住的敵棋全部翻轉成己方顏色。',
        example: '一次落子可能同時在橫、直、斜多個方向觸發夾翻。',
      },
      {
        term: '穩定子',
        plainMeaning: '已經絕對不可能再被對手翻回來的棋子（最經典的就是 4 個頂角，以及緊連著己方頂角的整排邊線棋）。',
        example: '當你的穩定子超過 33 顆時，就算還沒下完你也已經確定必勝！',
      },
      {
        term: '危險格（C 位／X 位）',
        plainMeaning: '緊貼著空頂角的那 3 格（橫鄰、直鄰叫 C 位，斜內角叫 X 位）。太早下在這裡常會白白把頂角拱手讓人。',
        example: '看到綠點出現在頂角斜內側時，如果還有別的格可下，先忍住別點它！',
      },
      {
        term: '行動力',
        plainMeaning: '輪到你時棋盤上「有幾個合法位置可以下」。合法選擇越多，你就越不會被迫下進陷阱格。',
        example: '讓對手無處可下（逼他 Pass）是黑白棋極強的控制手段。',
      },
    ],
  },

  gomoku: {
    gameType: 'gomoku',
    gameName: '五子棋',
    oneSentencePitch:
      '黑白雙方輪流在 15×15 的線交叉點上放棋子，誰最先把「5 顆同色棋子」連成一條直線（橫、直、斜皆算）就立刻獲勝！',
    difficultyLabel: '最輕鬆入門・30 秒上手',
    estimatedMinutes: '約 2 分鐘讀懂',
    quickFacts: {
      whoMovesFirst: '「黑棋」先下（開局通常落在正中央的「天元」黑點）',
      piecePlacement: '放在 15×15 橫線與直線的「交叉點」上，放下去就不再移動也不吃子',
      howToWin: '率先把 5 顆同色棋子在橫、直、左斜或右斜任一方向連續排成一條線，立刻獲勝',
    },
    chapters: [
      {
        id: 'goal',
        stepNumber: '第 1 課',
        shortTitle: '玩法與勝負',
        title: '五子棋規則只有一句話：先連成五顆就贏！',
        lead: '完全沒有吃子、沒有不同兵種，只要比誰先連成 5 顆一直線！',
        cards: [
          {
            heading: '1. 一人一步把棋子放在空白交叉點上',
            plainExplanation:
              '黑棋先放第 1 顆，接著白棋放 1 顆，雙方輪流在空交叉點落子。棋子放下後不會走路，也不會被吃掉。',
          },
          {
            heading: '2. 橫、直、左斜、右斜任一方向連滿 5 顆立刻勝利！',
            plainExplanation:
              '只要 5 顆同色棋子在橫線、直線、左上到右下斜線、或右上到左下斜線連續排在一起（中間沒斷開也沒被對方棋隔開），連成第 5 顆的瞬間立刻獲勝！',
            diagram: {
              title: '圖解：四個方向連成 5 顆即勝（橫、直、斜皆可）',
              caption: '這條斜線已經連成 4 顆黑棋，只要落子補上右下角紅虛框第 5 顆，立刻獲勝！',
              kind: 'intersection',
              rows: 5,
              cols: 5,
              cells: [
                { r: 0, c: 0, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 3, c: 3, piece: { label: '黑', tone: 'self' } },
                { r: 4, c: 4, highlight: 'red', tag: '第5顆勝' },
              ],
              arrows: [{ from: { r: 0, c: 0 }, to: { r: 4, c: 4 }, tone: 'red' }],
            },
          },
        ],
        rememberThis: '黑先白後放交叉點，橫直斜任一方向先連成 5 顆就贏！',
      },
      {
        id: 'board',
        stepNumber: '第 2 課',
        shortTitle: '認識關鍵棋型',
        title: '新手必懂三大形狀：活三、衝四、活四（全圖解）',
        lead: '五子棋想守住對手、打出必勝招，關鍵全在「數兩頭有沒有被堵住」！直接看下面三張圖：',
        cards: [
          {
            heading: '1. 活三：3 顆連在一起，而且「兩頭都是空的」',
            plainExplanation:
              '左右兩端都沒有被對手擋住的 3 連子叫做「活三」。看到對手走出活三必須立刻堵住其中一頭，否則下一步他就會變成無法阻擋的「活四」！',
            diagram: {
              title: '圖解：活三（兩頭皆空，必須立刻堵！）',
              caption: '中間 3 顆黑棋左右兩端全空（綠點），白棋若不馬上堵住一邊，黑棋下一手就變必勝活四！',
              kind: 'intersection',
              rows: 3,
              cols: 7,
              cells: [
                { r: 1, c: 1, highlight: 'green', tag: '空頭' },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 3, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 4, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 5, highlight: 'green', tag: '空頭' },
              ],
            },
          },
          {
            heading: '2. 衝四：4 顆連成一排，但「一頭已被堵住」',
            plainExplanation:
              '雖然有一頭被對手封住了，但另一頭還空著差 1 顆就連成 5 顆！對手這回合必須立刻去堵最後那個洞，不然下一步你就連五獲勝。',
            diagram: {
              title: '圖解：衝四（只剩一個出口，對手被迫立刻防守）',
              caption: '左頭已被白棋擋住，但右頭紅虛框一補上就連成 5 顆，白棋這回合一定要先堵紅框！',
              kind: 'intersection',
              rows: 3,
              cols: 7,
              cells: [
                { r: 1, c: 0, piece: { label: '白', tone: 'enemy' }, tag: '已擋' },
                { r: 1, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 3, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 4, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 5, highlight: 'red', tag: '必堵！' },
              ],
            },
          },
          {
            heading: '3. 活四：4 顆連成一排且「兩頭全空」＝確定必勝！',
            plainExplanation:
              '4 顆連成一直線且左右兩端全空！因為對手每回合只能放 1 顆棋去堵其中一頭，你下一回合就從另外一頭補上第 5 顆，直接鎖定勝利！',
            diagram: {
              title: '圖解：活四（兩邊都能連五，對手完全擋不完！）',
              caption: '左右兩端都是紅虛框致勝點，對手只能堵 1 邊，你立刻從另一邊連五獲勝！',
              kind: 'intersection',
              rows: 3,
              cols: 7,
              cells: [
                { r: 1, c: 0, highlight: 'red', tag: '可勝1' },
                { r: 1, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 3, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 4, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 5, highlight: 'red', tag: '可勝2' },
              ],
            },
          },
        ],
        rememberThis: '看到對手「活三」或「衝四」一定要立刻去堵；輪到自己進攻就想辦法做出「活四」！',
      },
      {
        id: 'core',
        stepNumber: '第 3 課',
        shortTitle: '怎樣才能必勝',
        title: '單條線都會被擋住，高手怎麼贏？靠「一石二鳥」！',
        lead: '只往同一條線一直連一定會被對手一步步堵住。真正贏棋的關鍵，是讓「一顆棋同時拉出兩條線」！',
        cards: [
          {
            heading: '1. 雙重威脅：雙活三 ＆ 四三殺',
            plainExplanation:
              '因為對手每回合只能放 1 顆棋防守，只要你下下去的 1 顆棋同時在兩條不同方向湊出兩個「活三」（雙活三），或一邊「衝四」＋一邊「活三」（四三殺），對手顧此失彼，你下一手立刻致勝！',
            diagram: {
              title: '圖解：一石二鳥「雙活三」交叉必殺點',
              caption: '黑棋只要落在正中央紅虛框，橫排立刻變活三、直排也同時變活三！對手只能堵一條，另一條下一手變活四必勝！',
              kind: 'intersection',
              rows: 5,
              cols: 5,
              cells: [
                { r: 0, c: 2, highlight: 'green' },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 0, highlight: 'green' },
                { r: 2, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 2, highlight: 'red', tag: '下這雙三' },
                { r: 2, c: 3, piece: { label: '黑', tone: 'self' } },
                { r: 2, c: 4, highlight: 'green' },
                { r: 3, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 4, c: 2, highlight: 'green' },
              ],
            },
          },
          {
            heading: '2. 防守時「順便進攻」',
            plainExplanation:
              '去堵對手的活三時，兩頭都能堵——優先選「剛好也能連到自己棋子」的那一頭落子，既化解危機又幫自己鋪出反攻線！',
          },
        ],
        rememberThis: '只顧一條線一定會被堵死；學會讓一顆棋同時連出兩條線（雙重威脅），對手就擋不住了！',
      },
      {
        id: 'special',
        stepNumber: '第 4 課',
        shortTitle: '進階小常識',
        title: '新手最容易漏看的兩件事',
        lead: '記住開局站位與「跳三」陷阱圖，第一盤就能下得像老手：',
        cards: [
          {
            heading: '1. 開局緊靠正中央「天元」展開',
            plainExplanation:
              '棋盤正中央的小黑點叫做「天元」，這裡往橫、直、兩條斜線延伸的空間都最寬敞。黑棋通常先佔天元，白棋緊貼在斜角或旁邊互爭空間。',
          },
          {
            heading: '2. 小心「中間空一格」的跳三陷阱！',
            plainExplanation:
              '不要只盯著緊貼在一起的 3 顆棋！如果看到「黑・黑・空・黑」這種中間空了一格的形狀（跳三），而且兩端都空著，只要補進中間空位一樣瞬間變成活四，務必立刻堵住！',
            diagram: {
              title: '圖解：最容易被忽略的「跳三（中間空一格）」',
              caption: '雖然 3 顆黑棋中間斷了 1 格，但只要補進紅虛框就立刻變成兩頭空的活四，防守時一定要眼觀四面！',
              kind: 'intersection',
              rows: 3,
              cols: 7,
              cells: [
                { r: 1, c: 0, highlight: 'green' },
                { r: 1, c: 1, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 2, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 3, highlight: 'red', tag: '補這活四' },
                { r: 1, c: 4, piece: { label: '黑', tone: 'self' } },
                { r: 1, c: 5, highlight: 'green' },
              ],
            },
          },
        ],
        rememberThis: '從中央天元開打、多掃描斜線與「中間空一格的跳三」，攻守兼備最穩當！',
      },
    ],
    glossary: [
      {
        term: '天元',
        plainMeaning: '15×15 棋盤正最中間的那個標記黑點，是黑棋開局最常落子的中心位置。',
        example: '第一手下天元，四面八方都有最寬敞的連線空間。',
      },
      {
        term: '活三',
        plainMeaning: '3 顆同色棋連成一排（或中間空 1 格的跳三）且兩端都沒被擋住，下一手就能變活四。',
        example: '對手走出活三時，若自己沒有立即連五或衝四，就必須馬上堵住。',
      },
      {
        term: '衝四',
        plainMeaning: '已經差 1 顆就連成 5 顆、但其中一頭已被封住的棋型，對手下一步必須堵剩下那唯一缺口。',
        example: '利用衝四逼對手應手，常能順勢鋪出致勝殺招。',
      },
      {
        term: '活四',
        plainMeaning: '4 顆同色棋連成一線且兩端皆空，因為對手一次只能堵一頭，所以幾乎等同必勝。',
        example: '做出活四時，下回合不管對手堵哪邊都能從另一頭連五獲勝。',
      },
      {
        term: '四三殺／雙活三',
        plainMeaning: '下一顆棋同時形成「一個衝四＋一個活三」或「兩個活三」，讓對手一回合擋不完而直接取勝。',
        example: '這是五子棋實戰中最經典的必殺收尾方式。',
      },
    ],
  },
};
