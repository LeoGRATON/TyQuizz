export * from '../../quiz.types';
import type {Question} from '../../quiz.types';
export type Playable = Extract<Question,{game:'ranking'|'trueFalse'|'general'|'whoAmI'|'moreOrLess'|'map'|'definition'|'petitBac'}>;
export const games = ['ranking','trueFalse','general','whoAmI','moreOrLess','map','definition'] as const;
