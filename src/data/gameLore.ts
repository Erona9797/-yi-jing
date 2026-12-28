import type { GameType } from '../types';

export type LoreContext = 'waiting' | 'win' | 'loss' | 'draw';

export interface GameLoreEntry {
  id: string;
  gameType: GameType;
  context: LoreContext;
  textZh: string;
  textEn: string;
}

/**
 * Curated one-sentence lines strictly matched to the user's current activity:
 * - `waiting`: origin stories, historical anecdotes, & beginner rule-design trivia for that game
 * - `loss`: comforting comeback quotes & classical encouragement for that game
 * - `win`: calm celebratory & master-mindset proverbs for that game
 * - `draw`: balanced duel & worthy-rival sayings for that game
 */
export const GAME_LORE_ENTRIES: GameLoreEntry[] = [
  // =========================================================================
  // 1. 中國象棋 (xiangqi)
  // =========================================================================
  {
    id: 'xq-w-1',
    gameType: 'xiangqi',
    context: 'waiting',
    textZh: '象棋中央的「楚河漢界」，源自公元前 203 年項羽與劉邦約定中分天下的鴻溝之約。',
    textEn: 'The "Chu River & Han Border" on a Xiangqi board commemorates the 203 BCE Hong Canal truce between Xiang Yu and Liu Bang.',
  },
  {
    id: 'xq-w-2',
    gameType: 'xiangqi',
    context: 'waiting',
    textZh: '「王不見王」源於楚漢廣武澗隔澗對峙典故，也催生了象棋最精妙的借帥助攻絕殺。',
    textEn: 'The "Flying General" rule forbids kings from facing each other, turning your own king into a stealth attacking piece.',
  },
  {
    id: 'xq-w-3',
    gameType: 'xiangqi',
    context: 'waiting',
    textZh: '早期象棋原本沒有炮，直到宋代火砲興起才加入需要「砲架」才能翻山吃子的炮。',
    textEn: 'Early Chinese chess had no cannons—they were added during the Song era, needing a mounting piece to fire across the board.',
  },
  {
    id: 'xq-w-4',
    gameType: 'xiangqi',
    context: 'waiting',
    textZh: '「過河卒子只能進不能退」寫實模擬渡江死士，一旦渡河橫衝便有「一卒頂半車」之威。',
    textEn: 'Xiangqi soldiers can never retreat—like troops who crossed the river with no way back, they gain sideways power instead.',
  },
  {
    id: 'xq-w-5',
    gameType: 'xiangqi',
    context: 'waiting',
    textZh: '象棋的馬會被「絆馬腳」模擬騎兵受阻，而象不過河則象徵文相鎮守本國疆土。',
    textEn: 'A Xiangqi horse can be blocked by an adjacent piece like real cavalry, while the elephant stays home to guard the realm.',
  },
  {
    id: 'xq-w-6',
    gameType: 'xiangqi',
    context: 'waiting',
    textZh: '明代名譜《橘中秘》典出唐人傳奇：有人剖開巨橘，竟見兩位仙叟在橘中靜心對弈象棋。',
    textEn: 'The famed Ming manual "Ju Zhong Mi" takes its name from a Tang legend of two immortals playing Xiangqi inside a giant tangerine.',
  },
  {
    id: 'xq-l-1',
    gameType: 'xiangqi',
    context: 'loss',
    textZh: '勝敗兵家事不期，捲土重來未可知。—— 杜牧《題烏江亭》',
    textEn: 'Victory and defeat are uncertain in battle; a comeback always remains possible. — Du Mu',
  },
  {
    id: 'xq-l-2',
    gameType: 'xiangqi',
    context: 'loss',
    textZh: '輸了不必怨天尤人，每一盤棋都是全新的考題。—— 胡榮華',
    textEn: 'Frustration never wins the next game—every board is a brand-new problem to solve. — Hu Ronghua',
  },
  {
    id: 'xq-l-3',
    gameType: 'xiangqi',
    context: 'loss',
    textZh: '一局失利只是演練，重整旗鼓往往能走出更凌厲的殺招。',
    textEn: 'A single setback is just rehearsal; regroup and your next counterattack will strike sharper.',
  },
  {
    id: 'xq-win-1',
    gameType: 'xiangqi',
    context: 'win',
    textZh: '得子莫驕，收官穩如山，再接再厲更進一境。',
    textEn: 'Stay humble with the lead and steady in the endgame—well played!',
  },
  {
    id: 'xq-win-2',
    gameType: 'xiangqi',
    context: 'win',
    textZh: '贏了不沾沾自喜，每一盤棋都是新的考題。—— 胡榮華',
    textEn: 'Take victory with calm grace—every next match brings a fresh test. — Hu Ronghua',
  },
  {
    id: 'xq-win-3',
    gameType: 'xiangqi',
    context: 'win',
    textZh: '車馬冷著、運籌帷幄，這一局贏得漂亮。',
    textEn: 'Crisp tactics and commanding tempo—a splendid victory.',
  },
  {
    id: 'xq-d-1',
    gameType: 'xiangqi',
    context: 'draw',
    textZh: '棋逢對手，將遇良才，激戰至終握手言和亦是雅趣。',
    textEn: 'A worthy rival met in battle—an honorable draw to savor.',
  },

  // =========================================================================
  // 2. 暗棋 (dark-chess)
  // =========================================================================
  {
    id: 'dc-w-1',
    gameType: 'dark-chess',
    context: 'waiting',
    textZh: '暗棋剛好只用半張象棋盤，因為 32 枚象棋子正好能鋪滿 4×8 共 32 個方格。',
    textEn: 'Dark Chess uses half a Xiangqi board because all 32 pieces fit onto its 4×8 grid without a single spare square.',
  },
  {
    id: 'dc-w-2',
    gameType: 'dark-chess',
    context: 'waiting',
    textZh: '暗棋裡最小的「兵」能吃最大的「帥」，靠循環相剋讓再劣勢的殘局都留有翻盤生機。',
    textEn: 'In Dark Chess the humble Soldier can capture the mighty General, keeping every endgame alive with reversals.',
  },
  {
    id: 'dc-w-3',
    gameType: 'dark-chess',
    context: 'waiting',
    textZh: '暗棋的「炮」不管中間是敵是友、是明是暗，只要有砲架就能隔山盲打遠距狙擊。',
    textEn: 'A Dark Chess cannon can leap over any piece—friend, foe, or face-down—to strike from afar.',
  },
  {
    id: 'dc-w-4',
    gameType: 'dark-chess',
    context: 'waiting',
    textZh: '半盤暗棋風行於台灣茶館與廟口榕樹下，看似靠翻牌手氣，實則考驗記牌與心理博弈。',
    textEn: 'Born in teahouses and park shade, Dark Chess looks like luck yet rewards sharp memory and nerves.',
  },
  {
    id: 'dc-l-1',
    gameType: 'dark-chess',
    context: 'loss',
    textZh: '三分翻運，七分算路，穩住砲架下一局再翻盤。',
    textEn: 'Three parts fortune, seven parts calculation—steady your traps for the next round.',
  },
  {
    id: 'dc-l-2',
    gameType: 'dark-chess',
    context: 'loss',
    textZh: '小兵也能斬大帥，暗棋戰場從沒有永遠的劣勢。',
    textEn: 'Even the smallest Soldier can topple a General—fortune turns fast on the next board.',
  },
  {
    id: 'dc-win-1',
    gameType: 'dark-chess',
    context: 'win',
    textZh: '優勢收官不貪翻，先清後患再收網，漂亮完勝。',
    textEn: 'Calm control without reckless flips—a crisp, disciplined win.',
  },
  {
    id: 'dc-win-2',
    gameType: 'dark-chess',
    context: 'win',
    textZh: '記牌清晰、算路沉穩，這一局步步為營。',
    textEn: 'Sharp memory and patient traps carried the day.',
  },
  {
    id: 'dc-d-1',
    gameType: 'dark-chess',
    context: 'draw',
    textZh: '勢均力敵、步步牽制，這場心理博弈不相上下。',
    textEn: 'A razor-close battle of nerves ending in an even draw.',
  },

  // =========================================================================
  // 3. 圍棋 (go)
  // =========================================================================
  {
    id: 'go-w-1',
    gameType: 'go',
    context: 'waiting',
    textZh: '晉代《博物志》記載「堯造圍棋，以教丹朱」，這項黑白手談已流傳超過四千年。',
    textEn: 'Ancient chronicles credit Emperor Yao with inventing Go over 4,000 years ago to teach patience and balance.',
  },
  {
    id: 'go-w-2',
    gameType: 'go',
    context: 'waiting',
    textZh: '圍棋雅稱「爛柯」，源自樵夫王質看仙童下棋入迷，回神時斧柄已爛、世上過百年。',
    textEn: 'Go is poetically called "Lanke"—from a legend of a woodcutter whose axe handle rotted away while watching immortals play.',
  },
  {
    id: 'go-w-3',
    gameType: 'go',
    context: 'waiting',
    textZh: '白棋之所以要「貼目」，是為了補償黑棋先落第一手的優勢，讓雙方站上公平起跑線。',
    textEn: 'White receives "komi" compensation points to balance Black’s natural advantage of playing the very first stone.',
  },
  {
    id: 'go-w-4',
    gameType: 'go',
    context: 'waiting',
    textZh: '圍棋規定「打劫」不能立刻提回，本為防止死循環，卻演化出牽動全盤命運的劫爭藝術。',
    textEn: 'The Ko rule prevents endless immediate recaptures—giving birth to Go’s dramatic board-wide ko fights.',
  },
  {
    id: 'go-w-5',
    gameType: 'go',
    context: 'waiting',
    textZh: '古人以棋盤象天法地，星位對應星辰，正中央的「天元」則象徵居中不動的北極星。',
    textEn: 'Traditional players saw the Go board as the cosmos, with the center point "Tengen" representing the Pole Star.',
  },
  {
    id: 'go-l-1',
    gameType: 'go',
    context: 'loss',
    textZh: '圍棋十訣首重「不得貪勝」，靜心覆盤，下一局見真章。',
    textEn: 'The first rule of Go is not to be greedy for victory—review calmly and return stronger.',
  },
  {
    id: 'go-l-2',
    gameType: 'go',
    context: 'loss',
    textZh: '絕境之中亦藏神之一手，每一盤敗局都是大局觀的磨練。',
    textEn: 'Even in tough positions lies a divine move—every loss deepens your reading.',
  },
  {
    id: 'go-win-1',
    gameType: 'go',
    context: 'win',
    textZh: '圍棋最高境界在於「中和」，落子從容，收官漂亮。—— 吳清源',
    textEn: 'The highest ideal of Go is harmony across the whole board. — Go Seigen',
  },
  {
    id: 'go-win-2',
    gameType: 'go',
    context: 'win',
    textZh: '不得貪勝而勝自來，這便是手談最美的節奏。',
    textEn: 'Seek the soundest move without greed, and victory follows naturally.',
  },
  {
    id: 'go-d-1',
    gameType: 'go',
    context: 'draw',
    textZh: '黑白中和、寸土必爭，勢均力敵的手談雅局。',
    textEn: 'Black and White in quiet equilibrium—a finely balanced contest.',
  },

  // =========================================================================
  // 4. 西洋棋 (chess)
  // =========================================================================
  {
    id: 'ch-w-1',
    gameType: 'chess',
    context: 'waiting',
    textZh: '西洋棋的「后」原本只是走一格的波斯宰相，15 世紀西班牙女王時代改制後才成為最強大子。',
    textEn: 'The Queen began as a weak one-square Persian vizier before 15th-century European reforms made her the board’s supreme powerhouse.',
  },
  {
    id: 'ch-w-2',
    gameType: 'chess',
    context: 'waiting',
    textZh: '小兵走到底線可以變成任何大子，靈感源自中世紀戰場「立功晉爵」——穿越重圍即可受封為后。',
    textEn: 'Pawn promotion mirrors medieval battlefield valor: a foot soldier crossing the entire board earns rank as a Queen or major piece.',
  },
  {
    id: 'ch-w-3',
    gameType: 'chess',
    context: 'waiting',
    textZh: '「王車易位」是 16 世紀為了加快節奏，把國王躲進城牆與城堡出戰合併成的一步雙子絕技。',
    textEn: 'Castling was invented in 16th-century Europe to tuck the King behind fortress walls while activating the corner Rook in one move.',
  },
  {
    id: 'ch-w-4',
    gameType: 'chess',
    context: 'waiting',
    textZh: '「吃過路兵」是為防止小兵第一步連衝兩格偷溜過防線，而特別補上的公平攔截條款。',
    textEn: 'En passant was added so pawns leaping two squares on their opening move cannot sneak past enemy pawns unchallenged.',
  },
  {
    id: 'ch-w-5',
    gameType: 'chess',
    context: 'waiting',
    textZh: '西洋棋只有「騎士」能跳過其他棋子，而且牠每走一步必定在白格與黑格之間切換。',
    textEn: 'Only the Knight can leap over other pieces, and every L-shaped jump always flips it from light to dark square.',
  },
  {
    id: 'ch-w-6',
    gameType: 'chess',
    context: 'waiting',
    textZh: '西洋棋與象棋其實是遠房親戚，兩者都源自公元 6 世紀古印度的四軍棋「恰圖蘭卡」。',
    textEn: 'Chess and Xiangqi are distant cousins—both descend from 6th-century Indian Chaturanga.',
  },
  {
    id: 'ch-l-1',
    gameType: 'chess',
    context: 'loss',
    textZh: '從一盤輸掉的棋學到的，遠比從一百盤贏的棋還多。—— 卡帕布蘭卡',
    textEn: 'You may learn much more from a game you lose than from a hundred you win. — José Raúl Capablanca',
  },
  {
    id: 'ch-l-2',
    gameType: 'chess',
    context: 'loss',
    textZh: '別小看最後一隻小兵，捲土重來總在下一盤棋。',
    textEn: 'Never underestimate the last pawn—every comeback starts with the next opening.',
  },
  {
    id: 'ch-win-1',
    gameType: 'chess',
    context: 'win',
    textZh: '子力協調、將殺果斷，這盤棋行雲流水。',
    textEn: 'Harmonious pieces and a decisive finish—well played!',
  },
  {
    id: 'ch-win-2',
    gameType: 'chess',
    context: 'win',
    textZh: '掌控中心、步步緊逼，漂亮拿下這一勝。',
    textEn: 'Commanding the center with relentless precision—a fine victory.',
  },
  {
    id: 'ch-d-1',
    gameType: 'chess',
    context: 'draw',
    textZh: '雙方攻守滴水不漏，這場和局是棋逢對手的最佳證明。',
    textEn: 'Watertight defense on both sides—an earned, hard-fought draw.',
  },

  // =========================================================================
  // 5. 日本將棋 (shogi)
  // =========================================================================
  {
    id: 'sg-w-1',
    gameType: 'shogi',
    context: 'waiting',
    textZh: '將棋能把吃掉的敵子「打入」己用，反映日本戰國收編降將的歷史，也讓終盤極少和棋。',
    textEn: 'Shogi’s drop rule echoes Sengoku-era warfare where captured retainers switched sides, keeping endgames electric.',
  },
  {
    id: 'sg-w-2',
    gameType: 'shogi',
    context: 'waiting',
    textZh: '將棋棋子做成尖尖的五角形，是因為雙方棋子同色同字，全靠尖端朝向分辨效忠哪一方。',
    textEn: 'Because both armies share the same wood color, Shogi pieces are carved as pointed wedges so their direction shows allegiance.',
  },
  {
    id: 'sg-w-3',
    gameType: 'shogi',
    context: 'waiting',
    textZh: '將棋棋子殺入敵陣三行就能翻面升變，象徵立功封賞，步兵翻面立刻擁有金將威力。',
    textEn: 'Entering the opponent’s three-rank camp lets pieces flip and promote—rewarding brave advances with new power.',
  },
  {
    id: 'sg-w-4',
    gameType: 'shogi',
    context: 'waiting',
    textZh: '將棋嚴禁同一縱列放兩枚未升級步兵（二步），以免用持駒築起無解高牆悶死戰局。',
    textEn: 'The "Nifu" rule forbids two unpromoted pawns on the same column so dropped pawns can never lock the board solid.',
  },
  {
    id: 'sg-l-1',
    gameType: 'shogi',
    context: 'loss',
    textZh: '輸棋時的懊惱，會沉澱為下一局最銳利的直覺。—— 羽生善治',
    textEn: 'The sting of defeat distills into sharper intuition for the next match. — Yoshiharu Habu',
  },
  {
    id: 'sg-l-2',
    gameType: 'shogi',
    context: 'loss',
    textZh: '禮始禮終，坦然承敗正是邁向更高段位的起點。',
    textEn: 'With courtesy from opening bow to final move, every loss builds true mastery.',
  },
  {
    id: 'sg-win-1',
    gameType: 'shogi',
    context: 'win',
    textZh: '終盤一手定乾坤，持駒調度如臂使指的精彩一勝。',
    textEn: 'Decisive endgame reading and pinpoint drops—a sharp victory!',
  },
  {
    id: 'sg-win-2',
    gameType: 'shogi',
    context: 'win',
    textZh: '攻守平衡、步步緊逼玉將，贏得俐落漂亮。',
    textEn: 'Balanced attack and airtight defense—well earned!',
  },
  {
    id: 'sg-d-1',
    gameType: 'shogi',
    context: 'draw',
    textZh: '攻防往復、旗鼓相當，難分軒輊的精彩對局。',
    textEn: 'An evenly matched duel down to the final balance.',
  },

  // =========================================================================
  // 6. 西洋跳棋 (checkers)
  // =========================================================================
  {
    id: 'ck-w-1',
    gameType: 'checkers',
    context: 'waiting',
    textZh: '西洋跳棋「有子必吃」正是戰術靈魂——高手常故意棄一子誘敵，再反手連跳翻盤。',
    textEn: 'Mandatory jumps are Checkers’ secret weapon—masters sacrifice one piece to bait devastating multi-jump combos.',
  },
  {
    id: 'ck-w-2',
    gameType: 'checkers',
    context: 'waiting',
    textZh: '西洋跳棋只走 32 格深色格子，卻藏著五百億億種局面，直到 2007 年才被電腦徹底算穿。',
    textEn: 'Using just 32 dark squares, Checkers hides 500 quintillion positions—and took 18 years of computing to solve in 2007.',
  },
  {
    id: 'ck-w-3',
    gameType: 'checkers',
    context: 'waiting',
    textZh: '小兵衝到底線疊上第二顆加冕成「王」，就能打破只進不退的限制，前後斜向自由巡弋。',
    textEn: 'Reaching the far edge crowns a checker with a second disc, unlocking backward diagonal movement to dominate the endgame.',
  },
  {
    id: 'ck-l-1',
    gameType: 'checkers',
    context: 'loss',
    textZh: '少一子亦能連跳翻盤，下一局多看兩步強制跳吃。',
    textEn: 'Look two jumps ahead—one clever sacrifice can flip the entire next game.',
  },
  {
    id: 'ck-l-2',
    gameType: 'checkers',
    context: 'loss',
    textZh: '先守住中心與底線不給連跳，下一盤穩步反擊。',
    textEn: 'Guard your back row and control the center—you will strike back next round.',
  },
  {
    id: 'ck-win-1',
    gameType: 'checkers',
    context: 'win',
    textZh: '連跳突破、搶先加冕為王，這一局俐落漂亮。',
    textEn: 'Crisp multi-jump tactics and swift crowning—great win!',
  },
  {
    id: 'ck-d-1',
    gameType: 'checkers',
    context: 'draw',
    textZh: '雙方精算無瑕必歸和局，這正是西洋跳棋的平衡極致。',
    textEn: 'Perfect play on both sides always meets in a draw—well fought!',
  },

  // =========================================================================
  // 7. 黑白棋 / 奧賽羅 (othello)
  // =========================================================================
  {
    id: 'ot-w-1',
    gameType: 'othello',
    context: 'waiting',
    textZh: '黑白棋 1971 年在日本定型時，因黑白瞬間逆轉宛如莎士比亞悲劇《奧賽羅》而得名。',
    textEn: 'Standardized in Japan in 1971, Othello was named after Shakespeare’s drama of sudden, sweeping reversals.',
  },
  {
    id: 'ot-w-2',
    gameType: 'othello',
    context: 'waiting',
    textZh: '黑白棋四個角落緊貼兩道邊界、永遠不可能被夾擊翻色，是全盤最穩固的黃金寶地。',
    textEn: 'Corners touch two board walls and can never be flanked—making them the invincible anchors of Othello.',
  },
  {
    id: 'ot-w-3',
    gameType: 'othello',
    context: 'waiting',
    textZh: '黑白棋開局吃太多子反而容易輸，因為會暴露外圍好點，最後被迫把角落拱手讓人。',
    textEn: 'Flipping too many discs early creates an exposed frontier that often forces you to surrender the corners.',
  },
  {
    id: 'ot-w-4',
    gameType: 'othello',
    context: 'waiting',
    textZh: '黑白棋經典名言「一分鐘學會，一輩子精通」，最後十手的奇偶收官常能一口氣翻盤。',
    textEn: 'Famous as "a minute to learn, a lifetime to master," Othello is often decided in the final ten parity moves.',
  },
  {
    id: 'ot-l-1',
    gameType: 'othello',
    context: 'loss',
    textZh: '前盤少吃、留住角落，下一局用行動力反守為攻。',
    textEn: 'Stay compact early and guard the corners—mobility will turn the next game your way.',
  },
  {
    id: 'ot-l-2',
    gameType: 'othello',
    context: 'loss',
    textZh: '黑白瞬息翻轉，避開角落斜旁危險格，下局再戰。',
    textEn: 'Avoid the diagonal corner traps and the next reversal will be yours.',
  },
  {
    id: 'ot-win-1',
    gameType: 'othello',
    context: 'win',
    textZh: '控場勝於貪多，搶下角落與最後一手奇偶權，精彩完勝。',
    textEn: 'Quiet mobility control and decisive corners—a textbook win!',
  },
  {
    id: 'ot-d-1',
    gameType: 'othello',
    context: 'draw',
    textZh: '三十二對三十二的平衡藝術，勢均力敵的黑白對決。',
    textEn: 'Thirty-two to thirty-two—a perfectly balanced flip battle.',
  },

  // =========================================================================
  // 8. 五子棋 (gomoku)
  // =========================================================================
  {
    id: 'gm-w-1',
    gameType: 'gomoku',
    context: 'waiting',
    textZh: '無禁手五子棋早被數學證明黑先必勝，因此現代競技設下雙活三與雙四「禁手」維持公平。',
    textEn: 'Because unrestricted Gomoku is a proven first-player win, pro rules restrict Black with forbidden-move limits for balance.',
  },
  {
    id: 'gm-w-2',
    gameType: 'gomoku',
    context: 'waiting',
    textZh: '五子棋第一手多落於中央「天元」，因離四邊最遠，往橫直斜四方向延伸五子毫無阻礙。',
    textEn: 'Opening at the center "Tengen" sits farthest from every edge, giving maximum room to build five-in-a-row in all four directions.',
  },
  {
    id: 'gm-w-3',
    gameType: 'gomoku',
    context: 'waiting',
    textZh: '一步同時造出「衝四」與「活三」就是著名的四三殺，讓對手顧此失彼、難以防守。',
    textEn: 'A single stone creating both an open three and a four-in-a-row fork is Gomoku’s classic unstoppable strike.',
  },
  {
    id: 'gm-w-4',
    gameType: 'gomoku',
    context: 'waiting',
    textZh: '五子棋源自古代圍棋盤上的輕快玩法，唐代傳入日本後獨立發展成嚴謹的競技「連珠」。',
    textEn: 'Born as a brisk game on ancient Go boards, Five-in-a-Row evolved in Japan into the competitive art of Renju.',
  },
  {
    id: 'gm-l-1',
    gameType: 'gomoku',
    context: 'loss',
    textZh: '只攻不守易遭反殺，下一局把防守點下在能連斜線的位置。',
    textEn: 'The sharpest Gomoku moves block the threat while extending your own line—try again!',
  },
  {
    id: 'gm-l-2',
    gameType: 'gomoku',
    context: 'loss',
    textZh: '看清對手的活三節奏，下一盤換你先發制人。',
    textEn: 'Spot the open-three rhythm early and seize the initiative next round.',
  },
  {
    id: 'gm-win-1',
    gameType: 'gomoku',
    context: 'win',
    textZh: '五子連珠、一氣呵成，好棋全在那一瞬的眼力與計算。',
    textEn: 'Five stones linked in one seamless flow—razor-sharp sight!',
  },
  {
    id: 'gm-d-1',
    gameType: 'gomoku',
    context: 'draw',
    textZh: '見招拆招、無懈可擊，旗鼓相當的一盤好棋。',
    textEn: 'Every threat parried cleanly—an evenly matched contest.',
  },
];

