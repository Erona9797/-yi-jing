import type { GameType } from '../types';
import type { FullAcademyItem } from './academyFullTypes';
import { OPENINGS_PART_1 } from './academyOpeningsPart1';
import { OPENINGS_PART_2 } from './academyOpeningsPart2';

export const ACADEMY_OPENINGS: Record<GameType, FullAcademyItem[]> = {
  xiangqi: OPENINGS_PART_1.xiangqi,
  'dark-chess': OPENINGS_PART_1['dark-chess'],
  go: OPENINGS_PART_1.go,
  chess: OPENINGS_PART_1.chess,
  shogi: OPENINGS_PART_2.shogi,
  checkers: OPENINGS_PART_2.checkers,
  othello: OPENINGS_PART_2.othello,
  gomoku: OPENINGS_PART_2.gomoku,
};
