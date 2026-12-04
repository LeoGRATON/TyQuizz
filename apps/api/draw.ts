import {randomInt} from 'node:crypto';
import {PETIT_BAC_LETTERS,type Playable} from '../../packages/shared/quiz';

export function drawRound(pool:Playable[],history:readonly string[]=[]):Playable[]{
 const letters:Playable[]=PETIT_BAC_LETTERS.map(letter=>({
  id:'petitBac-'+letter,game:'petitBac',letter,difficulty:2,durationSec:60
 }));
 const candidates=[...pool,...letters];
 for(let i=candidates.length-1;i>0;i--){
  const j=randomInt(i+1);
  [candidates[i],candidates[j]]=[candidates[j],candidates[i]];
 }
 // Le tri stable préserve l’ordre aléatoire entre questions inédites.
 const lastSeen=new Map(history.map((id,i)=>[id,i]));
 candidates.sort((a,b)=>(lastSeen.get(a.id)??-1)-(lastSeen.get(b.id)??-1));
 const mapLimit=randomInt(3);
 const chosen:Playable[]=[];
 let mapCount=0;
 for(const question of candidates){
  if(question.game==='map'){
   if(mapCount>=mapLimit)continue;
   mapCount++;
  }
  chosen.push(question);
  if(chosen.length===20)break;
 }
 // Mélanger aussi les questions recyclées lorsque toute la banque a été vue.
 for(let i=chosen.length-1;i>0;i--){
  const j=randomInt(i+1);
  [chosen[i],chosen[j]]=[chosen[j],chosen[i]];
 }
 return chosen;
}