// Lightweight pair-aligned Traditional -> Simplified converter for zh-CN users
const TRAD_SIMP_PAIRS: ReadonlyArray<readonly [string, string]> = [
  ['捲', '卷'], ['來', '来'], ['勝', '胜'], ['敗', '败'], ['恥', '耻'], ['兒', '儿'], ['練', '练'],
  ['盤', '盘'], ['寫', '写'], ['著', '着'], ['漢', '汉'], ['滎', '荥'], ['陽', '阳'], ['對', '对'],
  ['約', '约'], ['鴻', '鸿'], ['溝', '沟'], ['為', '为'], ['稱', '称'], ['時', '时'], ['後', '后'],
  ['將', '将'], ['這', '这'], ['歷', '历'], ['帥', '帅'], ['見', '见'], ['澗', '涧'], ['傷', '伤'],
  ['規', '规'], ['則', '则'], ['兩', '两'], ['絕', '绝'], ['殺', '杀'], ['戰', '战'], ['術', '术'],
  ['設', '设'], ['計', '计'], ['拋', '抛'], ['機', '机'], ['砲', '炮'], ['並', '并'], ['靈', '灵'],
  ['創', '创'], ['獨', '独'], ['進', '进'], ['實', '实'], ['擬', '拟'], ['軍', '军'], ['紀', '纪'],
  ['雖', '虽'], ['橫', '横'], ['衝', '冲'], ['緊', '紧'], ['譜', '谱'], ['頂', '顶'], ['車', '车'],
  ['馬', '马'], ['絆', '绊'], ['腳', '脚'], ['騎', '骑'], ['躍', '跃'], ['講', '讲'], ['線', '线'],
  ['邁', '迈'], ['擋', '挡'], ['過', '过'], ['徵', '征'], ['鎮', '镇'], ['國', '国'], ['壇', '坛'],
  ['連', '连'], ['榮', '荣'], ['華', '华'], ['歲', '岁'], ['奪', '夺'], ['締', '缔'], ['傳', '传'],
  ['說', '说'], ['贏', '赢'], ['輸', '输'], ['題', '题'], ['級', '级'], ['師', '师'], ['書', '书'],
  ['髮', '发'], ['裡', '里'], ['樂', '乐'], ['減', '减'], ['晉', '晋'], ['強', '强'], ['調', '调'],
  ['關', '关'], ['難', '难'], ['談', '谈'], ['諺', '谚'], ['遠', '远'], ['無', '无'], ['敵', '敌'],
  ['誰', '谁'], ['環', '环'], ['剋', '克'], ['螞', '蚂'], ['蟻', '蚁'], ['勢', '势'], ['殘', '残'],
  ['轉', '转'], ['剛', '刚'], ['張', '张'], ['數', '数'], ['蓋', '盖'], ['擺', '摆'], ['滿', '满'],
  ['臺', '台'], ['灣', '湾'], ['館', '馆'], ['廟', '庙'], ['風', '风'], ['單', '单'], ['卻', '却'],
  ['擁', '拥'], ['僅', '仅'], ['權', '权'], ['標', '标'], ['還', '还'], ['開', '开'], ['驚', '惊'],
  ['險', '险'], ['樹', '树'], ['長', '长'], ['輩', '辈'], ['運', '运'], ['氣', '气'], ['餘', '余'],
  ['員', '员'], ['軼', '轶'], ['穩', '稳'], ['聯', '联'], ['準', '准'], ['優', '优'], ['幫', '帮'],
  ['網', '网'], ['堯', '尧'], ['圍', '围'], ['載', '载'], ['發', '发'], ['觀', '观'], ['爛', '烂'],
  ['駐', '驻'], ['頭', '头'], ['覺', '觉'], ['間', '间'], ['從', '从'], ['貼', '贴'], ['搶', '抢'],
  ['佔', '占'], ['場', '场'], ['職', '职'], ['業', '业'], ['補', '补'], ['給', '给'], ['雙', '双'],
  ['恆', '恒'], ['鐵', '铁'], ['藝', '艺'], ['點', '点'], ['圓', '圆'], ['獲', '获'], ['擊', '击'],
  ['類', '类'], ['聖', '圣'], ['吳', '吴'], ['盡', '尽'], ['讓', '让'], ['顆', '颗'], ['揮', '挥'],
  ['諧', '谐'], ['與', '与'], ['鎬', '镐'], ['貪', '贪'], ['當', '当'], ['厲', '厉'], ['衛', '卫'],
  ['辦', '办'], ['歐', '欧'], ['賦', '赋'], ['變', '变'], ['達', '达'], ['勳', '勋'], ['門', '门'],
  ['護', '护'], ['許', '许'], ['攔', '拦'], ['襲', '袭'], ['換', '换'], ['顏', '颜'], ['親', '亲'],
  ['團', '团'], ['蘭', '兰'], ['學', '学'], ['覆', '复'], ['認', '认'], ['維', '维'], ['爾', '尔'],
  ['牽', '牵'], ['靜', '静'], ['騙', '骗'], ['崙', '仑'], ['奧', '奥'], ['轟', '轰'], ['櫃', '柜'],
  ['聞', '闻'], ['編', '编'], ['虜', '虏'], ['區', '区'], ['營', '营'], ['於', '于'], ['隊', '队'],
  ['龍', '龙'], ['貴', '贵'], ['戲', '戏'], ['戶', '户'], ['舉', '举'], ['結', '结'], ['積', '积'],
  ['澱', '淀'], ['惱', '恼'], ['銳', '锐'], ['聰', '聪'], ['輕', '轻'], ['錄', '录'], ['熱', '热'],
  ['禮', '礼'], ['終', '终'], ['納', '纳'], ['悶', '闷'], ['裝', '装'], ['棄', '弃'], ['誘', '诱'],
  ['蘊', '蕴'], ['億', '亿'], ['種', '种'], ['疊', '叠'], ['獵', '猎'], ['謎', '谜'], ['證', '证'],
  ['樸', '朴'], ['麗', '丽'], ['鑰', '钥'], ['賽', '赛'], ['羅', '罗'], ['綠', '绿'], ['劇', '剧'],
  ['夾', '夹'], ['擴', '扩'], ['壘', '垒'], ['語', '语'], ['鐘', '钟'], ['錦', '锦'], ['觸', '触'],
  ['寧', '宁'], ['願', '愿'], ['隨', '随'], ['淚', '泪'], ['蛻', '蜕'], ['嚴', '严'], ['謹', '谨'],
  ['競', '竞'], ['範', '范'], ['構', '构'], ['順', '顺'], ['幅', '幅'], ['尋', '寻'], ['訓', '训'],
  ['賞', '赏'], ['東', '东'], ['麼', '么'], ['個', '个'], ['會', '会'], ['們', '们'], ['義', '义'],
  ['經', '经'], ['應', '应'], ['樣', '样'], ['邊', '边'], ['選', '选'], ['際', '际'], ['電', '电'],
  ['腦', '脑'], ['飛', '飞'], ['廣', '广'], ['廳', '厅'], ['統', '统'], ['決', '决'], ['沒', '没'],
  ['現', '现'], ['產', '产'], ['異', '异'], ['離', '离'], ['簡', '简'], ['紅', '红'], ['組', '组'],
  ['細', '细'], ['繼', '继'], ['續', '续'], ['聽', '听'], ['興', '兴'], ['節', '节'], ['萬', '万'],
  ['處', '处'], ['記', '记'], ['詞', '词'], ['試', '试'], ['詩', '诗'], ['話', '话'], ['誤', '误'],
  ['論', '论'], ['質', '质'], ['較', '较'], ['陣', '阵'], ['隻', '只'], ['雲', '云'], ['項', '项'],
  ['領', '领'], ['顧', '顾'], ['顯', '显'], ['體', '体'], ['條', '条'], ['動', '动'], ['烏', '乌'],
  ['劉', '刘'], ['築', '筑'], ['牆', '墙'], ['鋒', '锋'], ['籌', '筹'], ['軒', '轩'], ['輊', '轾'],
  ['潑', '泼'], ['劃', '划'], ['寶', '宝'], ['礙', '碍'], ['節', '节'],
];

