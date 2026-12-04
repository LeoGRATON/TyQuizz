export * from '../../quiz.types';
import type {Question} from '../../quiz.types';
export type Playable = Extract<Question,{game:'flag'|'ranking'|'trueFalse'|'general'|'whoAmI'|'moreOrLess'|'map'|'definition'|'petitBac'|'rebus'}>;
export const games = ['ranking','trueFalse','general','whoAmI','moreOrLess','map','definition','rebus'] as const;
