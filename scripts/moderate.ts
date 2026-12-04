import {close} from '../apps/api/db';
import {listPending,decide} from '../apps/api/submissions';
const [action='list',id]=process.argv.slice(2);
try{
 if(action==='list')console.table(await listPending());
 else if(id&&(action==='accept'||action==='reject')){
  await decide(id,action==='accept'?'accepted':'rejected');
  console.log(action==='accept'?'Question ajoutée au jeu.':'Proposition refusée.');
 }else throw Error('Utilisation : npm run moderate -- list | accept ID | reject ID');
}finally{await close()}
