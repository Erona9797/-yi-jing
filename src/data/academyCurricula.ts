import type { GameType } from '../types';
import { ACADEMY_CURRICULA_CHESS_CHECKERS } from './academyCurriculaChessCheckers';
import { ACADEMY_CURRICULA_GO_SHOGI } from './academyCurriculaGoShogi';
import { ACADEMY_CURRICULA_OTHELLO_GOMOKU } from './academyCurriculaOthelloGomoku';
import { ACADEMY_CURRICULA_XIANGQI_DARK } from './academyCurriculaXiangqiDark';
import type { GameAcademyCurriculum } from './academyFullTypes';

export const ACADEMY_CURRICULA: Record<GameType, GameAcademyCurriculum> = {
  ...ACADEMY_CURRICULA_XIANGQI_DARK,
  ...ACADEMY_CURRICULA_GO_SHOGI,
  ...ACADEMY_CURRICULA_CHESS_CHECKERS,
  ...ACADEMY_CURRICULA_OTHELLO_GOMOKU,
};
