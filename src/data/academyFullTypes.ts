import type { GameType } from '../types';

export type AcademyModuleKey = 'rules' | 'openings' | 'practice' | 'tactics' | 'endgame';

export interface DemoPiece {
  id: string;
  r: number;
  c: number;
  label: string;
  side: 'red' | 'black' | 'white';
  chessType?: 'k' | 'q' | 'r' | 'b' | 'n' | 'p';
  hidden?: boolean;
  promoted?: boolean;
  king?: boolean;
}

export interface DemoHighlight {
  r: number;
  c: number;
  tone: 'legal' | 'capture' | 'blocked' | 'zone' | 'win';
  label?: string;
}

export interface DemoStep {
  kind: 'highlight' | 'move' | 'place' | 'flip';
  caption: string;
  from?: { r: number; c: number };
  to?: { r: number; c: number };
  placePiece?: DemoPiece;
  remove?: { r: number; c: number }[];
  flipToSide?: { r: number; c: number; side: 'black' | 'white' }[];
  reveal?: { r: number; c: number; label: string; side: 'red' | 'black' };
  promoteTo?: {
    label?: string;
    chessType?: DemoPiece['chessType'];
    promoted?: boolean;
    king?: boolean;
  };
  highlights?: DemoHighlight[];
  /** Pulsing crimson-gold check/threat circles rendered over key pieces/points */
  checkRings?: { r: number; c: number; label?: string }[];
  /** Glowing crimson threat lines (e.g. Flying General line or checking attacker ray) */
  threatLines?: { from: { r: number; c: number }; to: { r: number; c: number } }[];
  seal?: {
    title: string;
    subtitle?: string;
    tone: 'check' | 'capture' | 'royal' | 'jade';
  };
  winLine?: { r: number; c: number }[];
  dramatic?: boolean;
}

export interface DemoForbiddenMove {
  from?: { r: number; c: number };
  to: { r: number; c: number };
  title?: string;
  message: string;
  detail?: string;
}

export interface DemoPracticeConfig {
  mode: 'move' | 'place' | 'flip';
  prompt: string;
  hint: string;
  wrongHint: string;
  successText: string;
  /** Starting pieces BEFORE optional setupMove plays */
  pieces: DemoPiece[];
  /** Optional preceding opponent move that plays automatically when entering Practice mode */
  setupMove?: DemoStep;
  /** Crimson warning circles shown while waiting for the learner's response */
  checkRings?: { r: number; c: number; label?: string }[];
  /** Crimson threat beams shown while waiting for the learner's response */
  threatLines?: { from: { r: number; c: number }; to: { r: number; c: number } }[];
  /** Specific suicidal/illegal moves that trigger the full FatalMoveWarningModal ("如果移動此步您將死亡") */
  forbiddenMoves?: DemoForbiddenMove[];
  expectedFrom?: { r: number; c: number };
  expectedTo: { r: number; c: number };
  /** Optional secondary piece move on success (e.g. Rook moving during Chess castling) */
  extraMoveOnSuccess?: { from: { r: number; c: number }; to: { r: number; c: number } };
  removeOnSuccess?: { r: number; c: number }[];
  flipOnSuccess?: { r: number; c: number }[];
  placePiece?: { label: string; side: 'red' | 'black' | 'white'; chessType?: DemoPiece['chessType'] };
  revealOnSuccess?: { label: string; side: 'red' | 'black' };
  promoteTo?: {
    label?: string;
    chessType?: DemoPiece['chessType'];
    promoted?: boolean;
    king?: boolean;
  };
  dramatic?: boolean;
  winLine?: { r: number; c: number }[];
}

export interface FullAcademyItem {
  id: string;
  category: 'rules' | 'openings' | 'tactics' | 'endgame';
  badge: string;
  title: string;
  summary: string;
  keyTakeaway: string;
  initialPieces: DemoPiece[];
  initialCaption: string;
  steps: DemoStep[];
  practice?: DemoPracticeConfig;
}

export interface WinRuleSummary {
  label: string;
  detail: string;
  tone: 'win' | 'draw' | 'rule';
}

export interface GameAcademyCurriculum {
  gameType: GameType;
  boardSpec: string;
  winRules: WinRuleSummary[];
  practiceCoachTips: string[];
  rulesItems: FullAcademyItem[];
  tacticsItems: FullAcademyItem[];
  endgameItems: FullAcademyItem[];
}
