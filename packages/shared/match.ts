import type {Playable} from './quiz';
export const labels={flag:'Drapeaux du monde',map:'Carte de France',definition:'Définition',petitBac:'Petit bac',trueFalse:'Vrai ou faux',ranking:'Classement',general:'Culture générale',moreOrLess:'Plus ou moins',whoAmI:'Qui suis-je ?',rebus:'Rébus',logic:'Logique',animal:'Animaux',blurPhoto:'Photo floue',logo:'Logo incomplet',angle:'Jeu de l’angle',reflex:'Réflexe',color:'Color picker',memory:'Mémorisation'};
export type Player={id:string,name:string,ready:boolean,badge?:"👑"|"💩"};
export type Challenge={game:Playable['game'],title:string,context?:string,choices?:string[],choiceImages?:Record<string,string>,clues?:string[],image?:string,picture?:string,letter?:string,angle?:number,color?:string,dots?:{x:number,y:number}[],reflexMode?:'firstKey'|'lastClick',key?:string,elapsed?:number,blurPx?:number};
export type Mark={value:string,correct:boolean,elapsed:number,points:number,quality?:number,distanceKm?:number,cells?:{word:string,correct:boolean}[]};
export type Sheet={editable:boolean,map?:{lat:number,lng:number,department:string},flag?:string,title:string,solution:string,detail?:string,picture?:string,clues?:string[],marks:Record<string,Mark>};
export type Snapshot={phase:'lobby'|'playing'|'review'|'published',admin:boolean,players:Player[],round:number,index:number,total:number,seconds:number,duration?:number,answered:boolean,question?:Challenge,review?:Sheet,reviewIndex?:number,scores?:Record<string,number>};
export type Ticket={code:string,token:string,id?:string};
