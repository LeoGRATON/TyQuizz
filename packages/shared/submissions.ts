import type {RebusQuestion,WhoAmIQuestion} from './quiz';

// Jeux ouverts aux propositions. Les jeux générés (angle, réflexe, couleur, mémoire, maths) ou tirés d'une base fixe
// (drapeaux, carte de France, capitales, petit bac) n'en acceptent pas.
export const submissionGames={general:'Culture générale',definition:'Définition',trueFalse:'Vrai ou faux',whoAmI:'Qui suis-je ?',moreOrLess:'Plus ou moins',ranking:'Classement',logic:'Logique',rebus:'Rébus',animal:'Animaux',logo:'Logo',blurPhoto:'Photo floue'} as const;
export const whoAmICategories=['personnalité','pays','ville','objet','animal','monument','œuvre','autre'] as const satisfies readonly WhoAmIQuestion['category'][];
export const rebusKinds=['mot','expression','citation'] as const satisfies readonly RebusQuestion['kind'][];
// Flou appliqué en partie (les photos existantes utilisent 5 px).
export const blurLevels={light:{label:'Léger',px:3},medium:{label:'Moyen',px:5},strong:{label:'Fort',px:8}} as const;
export const RANKING_SIZE=5;
export const MAX_ALIASES=10;
export const imageTypes=['image/png','image/jpeg','image/webp','image/gif'] as const;
export const MAX_IMAGE_BYTES=2*1024*1024;
export type SubmissionGame=keyof typeof submissionGames;
export type WhoAmICategory=typeof whoAmICategories[number];
export type RebusKind=typeof rebusKinds[number];
export type BlurLevel=keyof typeof blurLevels;
export type SubmissionSide={label:string,value:number};
export type RankingSubmissionItem={label:string,value:number,displayValue?:string};
export type SubmissionInput=
 |{game:'general'|'definition'|'trueFalse',prompt:string,answer:string}
 |{game:'whoAmI',category:WhoAmICategory,clues:string[],answer:string}
 |{game:'moreOrLess',prompt:string,unit:string,a:SubmissionSide,b:SubmissionSide}
 |{game:'ranking',title:string,order:'asc'|'desc',items:RankingSubmissionItem[]}
 |{game:'logic',prompt:string,answer:string,aliases?:string[],explanation?:string}
 |{game:'rebus',kind:RebusKind,image:string,answer:string,decomposition?:string} // image : data URL base64
 |{game:'animal'|'logo',image:string,answer:string,aliases?:string[]}
 |{game:'blurPhoto',image:string,answer:string,aliases?:string[],blur:BlurLevel};
export type Submission={id:string,game:SubmissionGame,status:'pending'|'accepted'|'rejected',prompt:string,answer:string,details?:string[],image?:string,blurPx?:number};
export type SubmissionList={moderator:boolean,mine:Submission[],pending:Submission[]};
