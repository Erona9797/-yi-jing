import type { GameType } from '../types';

export interface RuleVisualCell {
  r: number;
  c: number;
  piece?: {
    label: string;
    tone: 'self' | 'enemy' | 'neutral' | 'hidden';
    ring?: boolean;
  };
  highlight?: 'green' | 'red' | 'gold' | 'blocked';
  tag?: string;
}

export interface RuleMiniDiagram {
  title: string;
  caption: string;
  kind: 'grid' | 'intersection' | 'hierarchy' | 'sequence';
  rows?: number;
  cols?: number;
  checkerboard?: boolean;
  /** Optional river divider line drawn between row `riverAfterRow` and `riverAfterRow + 1` (Xiangqi) */
  riverAfterRow?: number;
  /** Optional 3x3 palace diagonal cross (Xiangqi) */
  palace?: { r1: number; r2: number; c1: number; c2: number };
  /** Optional shaded enemy-zone rows (e.g. Shogi top 3 promotion rows) */
  enemyZoneRows?: number[];
  cells?: RuleVisualCell[];
  arrows?: {
    from: { r: number; c: number };
    to: { r: number; c: number };
    tone?: 'green' | 'red' | 'gold';
  }[];
  tiers?: { symbol: string; name: string; note?: string }[];
  hierarchyFooter?: string;
  sequenceSteps?: {
    label: string;
    items: { text: string; tone: 'self' | 'enemy' | 'empty' | 'arrow' }[];
  }[];
}

export interface RuleBulletCard {
  heading: string;
  plainExplanation: string;
  example?: string;
  warning?: string;
  diagram?: RuleMiniDiagram;
}

export interface RuleChapter {
  id: 'goal' | 'board' | 'core' | 'special';
  stepNumber: string;
  shortTitle: string;
  title: string;
  lead: string;
  cards: RuleBulletCard[];
  diagram?: RuleMiniDiagram;
  rememberThis: string;
}

export interface GlossaryEntry {
  term: string;
  aka?: string;
  plainMeaning: string;
  example: string;
}

export interface ZeroBasisGameGuide {
  gameType: GameType;
  gameName: string;
  oneSentencePitch: string;
  difficultyLabel: string;
  estimatedMinutes: string;
  quickFacts: {
    whoMovesFirst: string;
    piecePlacement: string;
    howToWin: string;
  };
  chapters: RuleChapter[];
  glossary: GlossaryEntry[];
}
