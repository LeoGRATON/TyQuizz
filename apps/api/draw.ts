import {randomInt} from 'node:crypto';
import {PETIT_BAC_LETTERS,PETIT_BAC_PAIRS,PETIT_BAC_CATEGORIES,PETIT_BAC_RANDOM_CATEGORIES,type Playable} from '../../packages/shared/quiz';

// Nombre de grilles de Petit bac garanties dans chaque partie de 20 questions.
export const PETIT_BAC_PER_ROUND=2;

function shuffle<T>(items:T[]){
 for(let i=items.length-1;i>0;i--){
  const j=randomInt(i+1);
  [items[i],items[j]]=[items[j],items[i]];
 }
 return items;
}
function generated():Playable[]{
 const tag=Date.now()+'-'+randomInt(1_000_000);
 const count=randomInt(10,51);
 const dots=shuffle(Array.from({length:50},(_,i)=>({x:8+(i%10)*9+randomInt(0,5),y:12+Math.floor(i/10)*18+randomInt(0,7)}))).slice(0,count);
 const hex='#'+Array.from({length:3},()=>randomInt(32,225).toString(16).padStart(2,'0')).join('');
 return [
  {id:'angle-'+tag,game:'angle',difficulty:2,degrees:randomInt(5,356)},
  {id:'reflex-'+tag,game:'reflex',difficulty:2,...(randomInt(2)?{mode:'firstKey' as const,key:String.fromCharCode(65+randomInt(26))}:{mode:'chrono' as const,target:randomInt(1,11)})},
  {id:'color-'+tag,game:'color',difficulty:2,hex},
  {id:'memory-'+tag,game:'memory',difficulty:2,count,dots},
 ];
}

export function drawRound(pool:Playable[],history:readonly string[]=[]):Playable[]{
 // Le tri stable préserve l’ordre aléatoire entre questions inédites.
 const lastSeen=new Map(history.map((id,i)=>[id,i]));
 const oldestFirst=(items:Playable[])=>shuffle(items).sort((a,b)=>(lastSeen.get(a.id)??-1)-(lastSeen.get(b.id)??-1));
 const letters:Playable[]=PETIT_BAC_LETTERS.map(letter=>({
  id:'petitBac-'+letter,game:'petitBac',letter,difficulty:2,durationSec:60
 }));
 for(const pair of PETIT_BAC_PAIRS)letters.push({id:'petitBac-'+pair,game:'petitBac',letter:pair,difficulty:3,durationSec:60});
 // Deux grilles au maximum ; une grille à deux lettres n'arrive qu'environ une partie sur cinq.
 const singles=oldestFirst(letters.filter(q=>(q as Extract<Playable,{game:'petitBac'}>).letter.length===1));
 const pairs=oldestFirst(letters.filter(q=>(q as Extract<Playable,{game:'petitBac'}>).letter.length===2));
 const bac=randomInt(5)===0?[singles[0],pairs[0]]:singles.slice(0,PETIT_BAC_PER_ROUND);
 const chosen:Playable[]=[...bac.map(q=>({...q,categories:[...PETIT_BAC_CATEGORIES,...shuffle([...PETIT_BAC_RANDOM_CATEGORIES]).slice(0,randomInt(2,4))]} as Playable)),...generated()];
 for(const game of ['logic','animal','blurPhoto','logo','math','worldCapital'] as const){
  const next=oldestFirst(pool.filter(q=>q.game===game))[0];if(next)chosen.push(next);
 }
 const chosenIds=new Set(chosen.map(q=>q.id));
 const mapLimit=randomInt(3);
 let mapCount=0;
 for(const question of oldestFirst(pool.filter(q=>q.game!=='petitBac'))){
  if(chosen.length===20)break;
  if(chosenIds.has(question.id))continue;
  if(question.game==='map'){
   if(mapCount>=mapLimit)continue;
   mapCount++;
  }
  chosen.push(question);
 }
 // Mélanger aussi pour que les Petit bac ne tombent pas toujours en début de partie.
 return shuffle(chosen);
}
