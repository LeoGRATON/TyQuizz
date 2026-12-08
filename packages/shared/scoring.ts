// ============================================================
// Barème TyQuizz — la référence lisible est docs/points.md
// ============================================================
import type {Difficulty,GameType} from '../../quiz.types';

export type Family='speed'|'precision'|'reflection'|'special';

/** Famille de chaque jeu. Culture G passe en ⚡ Rapidité quand la question a des propositions (QCM). */
export const FAMILY_BY_GAME:Record<GameType,Family>={
 trueFalse:'speed',moreOrLess:'speed',flag:'speed',logo:'speed',animal:'speed',whoAmI:'speed',general:'reflection',
 map:'precision',angle:'precision',color:'precision',memory:'precision',ranking:'precision',
 definition:'reflection',rebus:'reflection',logic:'reflection',blurPhoto:'reflection',
 petitBac:'special',reflex:'special',
};
export function familyOf(game:GameType,hasChoices:boolean):Family{
 return game==='general'&&hasChoices?'speed':FAMILY_BY_GAME[game];
}

/** Coef bonus des jeux ⚡ Rapidité (bonne réponse uniquement), quel que soit le thème. */
export const SPEED_BONUS=1.2;
export const DIFFICULTY_COEF:Record<Difficulty,number>={1:1,2:1.1,3:1.25};
/** Points perdus au Vrai/Faux pour une erreur ou une absence de réponse (jamais multipliés). */
export const TRUE_FALSE_PENALTY=-1;
/** Points du 1er (passe au nombre de joueurs au-delà de 10 pour garder des écarts d'au moins 1). */
export const TOP_POINTS=10;
/** Seuil de bonne réponse à la carte. */
export const MAP_MAX_KM=150;

export function coefFor(family:Family,difficulty:Difficulty=1){
 return family==='speed'?SPEED_BONUS*(DIFFICULTY_COEF[difficulty]??1):1;
}

/** Points d'une place (1 = premier) avec `players` joueurs présents, avant arrondi. */
export function placePoints(place:number,players:number){
 const n=Math.max(1,players),max=Math.max(TOP_POINTS,n);
 return max*(n-place+1)/n;
}

/** Une entrée à classer : `score` plus haut = meilleur, `time` plus bas = meilleur. */
export type Entry={id:string,scores:boolean,score:number,time:number};

/**
 * Classe les bonnes réponses d'une question et donne les points de chacun.
 * Les égalités parfaites (même score, même milliseconde) partagent la meilleure place.
 */
export function rankPoints(entries:Entry[],players:number,coef:number,miss=0):Record<string,number>{
 const points:Record<string,number>={};
 const ranked=entries.filter(e=>e.scores).sort((a,b)=>b.score-a.score||a.time-b.time);
 ranked.forEach((e,i)=>{
  const prev=ranked[i-1];
  const place=prev&&prev.score===e.score&&prev.time===e.time?ranked.findIndex(x=>x.score===e.score&&x.time===e.time)+1:i+1;
  points[e.id]=Math.round(placePoints(place,players)*coef);
 });
 for(const e of entries)if(!e.scores)points[e.id]=miss;
 return points;
}
