import {randomInt} from 'node:crypto';
import {buildRound,type Playable} from '../../packages/shared/quiz';

const lastSeen=new Map<string,number>();
let round=0;
export function drawRound(pool:Playable[]):Playable[]{
 const groups=new Map<string,Playable[]>();
 for(const question of pool){
  const group=groups.get(question.game)??[];
  group.push(question);
  groups.set(question.game,group);
 }
 for(const group of groups.values()){
  for(let i=group.length-1;i>0;i--){
   const j=randomInt(i+1);
   [group[i],group[j]]=[group[j],group[i]];
  }
  group.sort((a,b)=>(lastSeen.get(a.id)??0)-(lastSeen.get(b.id)??0));
 }
 const chosen:Playable[]=[];
 for(let pass=0;pass<4&&chosen.length<19;pass++){
  const available=[...groups.values()].filter(group=>group.length>0);
  while(available.length&&chosen.length<19){
   const [group]=available.splice(randomInt(available.length),1);
   chosen.push(group.shift()!);
  }
 }
 round++;
 for(const q of chosen)lastSeen.set(q.id,round);
 return buildRound(chosen,{maxPetitBac:1}) as Playable[];
}