const TRAD_TO_SIMP_MAP = new Map<string, string>(TRAD_SIMP_PAIRS);

function toSimplifiedZh(text: string): string {
  let out = '';
  for (const ch of text) {
    out += TRAD_TO_SIMP_MAP.get(ch) ?? ch;
  }
  return out;
}

export function localizeLoreText(entry: GameLoreEntry, language?: string): string {
  const lang = (language || 'zh-TW').toLowerCase();
  if (lang.startsWith('zh-cn') || lang === 'zh-hans') {
    return toSimplifiedZh(entry.textZh);
  }
  if (lang.startsWith('zh')) {
    return entry.textZh;
  }
  return entry.textEn;
}

// Lightweight ring buffer to avoid back-to-back repeats
const recentShownIds: string[] = [];
const RECENT_LORE_LIMIT = 12;

function rememberShownLore(id: string): void {
  const idx = recentShownIds.indexOf(id);
  if (idx >= 0) recentShownIds.splice(idx, 1);
  recentShownIds.unshift(id);
  if (recentShownIds.length > RECENT_LORE_LIMIT) {
    recentShownIds.length = RECENT_LORE_LIMIT;
  }
}

/**
 * Picks ONE strictly context-matched, non-repeating sentence for the current game & moment:
 * - `waiting`: origin stories / beginner rule trivia
 * - `loss`: encouraging comeback sayings
 * - `win`: calm victory appreciation sayings
 * - `draw`: balanced duel sayings
 */
export function pickGameLoreEntry(options: {
  gameType?: GameType;
  context: LoreContext;
  excludeId?: string | null;
}): GameLoreEntry {
  const { gameType, context, excludeId } = options;

  const exactPool = GAME_LORE_ENTRIES.filter(
    (e) => e.context === context && (!gameType || e.gameType === gameType)
  );
  const contextFallback = GAME_LORE_ENTRIES.filter((e) => e.context === context);
  const pool = exactPool.length > 0 ? exactPool : contextFallback;

  const unseen = pool.filter((e) => e.id !== excludeId && !recentShownIds.includes(e.id));
  const notSame = pool.filter((e) => e.id !== excludeId);
  const target = unseen.length > 0 ? unseen : notSame.length > 0 ? notSame : pool;

  const chosen = target[Math.floor(Math.random() * target.length)];
  rememberShownLore(chosen.id);
  return chosen;
}
