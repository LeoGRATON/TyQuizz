import Fastify from 'fastify';
import {eq,and,inArray} from 'drizzle-orm';
import {db,questions,close} from './db';
import {buildRound,games,type Playable} from '../../packages/shared/quiz';
import {registerRooms} from './rooms';
import {PREFECTURE_CODES} from '../../packages/shared/prefectures';
import {loadEnv} from 'vite';
const app=Fastify({logger:{level:'warn'}});
const firebaseProjectId=process.env.FIREBASE_PROJECT_ID || loadEnv(process.env.NODE_ENV || 'development',process.cwd(),'').VITE_FIREBASE_PROJECT_ID;
if(!firebaseProjectId)throw new Error('VITE_FIREBASE_PROJECT_ID ou FIREBASE_PROJECT_ID est requis pour démarrer l’API.');
registerRooms(app,async()=>{
 const rows=await db.select({q:questions.payload}).from(questions).where(and(eq(questions.active,true),inArray(questions.game,[...games])));
 const pool=rows.map(row=>row.q).filter(q=>q.game!=='map'||PREFECTURE_CODES.has(q.inseeCode));
 const selected=games.flatMap(game=>buildRound(pool.filter(q=>q.game===game),{size:1,maxPetitBac:0}));
 const extra=buildRound(pool,{size:19-selected.length,maxPetitBac:0,maxPerGame:3,excludeIds:new Set(selected.map(q=>q.id))});
 return buildRound([...selected,...extra],{maxPetitBac:1,maxPerGame:4}).slice(0,20) as Playable[];
},firebaseProjectId);
app.addHook('onClose',close);
await app.listen({host:'127.0.0.1',port:3100});
