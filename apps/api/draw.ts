import {randomInt} from 'node:crypto';
import {PETIT_BAC_LETTERS,type Playable} from '../../packages/shared/quiz';

// Nombre de grilles de Petit bac garanties dans chaque partie de 20 questions.
export const PETIT_BAC_PER_ROUND=2;

function shuffle<T>(items:T[]){
 for(let i=items.length-1;i>0;i--){
  const j=randomInt(i+1);
  [items[i],items[j]]=[items[j],items[i]];
 }
 return items;
}

export function drawRound(pool:Playable[],history:readonly string[]=[]):Playable[]{
 // Le tri stable préserve l’ordre aléatoire entre questions inédites.
 const lastSeen=new Map(history.map((id,i)=>[id,i]));
 const oldestFirst=(items:Playable[])=>shuffle(items).sort((a,b)=>(lastSeen.get(a.id)??-1)-(lastSeen.get(b.id)??-1));
 const letters:Playable[]=PETIT_BAC_LETTERS.map(letter=>({
  id:'petitBac-'+letter,game:'petitBac',letter,difficulty:2,durationSec:60
 }));
 // Les lettres les moins récemment jouées passent en premier : elles tournent sur toutes les parties.
 const chosen:Playable[]=oldestFirst(letters).slice(0,PETIT_BAC_PER_ROUND);
 const mapLimit=randomInt(3);
 let mapCount=0;
 for(const question of oldestFirst(pool.filter(q=>q.game!=='petitBac'))){
  if(chosen.length===20)break;
  if(question.game==='map'){
   if(mapCount>=mapLimit)continue;
   mapCount++;
  }
  chosen.push(question);
 }
 // Mélanger aussi pour que les Petit bac ne tombent pas toujours en début de partie.
 return shuffle(chosen);
}
