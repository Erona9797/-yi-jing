import type { GameType } from '../types';
import { ZERO_BASIS_RULES_PART1 } from './zeroBasisRulesPart1';
import { ZERO_BASIS_RULES_PART2 } from './zeroBasisRulesPart2';
import type { ZeroBasisGameGuide } from './zeroBasisRulesTypes';

export type {
  GlossaryEntry,
  RuleBulletCard,
  RuleChapter,
  RuleMiniDiagram,
  RuleVisualCell,
  ZeroBasisGameGuide,
} from './zeroBasisRulesTypes';

export const ZERO_BASIS_RULES: Record<GameType, ZeroBasisGameGuide> = {
  ...ZERO_BASIS_RULES_PART1,
  ...ZERO_BASIS_RULES_PART2,
};
