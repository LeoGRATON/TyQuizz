import Fastify from 'fastify';
import {eq,and,inArray} from 'drizzle-orm';
import {db,questions,close} from './db';
import {games} from '../../packages/shared/quiz';
import {registerRooms} from './rooms';
import {PREFECTURE_CODES} from '../../packages/shared/prefectures';
import {drawRound} from './draw';
import {flagQuestions} from './flags';
import {loadEnv} from 'vite';
const app=Fastify({logger:{level:'warn'}});
const firebaseProjectId=process.env.FIREBASE_PROJECT_ID || loadEnv(process.env.NODE_ENV || 'development',process.cwd(),'').VITE_FIREBASE_PROJECT_ID;
if(!firebaseProjectId)throw new Error('VITE_FIREBASE_PROJECT_ID ou FIREBASE_PROJECT_ID est requis pour démarrer l’API.');
registerRooms(app,async()=>{
 const rows=await db.select({q:questions.payload}).from(questions).where(and(eq(questions.active,true),inArray(questions.game,[...games])));
 const pool=rows.map(row=>row.q).filter(q=>q.game!=='map'||PREFECTURE_CODES.has(q.inseeCode));
 return drawRound([...pool,...flagQuestions]);
},firebaseProjectId);
app.addHook('onClose',close);
await app.listen({host:'127.0.0.1',port:3100});
