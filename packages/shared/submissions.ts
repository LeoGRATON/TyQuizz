import type {RebusQuestion,WhoAmIQuestion} from './quiz';

export const submissionGames={general:'Culture générale',definition:'Définition',trueFalse:'Vrai ou faux',whoAmI:'Qui suis-je ?',moreOrLess:'Plus ou moins',rebus:'Rébus'} as const;
export const whoAmICategories=['personnalité','pays','ville','objet','animal','monument','œuvre','autre'] as const satisfies readonly WhoAmIQuestion['category'][];
export const rebusKinds=['mot','expression','citation'] as const satisfies readonly RebusQuestion['kind'][];
export const imageTypes=['image/png','image/jpeg','image/webp','image/gif'] as const;
export const MAX_IMAGE_BYTES=2*1024*1024;
export type SubmissionGame=keyof typeof submissionGames;
export type WhoAmICategory=typeof whoAmICategories[number];
export type RebusKind=typeof rebusKinds[number];
export type SubmissionSide={label:string,value:number};
export type SubmissionInput=
 |{game:'general'|'definition'|'trueFalse',prompt:string,answer:string}
 |{game:'whoAmI',category:WhoAmICategory,clues:string[],answer:string}
 |{game:'moreOrLess',prompt:string,unit:string,a:SubmissionSide,b:SubmissionSide}
 |{game:'rebus',kind:RebusKind,image:string,answer:string,decomposition?:string}; // image : data URL base64
export type Submission={id:string,game:SubmissionGame,status:'pending'|'accepted'|'rejected',prompt:string,answer:string,details?:string[],image?:string};
export type SubmissionList={moderator:boolean,mine:Submission[],pending:Submission[]};
