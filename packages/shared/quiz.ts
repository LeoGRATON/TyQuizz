export * from '../../quiz.types';
import type {Question} from '../../quiz.types';
export type Playable = Question;
export const games = ['ranking','trueFalse','general','whoAmI','moreOrLess','map','definition','rebus','logic','animal','blurPhoto','logo'] as const;
